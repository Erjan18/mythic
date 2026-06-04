do $$
declare
  admin_uid uuid;
  existing_uid uuid;
begin
  select id into existing_uid from auth.users where email = 'admin@mythos.local';

  if existing_uid is null then
    admin_uid := gen_random_uuid();

    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password,
      email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
      created_at, updated_at, confirmation_token, email_change,
      email_change_token_new, recovery_token
    ) values (
      '00000000-0000-0000-0000-000000000000', admin_uid, 'authenticated', 'authenticated',
      'admin@mythos.local', crypt('Admin12345!', gen_salt('bf')),
      now(), '{"provider":"email","providers":["email"]}'::jsonb,
      '{"username":"admin"}'::jsonb, now(), now(), '', '', '', ''
    );

    insert into auth.identities (
      id, user_id, provider_id, identity_data, provider,
      created_at, updated_at, last_sign_in_at
    ) values (
      gen_random_uuid(), admin_uid, admin_uid::text,
      jsonb_build_object('sub', admin_uid::text, 'email', 'admin@mythos.local'),
      'email', now(), now(), now()
    );
  else
    admin_uid := existing_uid;
  end if;

  insert into public.profiles (id, username)
  values (admin_uid, 'admin')
  on conflict (id) do nothing;

  insert into public.user_roles (user_id, role)
  values (admin_uid, 'admin')
  on conflict do nothing;
end $$;