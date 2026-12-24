create table series (id text primary key, data jsonb not null);
create table records (id text primary key, series_id text not null references series(id) on delete cascade, data jsonb not null);
alter table series enable row level security;
alter table records enable row level security;
create policy team on series for all to authenticated using (true) with check (true);
create policy team on records for all to authenticated using (true) with check (true);
grant select, insert, update, delete on series, records to authenticated;
