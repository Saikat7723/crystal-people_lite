create table public.staff (
 id text primary key, name text not null check(trim(name)<>''), dept text not null,
 manager_id text references public.staff(id), check(id<>manager_id)
);
alter table public.staff enable row level security;
revoke all on public.staff from anon,authenticated;
grant select on public.staff to authenticated;
grant all on public.staff to service_role;
create policy read_staff on public.staff for select to authenticated using
 (id=auth.jwt()->'app_metadata'->>'staff_id' or
 (manager_id='admin' and auth.jwt()->'app_metadata'->>'staff_id'='admin'));
alter policy read_reviews on public.performance_reviews using (
 employee_id=auth.jwt()->'app_metadata'->>'staff_id' or
 (auth.jwt()->'app_metadata'->>'staff_id'='admin' and exists(select 1 from public.staff where id=employee_id and manager_id='admin')));
alter policy create_review on public.performance_reviews with check (
 auth.jwt()->'app_metadata'->>'staff_id'='admin' and coach is null
 and month<=to_char(now() at time zone 'Asia/Kolkata','YYYY-MM')
 and feedback ~ '[^[:space:]]'
 and exists(select 1 from public.staff where id=employee_id and manager_id='admin'));
