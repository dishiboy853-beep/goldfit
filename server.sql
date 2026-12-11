-- GOLDFIT server jadvali. Supabase → SQL Editor ga qöyib, Run bosing (bir marta).

create table public.yozuvlar (
  egasi     uuid        not null default auth.uid() references auth.users on delete cascade,
  tur       text        not null,
  id        text        not null,
  malumot   jsonb,
  ochirildi boolean     not null default false,
  vaqt      timestamptz not null default now(),
  primary key (egasi, tur, id)
);

create index yozuvlar_vaqt on public.yozuvlar (egasi, vaqt);

-- Har özgarişda server vaqtini yozadi
create function public.vaqt_qoy() returns trigger language plpgsql as $$
begin
  new.vaqt = clock_timestamp();
  return new;
end $$;

create trigger yozuv_vaqti before insert or update on public.yozuvlar
  for each row execute function public.vaqt_qoy();

-- Himoya: har kim faqat öz ma'lumotini köradi va özgartiradi
alter table public.yozuvlar enable row level security;

create policy "faqat egasi" on public.yozuvlar for all to authenticated
  using (auth.uid() = egasi) with check (auth.uid() = egasi);

revoke all on public.yozuvlar from anon;
grant select, insert, update on public.yozuvlar to authenticated;
