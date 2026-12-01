-- Jarvis Bench Product Checklist: shared storage.
-- Each workflow / project is stored as one JSON document.
-- Access: anyone with the site link can read and edit (anon role).

create table if not exists public.workflows (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.projects (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.workflows enable row level security;
alter table public.projects enable row level security;

drop policy if exists "link can read workflows" on public.workflows;
drop policy if exists "link can write workflows" on public.workflows;
drop policy if exists "link can read projects" on public.projects;
drop policy if exists "link can write projects" on public.projects;

create policy "link can read workflows" on public.workflows for select to anon, authenticated using (true);
create policy "link can write workflows" on public.workflows for all to anon, authenticated using (true) with check (true);
create policy "link can read projects" on public.projects for select to anon, authenticated using (true);
create policy "link can write projects" on public.projects for all to anon, authenticated using (true) with check (true);

grant select, insert, update, delete on public.workflows to anon, authenticated;
grant select, insert, update, delete on public.projects to anon, authenticated;

-- Live updates for everyone who has the page open
alter table public.workflows replica identity full;
alter table public.projects replica identity full;
do $$
begin
  begin
    alter publication supabase_realtime add table public.workflows;
  exception when duplicate_object then null;
  end;
  begin
    alter publication supabase_realtime add table public.projects;
  exception when duplicate_object then null;
  end;
end $$;
