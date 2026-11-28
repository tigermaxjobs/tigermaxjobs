-- Attachment Match (27 Nov 2026)
-- A directory of organisations students can approach for attachment, built from three sources:
--   1. past_students         – where candidates in the CV bank did their own attachment or internship
--   2. hiring / advertised   – organisations with adverts on the job board (attachment adverts are flagged)
--   3. web                   – organisations found advertising attachment places on the internet
-- Run once in Supabase > SQL Editor. Safe to run again.

-- Fields of study / work, each with a pattern used to classify titles, qualifications and job categories.
create table if not exists public.attachment_fields (
  field text primary key,
  pattern text not null
);
insert into public.attachment_fields (field, pattern) values
  ('Accounting & Finance',        '(account|financ|audit|bookkeep|taxation|actuar|econom|treasur|invest)'),
  ('Banking & Insurance',         '(bank|insur|microfinanc|lending|credit|assurance|actuar)'),
  ('Human Resources',             '(human resource|human capital|\mhr\M|people and culture|personnel|industrial relations|labour relations|industrial psycholog|recruit)'),
  ('Marketing & Sales',           '(market|sales|brand|advertis|public relations|retail|merchandis|customer|business development)'),
  ('Business & Administration',   '(business|administ|secretar|office manage|clerical|reception|records manage|commerce|entrepreneur)'),
  ('IT & Computing',              '(\mit\M|\mict\M|comput|software|information tech|information system|information communication|network|data sci|data analy|cyber|programm|web dev|developer)'),
  ('Engineering & Technical',     '(engineer|electric|mechanic|electron|instrument|fitter|fitting|boilermak|weld|artisan|technician|maintenance|automot|mechatron|refriger|plumb|manufactur|production)'),
  ('Mining & Geology',            '(mining|\mmine\M|\mmines\M|metallurg|geolog|mineral)'),
  ('Construction & Property',     '(construct|quantity survey|civil|architect|building|real estate|property|estate manage|survey|carpent|bricklay)'),
  ('Agriculture',                 '(agric|agron|crop|horticult|animal sci|livestock|\mfarm|veterin|forest|irrigat|soil sci|tobacco)'),
  ('Environment & SHEQ',          '(environment|\mshe\M|\msheq\M|safety|occupational|wildlife|natural resource|geograph|disaster|climate|water resource|quality assur|quality manage|quality control)'),
  ('Health & Laboratory',         '(nurs|medic|pharm|laborator|clinic|hospital|radiograph|physiother|nutrition|dietet|dental|biomedical|public health|health sci|environmental health)'),
  ('Science',                     '(chemist|biolog|biotech|physics|biochem|microbiol|food sci|statistic|mathemat|laborator)'),
  ('Social Work & Development',   '(social work|development stud|community|sociolog|\mngo\M|gender|child|counsel|peace|governance|monitoring and eval|humanitarian|psychosocial|psycholog)'),
  ('Education',                   '(teach|educat|lectur|tutor|early childhood)'),
  ('Hospitality & Tourism',       '(hospitalit|touris|hotel|culinary|cater|\mchef|\mcook|travel|food and beverage|food & beverage|housekeep|front office|guest relations|events)'),
  ('Supply Chain & Logistics',    '(supply chain|procure|purchas|logist|\mstores\M|warehous|transport|freight|shipping|inventory|fleet)'),
  ('Law',                         '(\mlaw\M|\mlaws\M|legal|\mllb\M|paralegal|compliance)'),
  ('Media & Communications',      '(journal|media|communication stud|public affairs|\mfilm|broadcast|graphic|social media|library|information science|public relations)'),
  ('Local Government & Planning', '(local govern|public admin|planning|political|policy|public sector)')
on conflict (field) do update set pattern = excluded.pattern;

