-- Načas · Spusti po 20261210_invoice_legal_fields.sql.
-- Vybrané logo naďalej používa logo_data. Ostatné logá sú iba v súkromnom profile.
begin;

alter table public.profiles
  add column if not exists logo_scale smallint not null default 100
    constraint profiles_logo_scale_range check (logo_scale between 40 and 200),
  add column if not exists logo_library jsonb
    constraint profiles_logo_library_limit check (
      jsonb_typeof(logo_library) = 'array'
      and jsonb_array_length(logo_library) <= 5
      and (jsonb_array_length(logo_library) = 0 or
           jsonb_array_length(jsonb_path_query_array(logo_library, '$[*] ? (@.data == null)')) = 1)
    );

-- Zachovaj explicitný zoznam polí verejného odkazu. Názvy súborov a nepoužité
-- obrázky ostávajú v profile chránenom jeho existujúcimi pravidlami RLS.
create or replace function public.get_public_invoice(p_token uuid)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  inv public.invoices;
  result jsonb;
begin
  select * into inv from public.invoices where public_token = p_token;
  if not found then
    return null;
  end if;

  select jsonb_build_object(
    'invoice', jsonb_build_object(
      'number', inv.number,
      'customer', inv.customer,
      'issued_on', inv.issued_on,
      'delivered_on', inv.delivered_on,
      'due_on', inv.due_on,
      'amount', inv.amount,
      'subtotal', inv.subtotal,
      'vat_rate', inv.vat_rate,
      'vat_amount', inv.vat_amount,
      'currency', inv.currency,
      'variable_symbol', inv.variable_symbol,
      'iban', inv.iban,
      'note', inv.note,
      'qr_enabled', inv.qr_enabled,
      'status', inv.status
    ),
    'items', coalesce((
      select jsonb_agg(jsonb_build_object(
        'description', ii.description,
        'quantity', ii.quantity,
        'unit', ii.unit,
        'unit_price', ii.unit_price,
        'total', ii.total
      ) order by ii.created_at)
      from public.invoice_items ii where ii.invoice_id = inv.id
    ), '[]'::jsonb),
    'profile', (
      select jsonb_build_object(
        'company_name', p.company_name,
        'full_name', p.full_name,
        'address', p.address,
        'city', p.city,
        'zip', p.zip,
        'country', p.country,
        'ico', p.ico,
        'dic', p.dic,
        'ic_dph', p.ic_dph,
        'email', p.email,
        'phone', p.phone,
        'website', p.website,
        'registry', p.registry,
        'iban', p.iban,
        'logo_data', p.logo_data,
        'logo_scale', p.logo_scale,
        'stamp_data', p.stamp_data
      )
      from public.profiles p where p.id = inv.user_id
    )
  ) into result;

  return result;
end;
$function$;

revoke all on function public.get_public_invoice(uuid) from public;
grant execute on function public.get_public_invoice(uuid) to anon, authenticated;
notify pgrst, 'reload schema';
commit;
