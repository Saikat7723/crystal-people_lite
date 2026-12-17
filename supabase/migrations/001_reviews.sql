create table public.performance_reviews (
 id uuid primary key default gen_random_uuid(),
 employee_id text not null,
 month text not null check(month ~ '^[0-9]{4}-(0[1-9]|1[012])$'),
 scores integer[] not null check(array_ndims(scores)=1 and cardinality(scores)=3 and array_position(scores,null) is null and 1<=all(scores) and 5>=all(scores)),
 feedback text not null check(char_length(trim(feedback)) between 1 and 1500),
 coach jsonb,
 created_at timestamptz default now(),
 unique(employee_id,month)
);
alter table public.performance_reviews enable row level security;
revoke all on public.performance_reviews from anon, authenticated;
grant select, insert on public.performance_reviews to authenticated;
grant all on public.performance_reviews to service_role;
create policy read_reviews on public.performance_reviews for select to authenticated using (
 (auth.jwt()->'app_metadata'->>'staff_id') in ('admin',employee_id)
);
create policy create_review on public.performance_reviews for insert to authenticated with check (
 auth.jwt()->'app_metadata'->>'staff_id'='admin' and coach is null and month<=to_char(now() at time zone 'Asia/Kolkata','YYYY-MM')
);
