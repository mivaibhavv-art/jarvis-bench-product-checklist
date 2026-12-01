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

-- ---------------------------------------------------------------
-- Version history: every time a workflow or project is changed or
-- deleted, the previous version is copied here first. Not readable
-- or writable from the site; open it in the Supabase dashboard to
-- recover anything.
-- ---------------------------------------------------------------
create table if not exists public.history (
  id bigserial primary key,
  tbl text not null,
  doc_id text not null,
  op text not null,
  data jsonb not null,
  changed_at timestamptz not null default now()
);
create index if not exists history_doc_idx on public.history (doc_id, changed_at desc);
alter table public.history enable row level security;
revoke all on public.history from anon, authenticated;

create or replace function public.keep_history() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.history (tbl, doc_id, op, data) values (tg_table_name, old.id, tg_op, old.data);
  return null;
end $$;
revoke all on function public.keep_history() from public, anon, authenticated;

drop trigger if exists workflows_history on public.workflows;
create trigger workflows_history after update or delete on public.workflows
  for each row execute function public.keep_history();
drop trigger if exists projects_history on public.projects;
create trigger projects_history after update or delete on public.projects
  for each row execute function public.keep_history();
