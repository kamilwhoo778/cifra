-- Načas 1.1 • run after 20261214_invoice_consistency.sql
begin;
create table if not exists public.nacas_books(
 owner_id uuid not null references auth.users(id) on delete cascade,
 id text not null check(id ~ '^[A-Za-z0-9_-]{1,120}$'),
 kind text not null check(kind in ('offer','advance','tax','credit','sale','template','purchase','receipt','cashin','cashout','inbox','bank','movement','stock','preference','rule')),
 payload jsonb not null check(jsonb_typeof(payload)='object' and octet_length(payload::text)<=12582912),
 removed boolean not null default false, version bigint not null default 1,
 updated_at timestamptz not null default now(), primary key(owner_id,id)
);
create index if not exists nacas_rules on public.nacas_books((payload->>'next'),owner_id,id)
 where kind='rule' and not removed and payload->>'enabled'='true';
create table if not exists public.nacas_jobs(
 job_key text primary key, owner_id uuid references auth.users(id) on delete cascade,
 result text not null, updated_at timestamptz not null default now()
);
alter table public.nacas_jobs enable row level security;
alter table public.nacas_books enable row level security;
revoke all on public.nacas_books, public.nacas_jobs from public,anon,authenticated;
grant all on public.nacas_books, public.nacas_jobs to service_role;
grant select on public.nacas_books to authenticated;
drop policy if exists nc_owner on public.nacas_books;
create policy nc_owner on public.nacas_books for select to authenticated using (owner_id=(select auth.uid()));

-- Enforce step-up authentication on server reads AND mutations.
create or replace function public.nacas_verified() returns boolean language sql stable
security definer set search_path='' as $$
 select auth.uid() is not null and (coalesce(auth.jwt()->>'aal','')='aal2' or not exists
  (select 1 from auth.mfa_factors where user_id=auth.uid() and status='verified'));
$$;
revoke all on function public.nacas_verified() from public,anon;
grant execute on function public.nacas_verified() to authenticated;
do $$
declare t text;
begin
 foreach t in array array['profiles','clients','items','invoices','invoice_items','contributions','nacas_books'] loop
  execute format('drop policy if exists nc_mfa on public.%I',t);
  execute format('create policy nc_mfa on public.%I as restrictive for all to authenticated using ((select public.nacas_verified())) with check ((select public.nacas_verified()))',t);
 end loop;
end$$;

create or replace function public.nacas_write_book(p_id text,p_kind text,p_payload jsonb,p_version bigint,p_removed boolean)
returns bigint language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); v bigint; oldrow public.nacas_books%rowtype;
begin
 if not public.nacas_verified() then raise insufficient_privilege; end if;
 if p_removed then p_payload:='{}'::jsonb; end if;
 if p_payload ?| array['id','type','removed','__proto__'] then raise exception 'Reserved property'; end if;
 if p_kind='rule' and not p_removed then
  if coalesce(p_payload->>'job','') not in ('auto','reminders')
   or coalesce(p_payload->>'interval','') not in ('1','3','12')
   or coalesce((p_payload->>'anchor')::int,0) not between 1 and 31
   or coalesce(p_payload->>'next','') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
   or coalesce(jsonb_typeof(p_payload->'enabled'),'')<>'boolean'
   or (p_payload->>'job'='reminders' and coalesce(p_payload->>'days','') not in ('1','3','7','14','30'))
   then raise exception 'Invalid rule'; end if;
  perform (p_payload->>'next')::date;
  if p_payload->>'enabled'='true' and not exists(
    select 1 from public.invoices where user_id=u and id=(p_payload->>'invoice')::uuid and status<>'draft'
    and (p_payload->>'job'='auto' or (status<>'paid' and customer_email=p_payload->>'recipient' and due_on is not null))
  ) then raise exception 'Invalid source invoice'; end if;
 end if;
 if p_version=0 then
  if p_kind='bank' and p_payload ? 'provider' then raise insufficient_privilege; end if;
  insert into public.nacas_books(owner_id,id,kind,payload,removed) values(u,p_id,p_kind,p_payload,p_removed)
   on conflict do nothing returning version into v;
 else
  select * into oldrow from public.nacas_books where owner_id=u and id=p_id and version=p_version for update;
  if not found then return 0; end if;
  if oldrow.kind<>p_kind then raise exception 'Changing document type is unsupported'; end if;
  if p_kind='bank' and (oldrow.payload ? 'provider' or p_payload ? 'provider') and
     (p_removed or (oldrow.payload-'link') is distinct from (p_payload-'link')) then raise insufficient_privilege; end if;
  update public.nacas_books set payload=p_payload,removed=p_removed,version=version+1,updated_at=now()
    where owner_id=u and id=p_id and version=p_version returning version into v;
 end if;
 return coalesce(v,0);
