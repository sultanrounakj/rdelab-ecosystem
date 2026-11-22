-- Development/test fixtures only. Do not run this seed against production.
-- The Auth fixtures have no usable password; they exist to satisfy profiles.id foreign keys.

begin;

-- These fields are queried by the institution directory but are absent from
-- the original institutions table migration.
alter table public.institutions
  add column if not exists country text,
  add column if not exists city text,
  add column if not exists is_verified boolean not null default false;

insert into auth.users (
  id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  raw_app_meta_data,
  raw_user_meta_data,
  created_at,
  updated_at
)
values
  ('00000000-0000-4000-8000-000000000101', 'authenticated', 'authenticated', 'student.one@example.test', '', now(), '{"provider":"email","providers":["email"]}'::jsonb, '{"role":"student","full_name":"Aarav Mehta"}'::jsonb, now() - interval '12 days', now()),
  ('00000000-0000-4000-8000-000000000102', 'authenticated', 'authenticated', 'student.two@example.test', '', now(), '{"provider":"email","providers":["email"]}'::jsonb, '{"role":"student","full_name":"Maya Iyer"}'::jsonb, now() - interval '10 days', now()),
  ('00000000-0000-4000-8000-000000000103', 'authenticated', 'authenticated', 'student.three@example.test', '', now(), '{"provider":"email","providers":["email"]}'::jsonb, '{"role":"student","full_name":"Kabir Shah"}'::jsonb, now() - interval '8 days', now()),
  ('00000000-0000-4000-8000-000000000104', 'authenticated', 'authenticated', 'student.four@example.test', '', now(), '{"provider":"email","providers":["email"]}'::jsonb, '{"role":"student","full_name":"Ananya Rao"}'::jsonb, now() - interval '6 days', now()),
  ('00000000-0000-4000-8000-000000000105', 'authenticated', 'authenticated', 'student.five@example.test', '', now(), '{"provider":"email","providers":["email"]}'::jsonb, '{"role":"student","full_name":"Dev Patel"}'::jsonb, now() - interval '4 days', now()),
  ('00000000-0000-4000-8000-000000000106', 'authenticated', 'authenticated', 'client.one@example.test', '', now(), '{"provider":"email","providers":["email"]}'::jsonb, '{"role":"client","full_name":"Priya Nair"}'::jsonb, now() - interval '9 days', now()),
  ('00000000-0000-4000-8000-000000000107', 'authenticated', 'authenticated', 'client.two@example.test', '', now(), '{"provider":"email","providers":["email"]}'::jsonb, '{"role":"client","full_name":"Rohan Desai"}'::jsonb, now() - interval '7 days', now()),
  ('00000000-0000-4000-8000-000000000108', 'authenticated', 'authenticated', 'client.three@example.test', '', now(), '{"provider":"email","providers":["email"]}'::jsonb, '{"role":"client","full_name":"Nisha Kapoor"}'::jsonb, now() - interval '5 days', now())
on conflict do nothing;

insert into public.profiles (id, role, full_name, email)
select
  id,
  case
    when raw_user_meta_data ->> 'role' in ('student', 'client') then raw_user_meta_data ->> 'role'
    else 'genz'
  end,
  raw_user_meta_data ->> 'full_name',
  email
from auth.users
where email in (
  'student.one@example.test',
  'student.two@example.test',
  'student.three@example.test',
  'student.four@example.test',
  'student.five@example.test',
  'client.one@example.test',
  'client.two@example.test',
  'client.three@example.test'
)
on conflict do nothing;

-- The admin overview counts B2B clients from this table, separately from client profiles.
insert into public.b2b_clients (id, company_name, subscription_tier, status)
values
  ('00000000-0000-4000-8000-000000000106', 'Northstar Learning Systems', 'Growth', 'active'),
  ('00000000-0000-4000-8000-000000000107', 'Meridian Commerce Group', 'Scale', 'active'),
  ('00000000-0000-4000-8000-000000000108', 'Cedarline Health Technologies', 'Starter', 'active')
on conflict do nothing;

insert into public.disputes (id, status)
values
  ('00000000-0000-4000-8000-000000000201', 'pending'),
  ('00000000-0000-4000-8000-000000000202', 'pending')
on conflict do nothing;

insert into public.projects (id, client_id, title, status, progress, budget)
values
  ('00000000-0000-4000-8000-000000000301', '00000000-0000-4000-8000-000000000106', 'Student Services Portal', 'in_progress', 65, 5000),
  ('00000000-0000-4000-8000-000000000302', '00000000-0000-4000-8000-000000000107', 'Commerce Operations Platform', 'planning', 20, 12000),
  ('00000000-0000-4000-8000-000000000303', '00000000-0000-4000-8000-000000000108', 'Clinic Scheduling Experience', 'completed', 100, 8000)
on conflict do nothing;

