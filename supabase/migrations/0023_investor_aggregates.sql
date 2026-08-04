-- ============================================================================
-- Investor viewer aggregates — the PII boundary for /i/*
--
-- The rule this schema exists to enforce: a component must never receive a cell
-- it would have to decide to hide. Suppression happens here, in SQL, where it
-- cannot be forgotten by a later refactor of the UI.
--
-- The source (lane_e.practo_bills_raw) is one clinic's billing, patient-level,
-- carrying mr_no. Three things about that shape drive the design below:
--
--   1. A treatment family with two line items IS one identifiable patient.
--      "Whitening & Cosmetic — AED 1,783.95, 2 items" is a person. So families
--      under 40 line items are folded into one bucket, and the fold happens in
--      the view, not in a filter the caller can pass differently.
--
--   2. department + month + clinic + an exact amount is a re-identifying tuple
--      in a single-clinic dataset — and one of those departments is paediatric.
--      Neither department nor month appears in the treatment GROUP BY at all.
--
--   3. 376 line items carry a DOCTOR NAME in the description field, a data
--      quality artefact of the Practo export. They are excluded at the source
--      CTE rather than by a CASE branch, because a CASE is only safe while its
--      branches stay in order and nobody reorders a WHERE clause by accident.
--
-- Everything reconciles to the cent: the folded bucket is a remainder, so the
-- total is preserved no matter which families clear the threshold.
-- ============================================================================

create schema if not exists inv;

comment on schema inv is
  'Aggregate-only views for the tokenised investor viewer. Nothing here may '
  'expose a row that describes one person. Never grant to anon.';

-- ── Treatment mix ───────────────────────────────────────────────────────────
create or replace view inv.v_treatment_mix_agg as
with lines as (
  select
    c ->> 'description' as description,
    coalesce(nullif(c ->> 'amount', '')::numeric, 0) as amount
  from lane_e.practo_bills_raw b
  cross join lateral jsonb_array_elements(b.data -> 'charges') as c
  where b.data ? 'charges'
    and jsonb_typeof(b.data -> 'charges') = 'array'
    -- Doctor-named lines never enter the pipeline. See note 3 above.
    and coalesce(c ->> 'charge_group', '') <> 'Doctor Charges'
),
mapped as (
  select
    case
      when description ilike '%orthodont%'
        or description ilike '%aligner%'
        or description ilike '%retainer%'
        or description ilike '%ipr%'
        or description ilike '%space maintainer%'
        or description ilike '%unerupted%'
        then 'Orthodontics & aligners'
      when description ilike '%prophylaxis%'
        or description ilike '%periodont%'
        or description ilike '%scaling%'
        then 'Hygiene & periodontics'
      else 'All other treatments'
    end as family,
    amount
  from lines
),
grouped as (
  select family, count(*) as items, round(sum(amount), 2) as revenue
  from mapped
  group by family
),
-- Families that clear the threshold keep their name; the rest are folded.
split as (
  select
    case when items >= 40 then family else 'All other treatments' end as family,
    items,
    revenue
  from grouped
)
select
  family,
  sum(items)::bigint as items,
  round(sum(revenue), 2) as revenue
from split
group by family;

comment on view inv.v_treatment_mix_agg is
  'Treatment revenue by family. Families under 40 line items are folded into '
  '"All other treatments" so no cell can describe a single patient. Excludes '
  'doctor-named lines at source. No department, no month, no clinic.';

-- ── Consultations, counted separately ───────────────────────────────────────
-- Derived from the Doctor Charges group rather than from a description match,
-- so the exclusion above cannot silently drop them from the totals.
create or replace view inv.v_consultation_agg as
select
  count(*)::bigint as items,
  round(sum(coalesce(nullif(c ->> 'amount', '')::numeric, 0)), 2) as revenue
from lane_e.practo_bills_raw b
cross join lateral jsonb_array_elements(b.data -> 'charges') as c
where b.data ? 'charges'
  and jsonb_typeof(b.data -> 'charges') = 'array'
  and coalesce(c ->> 'charge_group', '') = 'Doctor Charges';

comment on view inv.v_consultation_agg is
  'Consultation line items in total only. Never broken out by doctor — a '
  'per-clinician figure in a single clinic identifies a person.';

-- ── Billing vs collection ───────────────────────────────────────────────────
-- Grouped only by whether the bill carries an orthodontic contract. The smaller
-- cohort is 58 bills, comfortably above any re-identification concern, and the
-- split is the whole point: the concentration of revenue and the concentration
-- of unpaid balance are the same 58 bills.
create or replace view inv.v_bill_collection_agg as
with flagged as (
  select
    b.bill_key,
    exists (
      select 1
      from jsonb_array_elements(b.data -> 'charges') as c
      where c ->> 'description' ilike '%orthodont%'
    ) as is_ortho,
    coalesce(nullif(b.data ->> 'net_amount', '')::numeric, 0) as billed,
    coalesce(nullif(b.data ->> 'total_patient_payments', '')::numeric, 0) as received
  from lane_e.practo_bills_raw b
  where b.data ? 'charges' and jsonb_typeof(b.data -> 'charges') = 'array'
)
select
  is_ortho,
  count(*)::bigint as bills,
  round(sum(billed), 2) as billed,
  round(sum(received), 2) as received,
  round(sum(billed) - sum(received), 2) as outstanding,
  case when sum(billed) > 0
    then round(100 * sum(received) / sum(billed), 1)
    else null end as collected_pct
from flagged
group by is_ortho;

comment on view inv.v_bill_collection_agg is
  'Billed vs received, split only by orthodontic contract. Smallest cohort 58 '
  'bills. Carries no dates, no departments and no identifiers.';

-- ── Coverage, so the viewer can state its own window honestly ───────────────
create or replace view inv.v_billing_coverage as
select
  count(*)::bigint as bills,
  min(bill_date) as first_bill,
  max(bill_date) as last_bill,
  round(sum(coalesce(nullif(data ->> 'net_amount', '')::numeric, 0)), 2) as billed
from lane_e.practo_bills_raw;

comment on view inv.v_billing_coverage is
  'The window the billing figures actually cover, so the page can print its own '
  'limits rather than implying it speaks for the whole group.';