end$$;
revoke all on function public.nacas_write_book(text,text,jsonb,bigint,boolean) from public,anon;
grant execute on function public.nacas_write_book(text,text,jsonb,bigint,boolean) to authenticated;

create or replace function public.nacas_jobs_ready(p_job text default 'auto') returns boolean
language sql stable security definer set search_path='' as $$
 select public.nacas_verified() and p_job in ('auto','reminders') and exists(
   select 1 from public.nacas_jobs where job_key='heartbeat:'||p_job and result='ok'
    and updated_at>now()-interval '2 hours');
$$;
revoke all on function public.nacas_jobs_ready(text) from public,anon;
grant execute on function public.nacas_jobs_ready(text) to authenticated;

-- One due occurrence per call. A row lock, version check and transaction
-- keep the invoice, its lines and the next date together, also on retries.
create or replace function public.nacas_run_series(p_owner uuid,p_id text,p_version bigint)
returns uuid language plpgsql security invoker set search_path='' as $$
declare
 rule jsonb; src public.invoices%rowtype; d date; firstday date; nextday date;
 new_id uuid:=gen_random_uuid(); docnum text; vs text; seq integer;
begin
 select payload into rule from public.nacas_books where owner_id=p_owner and id=p_id and version=p_version
   and kind='rule' and not removed and payload->>'enabled'='true' and payload->>'job'='auto' for update;
 if not found then return null; end if;
 d:=(rule->>'next')::date;
 if d>(now() at time zone 'Europe/Prague')::date then return null; end if;
 select * into src from public.invoices where user_id=p_owner and id=(rule->>'invoice')::uuid and status<>'draft' for share;
 if not found then raise exception 'Source unavailable'; end if;
 perform pg_advisory_xact_lock(hashtextextended(p_owner::text,0));
 seq:=1;
 loop
  vs:=to_char(d,'YYMMDD')||lpad(seq::text,4,'0');
  docnum:='R-'||vs;
  exit when not exists(select 1 from public.invoices where user_id=p_owner and (number=docnum or variable_symbol=vs));
  seq:=seq+1;
  if seq>9999 then raise exception 'Series exhausted';end if;
 end loop;
 insert into public.invoices(id,user_id,number,customer,client_id,issued_on,delivered_on,due_on,amount,subtotal,
    vat_rate,vat_amount,variable_symbol,currency,customer_email,iban,note,qr_enabled,status,is_recurring,recurrence_id,paid_on)
 values(new_id,p_owner,docnum,src.customer,src.client_id,d,d,d+greatest(0,coalesce(src.due_on-src.issued_on,14)),src.amount,src.subtotal,
    src.vat_rate,src.vat_amount,vs,src.currency,src.customer_email,src.iban,src.note,src.qr_enabled,'waiting',false,src.id,null);
 insert into public.invoice_items(invoice_id,user_id,description,quantity,unit,unit_price,total,vat_rate,line_position)
 select new_id,p_owner,description,quantity,unit,unit_price,total,vat_rate,line_position from public.invoice_items
   where invoice_id=src.id and user_id=p_owner;
 if not found then raise exception 'Missing invoice items'; end if;
 firstday:=(date_trunc('month',d::timestamp)+make_interval(months=>(rule->>'interval')::int))::date;
 nextday:=least(firstday+(rule->>'anchor')::int-1,(firstday+interval '1 month'-interval '1 day')::date);
 update public.nacas_books set payload=payload||jsonb_build_object('next',nextday,'result',docnum),
   version=version+1,updated_at=now() where owner_id=p_owner and id=p_id;
 return new_id;
end$$;
revoke all on function public.nacas_run_series(uuid,text,bigint) from public,anon,authenticated;
grant execute on function public.nacas_run_series(uuid,text,bigint) to service_role;
create or replace function public.nacas_bank_status() returns jsonb
language sql stable security definer set search_path='' as $$
 select jsonb_build_object('result',result,'updated_at',updated_at)
 from public.nacas_jobs where job_key='bank:'||auth.uid()::text and owner_id=auth.uid() and public.nacas_verified();
$$;
revoke all on function public.nacas_bank_status() from public,anon;
grant execute on function public.nacas_bank_status() to authenticated;
notify pgrst,'reload schema';
commit;