insert into public.blogs (id, slug, title, category, status, content)
values
  (
    '00000000-0000-4000-8000-000000000401',
    'designing-resilient-saas-platforms',
    'Designing Resilient SaaS Platforms for Real Growth',
    'Engineering',
    'published',
    '<p>Resilient SaaS platforms are built around clear service boundaries, observable workflows, and recovery paths that are tested before a production incident. The goal is not to prevent every failure; it is to keep a local failure from becoming a customer-wide outage.</p><h2>Start with the user journey</h2><p>Map the critical actions customers depend on, then give each action a measurable service objective. Queue non-urgent work, make retries safe with idempotency keys, and expose useful status when a dependency is unavailable.</p><p>Teams that review these signals regularly can scale with confidence instead of relying on a last-minute infrastructure rewrite.</p>'
  ),
  (
    '00000000-0000-4000-8000-000000000402',
    'practical-ai-workflows-for-operations',
    'Practical AI Workflows for Operations Teams',
    'AI & Automation',
    'published',
    '<p>Strong AI automation begins with a narrow, repeatable workflow. Choose a task with clear inputs and an observable outcome, such as sorting service requests or extracting fields from invoices, before introducing a model into a high-impact decision.</p><h2>Keep people in the loop</h2><p>Set confidence thresholds, route ambiguous cases to a person, and record the reason for every automated action. A useful pilot also measures time saved, correction rates, and the number of cases escalated.</p><p>This approach gives operations teams evidence to expand automation responsibly and makes it easier to explain how the system behaves.</p>'
  ),
  (
    '00000000-0000-4000-8000-000000000403',
    'saas-pricing-that-supports-retention',
    'SaaS Pricing That Supports Retention',
    'SaaS & Finance',
    'published',
    '<p>Pricing works best when customers can connect each plan to an outcome they value. Start with the costs and support commitments behind the product, then group capabilities around customer maturity rather than an arbitrary feature count.</p><h2>Make expansion predictable</h2><p>Use a small number of understandable tiers, explain usage limits before they are reached, and give customers a clear path to change plans. Review retention and expansion together so that a short-term increase does not conceal friction for long-term users.</p><p>When pricing is transparent, sales conversations focus on fit and product teams gain better signals about where customers receive value.</p>'
  ),
  (
    '00000000-0000-4000-8000-000000000404',
    'modernizing-legacy-systems-in-small-steps',
    'Modernizing Legacy Systems in Small, Reversible Steps',
    'Product Strategy',
    'published',
    '<p>A legacy platform does not need to be replaced all at once to become easier to change. Begin by identifying the parts that create the most delivery risk, then add tests and telemetry around those boundaries before moving one capability at a time.</p><h2>Protect continuity while changing</h2><p>Keep old and new paths observable during a migration, compare their results, and define a rollback condition in advance. This lets a team learn from real traffic without committing the entire business to an unproven rewrite.</p><p>Incremental modernization turns a large technical bet into a sequence of smaller decisions with visible progress.</p>'
  ),
  (
    '00000000-0000-4000-8000-000000000405',
    'security-checks-for-fast-moving-teams',
    'Security Checks for Fast-Moving Product Teams',
    'Security',
    'published',
    '<p>Security reviews are most effective when they fit naturally into the delivery process. Keep dependencies current, validate authorization at service boundaries, and make sensitive actions produce an audit trail that teams can review.</p><h2>Make secure defaults easy</h2><p>Use least-privilege roles, short-lived credentials, and explicit handling for user-provided data. Add automated checks for common mistakes, then give engineers a clear path to resolve findings without blocking unrelated work.</p><p>Small, repeatable controls reduce the chance that security becomes a rushed release-day checklist.</p>'
  )
on conflict do nothing;

insert into public.institutions (
  id, name, type, location, country, city, source, status, is_verified, created_at
)
values
  ('00000000-0000-4000-8000-000000000501', 'Westmere Global University', 'University', 'Oxford, United Kingdom', 'United Kingdom', 'Oxford', 'Development seed', 'verified', true, now()),
  ('00000000-0000-4000-8000-000000000502', 'Meridian Institute of Technology', 'University', 'Pune, India', 'India', 'Pune', 'Development seed', 'verified', true, now()),
  ('00000000-0000-4000-8000-000000000503', 'Cedarline Pacific University', 'University', 'Vancouver, Canada', 'Canada', 'Vancouver', 'Development seed', 'verified', true, now()),
  ('00000000-0000-4000-8000-000000000504', 'Northstar Ridge University', 'University', 'Denver, United States', 'United States', 'Denver', 'Development seed', 'verified', true, now()),
  ('00000000-0000-4000-8000-000000000505', 'Lumen Coast Polytechnic', 'University', 'Melbourne, Australia', 'Australia', 'Melbourne', 'Development seed', 'verified', true, now()),
  ('00000000-0000-4000-8000-000000000506', 'Alderbrook School of Science', 'University', 'Dublin, Ireland', 'Ireland', 'Dublin', 'Development seed', 'verified', true, now()),
  ('00000000-0000-4000-8000-000000000507', 'Solstice International University', 'University', 'Osaka, Japan', 'Japan', 'Osaka', 'Development seed', 'verified', true, now()),
  ('00000000-0000-4000-8000-000000000508', 'Bluehaven Institute of Design', 'University', 'Singapore', 'Singapore', 'Singapore', 'Development seed', 'verified', true, now()),
  ('00000000-0000-4000-8000-000000000509', 'Al Noor Applied University', 'University', 'Abu Dhabi, United Arab Emirates', 'United Arab Emirates', 'Abu Dhabi', 'Development seed', 'verified', true, now()),
  ('00000000-0000-4000-8000-000000000510', 'Stonebridge Metropolitan University', 'University', 'Cape Town, South Africa', 'South Africa', 'Cape Town', 'Development seed', 'verified', true, now())
on conflict do nothing;

commit;