-- Experience titles and advert titles that mean "this was / is an attachment or internship place".
create or replace function public.attachment_is_placement(t text) returns boolean language sql immutable as $$
  select coalesce(t, '') ~* '(attach|\mintern\M|\minterns\M|internship|work.?related learning|\mwrl\M|practicum|industrial training|student on|students on|\mtrainee|apprentic|learnership|student (teacher|nurse|intern))'
$$;

-- One key per organisation so different spellings of the same name are merged.
create or replace function public.attachment_org_key(n text) returns text language sql immutable as $$
  select regexp_replace(trim(regexp_replace(regexp_replace(regexp_replace(regexp_replace(regexp_replace(
    lower(coalesce(n, '')), '\([^)]*\)', ' ', 'g'), '&', ' and ', 'g'), '[^a-z0-9 ]', ' ', 'g'),
    '\m(pvt|private|limited|ltd|plc|inc|the|zimbabwe|zim)\M', ' ', 'g'), '\s+', ' ', 'g')), '( of| and)$', '')
$$;

-- Names that are not a real, nameable organisation.
create or replace function public.attachment_org_ok(n text) returns boolean language sql immutable as $$
  select length(public.attachment_org_key(n)) >= 3
     and coalesce(n, '') !~* '(not disclosed|not named|not stated|not specified|undisclosed|confidential|self.?employ|freelanc|unknown|\mvarious\M|private (home|household|client|tutor)|household|\mn/a\M|\mnone\M|student association|students association|\mclub\M|volunteer$)'
$$;

-- The Zimbabwean town named in a location, or null.
create or replace function public.attachment_town(loc text) returns text language sql immutable as $$
  select t from unnest(array['Victoria Falls','Chitungwiza','Harare','Bulawayo','Mutare','Gweru','Masvingo','Kwekwe','Kadoma','Chinhoyi','Marondera',
    'Bindura','Hwange','Zvishavane','Chiredzi','Beitbridge','Gwanda','Kariba','Karoi','Chegutu','Norton','Ruwa','Rusape','Chipinge','Nyanga',
    'Shamva','Redcliff','Shurugwi','Plumtree','Lupane','Gokwe','Triangle','Mvurwi','Murewa','Mutoko','Chivhu','Banket','Selous','Ngezi',
    'Esigodini','Wedza','Mazowe','Glendale','Epworth','Chimanimani','Mhangura','Mount Darwin','Binga','Gutu','Mvuma','Mhondoro','Zvimba',
    'Bikita','Mberengwa','Filabusi','Nkayi','Tsholotsho','Hwedza','Macheke','Headlands','Penhalonga','Odzi','Chirundu','Concession']) with ordinality as x(t, i)
  where position(lower(t) in lower(coalesce(loc, ''))) > 0 order by i limit 1
$$;

create or replace function public.attachment_fields_for(t text) returns text[] language sql stable security definer set search_path = public as $$
  select coalesce(array_agg(field order by field), '{}') from attachment_fields where coalesce(t, '') ~* pattern
$$;

