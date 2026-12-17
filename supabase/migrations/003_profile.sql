-- Optional company directory attributes. Existing access policies remain read only.
alter table public.staff
 add column if not exists avatar_url text,
 add column if not exists designation text,
 add column if not exists joining_date date;
