-- Minimaler Ersatz für die Supabase-Umgebung, damit das SQL der App in einer leeren PostgreSQL-Datenbank geprüft werden kann.
create role anon; create role authenticated; create role service_role;
create schema auth; create schema realtime; create schema storage;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
create table realtime.messages (id bigserial primary key, topic text, extension text);
create function realtime.topic() returns text language sql stable as $$ select ''::text $$;
create function realtime.send(jsonb, text, text, boolean) returns void language sql as $$ select $$;
create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint);
create table storage.objects (id uuid default gen_random_uuid(), bucket_id text, name text, metadata jsonb);
grant usage on schema public, auth, realtime, storage to anon, authenticated, service_role;
