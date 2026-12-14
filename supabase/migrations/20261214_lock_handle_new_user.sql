-- Načas · handle_new_user beží iba ako spúšťač on_auth_user_created na auth.users.
-- Cez API (/rest/v1/rpc/handle_new_user) ju nemá volať nikto. Spúšťač pri
-- registrácii právo EXECUTE nepotrebuje, preto ho rolám API odoberáme.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
