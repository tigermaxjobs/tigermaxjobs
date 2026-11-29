-- 29 Nov 2026: a school attachment letter uploaded on the Application Desk travels with the candidate to the website.
-- The desk sends each candidate's "attachment" details in its normal sync; this stores them on the same candidate row
-- as the CV, unless the student has already confirmed their own letter details on the website.
-- Run once in Supabase > SQL Editor. Safe to run again.
do $$ begin
  if not exists (select 1 from pg_proc where pronamespace = 'public'::regnamespace and proname = 'desk_sync_core') then
    alter function public.desk_sync(jsonb) rename to desk_sync_core;
  end if;
end $$;

create or replace function public.desk_sync(payload jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare res jsonb; n int;
begin
  res := desk_sync_core(payload);
  update candidates c set attachment = r->'data'->'attachment'
  from jsonb_array_elements(coalesce(payload->'candidates', '[]')) r
  where c.desk_id = r->>'id'
    and jsonb_typeof(r->'data'->'attachment') = 'object'
    and r->'data'->'attachment'->>'is_letter' = 'true'
    and (c.attachment is null or c.attachment->>'confirmed_at' is null)
    and c.attachment is distinct from r->'data'->'attachment';
  get diagnostics n = row_count;
  return res || jsonb_build_object('attachment_letters', n);
end $$;

revoke execute on function public.desk_sync(jsonb) from public, anon, authenticated;
revoke execute on function public.desk_sync_core(jsonb) from public, anon, authenticated;
grant execute on function public.desk_sync(jsonb) to service_role;
grant execute on function public.desk_sync_core(jsonb) to service_role;