create table if not exists public.attachment_orgs (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  name_key text unique not null,
  fields text[] not null default '{}',          -- derived + web fields
  towns text[] not null default '{}',
  sources text[] not null default '{}',         -- past_students | hiring | advertised | web | staff
  past_students int not null default 0,         -- how many candidates in the CV bank did attachment here (count only, never names)
  past_roles text[] not null default '{}',      -- e.g. "SHEQ Attachee"
  hiring_jobs int not null default 0,           -- adverts on the job board
  advertised_attachment boolean not null default false,
  last_advert date,
  apply_email text,
  apply_url text,
  source_url text,                              -- where a web-sourced organisation was found
  web_fields text[] not null default '{}',      -- kept as entered; merged into fields on every refresh
  web_towns text[] not null default '{}',
  do_not_suggest boolean not null default false,
  notes text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
create index if not exists attachment_orgs_fields on public.attachment_orgs using gin (fields);

-- One row per organisation suggested to a student, with the student's own progress.
create table if not exists public.attachment_suggestions (
  id uuid primary key default gen_random_uuid(),
  candidate_id uuid not null references public.candidates(id) on delete cascade,
  org_id uuid not null references public.attachment_orgs(id) on delete cascade,
  score int,
  reason text,
  status text not null default 'suggested' check (status in ('suggested','applied','response','placed','not_interested')),
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique (candidate_id, org_id)
);
create index if not exists attachment_suggestions_org_month on public.attachment_suggestions (org_id, created_at);

-- The student's school letter and the details read from it.
alter table public.candidates add column if not exists attachment jsonb;
alter table public.candidates add column if not exists attachment_letter_path text;

alter table public.attachment_fields enable row level security;
alter table public.attachment_orgs enable row level security;
alter table public.attachment_suggestions enable row level security;
drop policy if exists "staff manage attachment orgs" on public.attachment_orgs;
create policy "staff manage attachment orgs" on public.attachment_orgs for all using (public.is_staff()) with check (public.is_staff());
drop policy if exists "staff read attachment fields" on public.attachment_fields;
create policy "staff read attachment fields" on public.attachment_fields for select using (public.is_staff());
drop policy if exists "student sees own suggestions" on public.attachment_suggestions;
create policy "student sees own suggestions" on public.attachment_suggestions for select using (
  public.is_staff() or candidate_id in (select id from candidates where user_id = auth.uid()));
-- The directory itself is never public: students only see the organisations matched to them (served by the site's server).

-- Rebuilds the directory from the CV bank and the job board. Web and staff entries are kept and merged in.
create or replace function public.refresh_attachment_orgs() returns jsonb language plpgsql security definer set search_path = public as $$
declare n int;
begin
  update attachment_orgs set past_students = 0, past_roles = '{}', hiring_jobs = 0,
    advertised_attachment = (source_url is not null), last_advert = null;

  with past_rows as (
    select attachment_org_key(x->>'org') k, trim(x->>'org') name, trim(x->>'title') title, c.id cid,
           attachment_town(x->>'location') town,
           attachment_fields_for(x->>'title') tf,
           attachment_fields_for((select string_agg(ed->>'qualification', ' ')
              from jsonb_array_elements(case when jsonb_typeof(c.profile->'education') = 'array' then c.profile->'education' else '[]'::jsonb end) ed
              where ed->>'qualification' ~* '(degree|diploma|b\.?sc|b\.?com|b\.?eng|b\.?tech|\mhnd\M|bachelor|honours|national certificate|higher national|m\.?sc|master)'
                and ed->>'qualification' !~* '^\s*(zimsec|cambridge)?\s*(a|o|advanced|ordinary).?level')) qf
    from candidates c
    cross join lateral jsonb_array_elements(case when jsonb_typeof(c.profile->'experience') = 'array' then c.profile->'experience' else '[]'::jsonb end) x
    where c.status <> 'removed'
      and attachment_is_placement(x->>'title')
      and attachment_org_ok(x->>'org')
      and coalesce(x->>'location', '') !~* '(south africa|botswana|zambia|namibia|mozambique|malawi|kenya|tanzania|united kingdom|\muk\M|china|india|dubai|\muae\M|australia|\musa\M|united states|canada|germany|poland|cyprus|turkey|russia|johannesburg|cape town|pretoria|durban|gaborone|lusaka|windhoek|maputo)'
  ), past as (
    select k, mode() within group (order by name) name, count(distinct cid)::int past_students,
           (array_agg(distinct title))[1:6] past_roles,
           array(select distinct f from past_rows p2, unnest(case when cardinality(p2.tf) > 0 then p2.tf else p2.qf end) f where p2.k = p.k) fields,
           array_remove(array_agg(distinct town), null) towns
    from past_rows p group by k
  ), job_rows as (
    select attachment_org_key(employer_name) k, trim(employer_name) name, attachment_town(location) town,
           attachment_fields_for(coalesce(category, '') || ' ' || coalesce(title, '')) f,
           attachment_is_placement(coalesce(title, '') || ' ' || coalesce(category, '')) is_att, apply_email, created_at
    from jobs
    where work_mode = 'onsite' and coalesce(country, 'Zimbabwe') ilike '%zimbabwe%' and attachment_org_ok(employer_name)
  ), hiring as (
    select k, mode() within group (order by name) name, count(*)::int hiring_jobs, bool_or(is_att) advertised,
           max(created_at)::date last_advert,
           coalesce(max(apply_email) filter (where is_att), max(apply_email)) apply_email,
           array(select distinct x from job_rows j2, unnest(j2.f) x where j2.k = j.k) fields,
           array_remove(array_agg(distinct town), null) towns
    from job_rows j group by k
  ), merged as (
    select coalesce(p.k, h.k) k, coalesce(h.name, p.name) name,
           coalesce(p.past_students, 0) past_students, coalesce(p.past_roles, '{}') past_roles,
           coalesce(h.hiring_jobs, 0) hiring_jobs, coalesce(h.advertised, false) advertised, h.last_advert, h.apply_email,
           array(select distinct x from unnest(coalesce(p.fields, '{}') || coalesce(h.fields, '{}')) x) fields,
           array(select distinct x from unnest(coalesce(p.towns, '{}') || coalesce(h.towns, '{}')) x) towns,
           array_remove(array[case when p.k is not null then 'past_students' end, case when h.k is not null then 'hiring' end,
                              case when h.advertised then 'advertised' end], null) sources
    from past p full outer join hiring h on h.k = p.k
  )
  insert into attachment_orgs as o (name, name_key, fields, towns, sources, past_students, past_roles, hiring_jobs, advertised_attachment, last_advert, apply_email)
  select name, k, fields, towns, sources, past_students, past_roles, hiring_jobs, advertised, last_advert, apply_email from merged
  on conflict (name_key) do update set
    past_students = excluded.past_students, past_roles = excluded.past_roles, hiring_jobs = excluded.hiring_jobs,
    advertised_attachment = excluded.advertised_attachment or o.source_url is not null,
    last_advert = excluded.last_advert,
    apply_email = coalesce(o.apply_email, excluded.apply_email),
    fields = array(select distinct x from unnest(excluded.fields || o.web_fields) x),
    towns = array(select distinct x from unnest(excluded.towns || o.web_towns) x),
    sources = array(select distinct x from unnest(excluded.sources || array(select s from unnest(o.sources) s where s in ('web', 'staff'))) x),
    updated_at = now();

  -- Web and staff entries that have no CV or advert behind them keep their own fields and towns.
  update attachment_orgs set fields = web_fields, towns = web_towns,
    sources = array(select s from unnest(sources) s where s in ('web', 'staff')), updated_at = now()
  where past_students = 0 and hiring_jobs = 0 and sources && array['web', 'staff'];

  select count(*) into n from attachment_orgs where past_students > 0 or hiring_jobs > 0 or sources && array['web', 'staff'];
  return jsonb_build_object('organisations', n,
    'past_students', (select count(*) from attachment_orgs where past_students > 0),
    'hiring', (select count(*) from attachment_orgs where hiring_jobs > 0),
    'advertised_attachment', (select count(*) from attachment_orgs where advertised_attachment),
    'web', (select count(*) from attachment_orgs where 'web' = any(sources)));
end $$;

revoke execute on function public.refresh_attachment_orgs() from public, anon, authenticated;
revoke execute on function public.attachment_fields_for(text) from public, anon, authenticated;
grant execute on function public.refresh_attachment_orgs() to service_role;
grant execute on function public.attachment_fields_for(text) to service_role;

-- Organisations found advertising attachment or internship places on the internet (searched 27 Nov 2026).
-- source_url is the page where the advert was seen. Add more rows here or in Office > Attachment directory.
insert into public.attachment_orgs (name, name_key, sources, web_fields, web_towns, apply_email, source_url, advertised_attachment)
select v.name, public.attachment_org_key(v.name), array['web'], v.f, v.t, v.email, v.url, true
from (values
  ('Cimas Health Group', array['Human Resources','Accounting & Finance','IT & Computing','Supply Chain & Logistics','Banking & Insurance','Business & Administration','Marketing & Sales','Health & Laboratory'], array[]::text[], null, 'https://africarrieres.com/zimbabwe/en/jobs/internship-expiry-date-2026-07-14'),
  ('Zimbabwe School Examinations Council (ZIMSEC)', array['Accounting & Finance','Human Resources','Supply Chain & Logistics'], array[]::text[], null, 'https://www5.zimsec.co.zw/2026/01/14/2714/'),
  ('Picco Construction', array['Construction & Property'], array[]::text[], null, 'https://africarrieres.com/cameroon/en/jobs/student-on-attachment-quantity-surveying-expiry-date-2026-07-24'),
  ('Standards Association of Zimbabwe (SAZ)', array['Engineering & Technical','Science','Environment & SHEQ'], array['Harare'], null, 'https://everydayvacancies.co.zw/jobs/detailed/student-on-attachment'),
  ('Zimplats', array['Mining & Geology','Engineering & Technical','Science','Environment & SHEQ'], array['Selous','Ngezi'], 'humanresources@zimplats.com', 'https://zimplats.com/important-notice-to-job-seekers/'),
  ('Davis & Shirtliff Zimbabwe', array['Engineering & Technical','Marketing & Sales'], array['Harare'], null, 'https://www.davisandshirtliff.com/vacancies/117-vacancies/1027-intern-sales-engineer-zimbabwe-june-2026'),
  ('ZSE Holdings (Zimbabwe Stock Exchange)', array['Accounting & Finance','Banking & Insurance'], array[]::text[], 'jobs@zse.co.zw', 'https://www.zse.co.zw/?p=5721'),
  ('Old Mutual Zimbabwe', array['IT & Computing','Accounting & Finance','Marketing & Sales','Banking & Insurance'], array['Harare','Hwange','Beitbridge','Gwanda','Gokwe','Zvishavane','Chiredzi','Karoi','Murewa','Chipinge'], null, 'https://opportunitiesfeed.com/?p=258'),
  ('Hippo Valley Estates and Triangle', array['Engineering & Technical','Agriculture'], array['Chiredzi','Triangle'], null, 'https://openclass.co.zw/?p=14216'),
  ('Green Feathers Farm', array['Agriculture','Human Resources','Marketing & Sales'], array['Wedza'], null, 'https://pindula.co.zw/jobs/agriculture-students-attachment-wedza-hwedza-green-feathers-farm-pvt-ltd-zimbabwe-2024062810424360368'),
  ('Zimbabwe Institute of Public Administration and Management (ZIPAM)', array['Accounting & Finance','Supply Chain & Logistics','Hospitality & Tourism','Business & Administration','IT & Computing','Engineering & Technical'], array['Harare'], 'ziparecruit@gmail.com', 'https://pindula.co.zw/jobs/interns-harare-zimbabwe-institute-of-public-administration-and-management-zipam-zimbabwe-20240702155123470871'),
  ('Zimbabwe Investment and Development Agency (ZIDA)', array['Business & Administration','Accounting & Finance'], array[]::text[], null, 'https://pindula.co.zw/jobs/interns-harare-zimbabwe-institute-of-public-administration-and-management-zipam-zimbabwe-20240702155123470871'),
  ('Chamber of Mines of Zimbabwe', array['Accounting & Finance','Business & Administration'], array['Harare'], 'info@chamines.co.zw', 'https://pindula.co.zw/jobs/accounts-student-attache-harare-chamber-of-mines-of-zimbabwe-comz-zimbabwe-20240702101929336453'),
  ('CBZ Holdings', array['Accounting & Finance','Banking & Insurance','IT & Computing'], array[]::text[], null, 'https://www.dandaro.online/?p=20151'),
  ('Tobacco Industry and Marketing Board (TIMB)', array['Agriculture','IT & Computing','Supply Chain & Logistics','Human Resources','Business & Administration','Media & Communications'], array['Harare'], null, 'https://pindula.co.zw/jobs/students-on-attachment-ict-x3-harare-timb-zimbabwe-20240726173310789008'),
  ('SME Association of Zimbabwe', array['Business & Administration','Marketing & Sales'], array['Harare'], null, 'https://ihararejobs.com/job/attachment-students-april-2025-4224'),
  ('National Gallery of Zimbabwe', array['Supply Chain & Logistics'], array['Harare'], 'hr@nationalgallery.co.zw', 'https://www.pindula.co.zw/jobs/attachee-procurement-harare-national-gallery-of-zimbabwe-zimbabwe-20240526234616506753/'),
  ('Upper Manyame Sub-Catchment Council', array['Engineering & Technical','Environment & SHEQ','Human Resources','Supply Chain & Logistics'], array['Harare'], null, 'https://www.pindula.co.zw/jobs/attachment-student-technical-departmen-upper-manyame-sub-catchment-council-umscc-zimbabwe-2023030116233064465/'),
  ('Bindura University of Science Education', array['IT & Computing'], array['Bindura'], null, 'https://pindula.co.zw/jobs/student-interns-ict-x4-bindura-university-of-science-education-buse-zimbabwe-2024072861032736393'),
  ('Lancet Clinical Laboratories', array['Health & Laboratory','Science'], array['Harare'], null, 'https://www.pindula.co.zw/jobs/student-on-attachment-digital-data-harare-old-mutual-zimbabwe-zimbabwe-20240609114931695175/'),
  ('Zimbabwe Coalition on Debt and Development (ZIMCODD)', array['Accounting & Finance','Social Work & Development'], array['Harare'], null, 'https://www.pindula.co.zw/jobs/student-on-attachment-digital-data-harare-old-mutual-zimbabwe-zimbabwe-20240609114931695175/'),
  ('Traverze Travel', array['Hospitality & Tourism'], array['Harare'], null, 'https://pindula.co.zw/jobs/amp/lounge-attendant-attachee-harare-traverze-travel-zimbabwe-202409041713013958'),
  ('UNDP Zimbabwe', array['Media & Communications','Social Work & Development'], array['Harare'], null, 'https://www.impactpool.org/jobs/388596'),
  ('First Pack Marketing', array['Marketing & Sales'], array['Harare'], null, 'https://pindula.co.zw/jobs/marketing-attaches-x2-harare-old-mutual-zimbabwe-zimbabwe-202408014221630619'),
  ('Braford Investments', array['Accounting & Finance'], array['Harare'], null, 'https://www.pindula.co.zw/jobs/attachee-procurement-harare-national-gallery-of-zimbabwe-zimbabwe-20240526234616506753/'),
  ('Adult Rape Clinic', array['Accounting & Finance'], array['Harare'], null, 'https://www.pindula.co.zw/jobs/interns-january-2024-zimbabwe-institute-of-public-administration-and-management-zipam-zimbabwe-2024010131042750601/')
) as v(name, f, t, email, url)
on conflict (name_key) do update set
  web_fields = excluded.web_fields, web_towns = excluded.web_towns, source_url = excluded.source_url,
  apply_email = coalesce(public.attachment_orgs.apply_email, excluded.apply_email),
  sources = array(select distinct x from unnest(public.attachment_orgs.sources || array['web']) x), advertised_attachment = true;

-- Build the directory now. The site refreshes it every day and from Office > Attachment directory.
select public.refresh_attachment_orgs();
