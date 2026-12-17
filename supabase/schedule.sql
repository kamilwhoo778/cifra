-- Run only when the worker, pg_cron, pg_net and both Vault entries are ready.
do $$
begin
  if (select count(*) from vault.decrypted_secrets where name in ('nacas_cron_secret','nacas_project_url')) <> 2
     or (select length(decrypted_secret) from vault.decrypted_secrets where name='nacas_cron_secret') < 32 then
    raise exception 'Missing Vault values or invalid secret';
  end if;
end $$;
select cron.schedule('nacas-jobs','*/15 * * * *',$job$
  select net.http_post(
    url := rtrim((select decrypted_secret from vault.decrypted_secrets where name='nacas_project_url'),'/') || '/functions/v1/nacas-jobs',
    headers := jsonb_build_object('Content-Type','application/json','x-nacas-secret',
      (select decrypted_secret from vault.decrypted_secrets where name='nacas_cron_secret')),
    body := '{}'::jsonb,
    timeout_milliseconds := 90000
  );
$job$);
