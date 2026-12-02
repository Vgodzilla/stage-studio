create table public.profiles(user_id uuid primary key references auth.users on delete cascade,nom text,titre text,contact text,cv_texte text,updated_at timestamptz default now());
create table public.applications(id uuid primary key default gen_random_uuid(),user_id uuid not null references auth.users on delete cascade,url text,poste text,entreprise text,statut text default 'À envoyer',resultat jsonb,created_at timestamptz default now());
alter table public.profiles enable row level security;alter table public.applications enable row level security;
create policy "own profile" on public.profiles for all using(auth.uid()=user_id) with check(auth.uid()=user_id);
create policy "own apps" on public.applications for all using(auth.uid()=user_id) with check(auth.uid()=user_id);