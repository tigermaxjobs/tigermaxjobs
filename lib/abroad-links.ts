// STAFF ONLY. Official pages and research sources for each Work Abroad route.
// Import this file only from server components, and render it only when the signed-in role is 'staff'.
// It must never be imported by a 'use client' file: that would ship the links to every visitor's browser.

export type OfficialLink = { label: string; url: string };

const EU = 'https://home-affairs.ec.europa.eu/policies/migration-and-asylum/eu-immigration-portal';

export const OFFICIAL_LINKS: Record<string, OfficialLink[]> = {
  'germany-opportunity-card': [
    { label: 'Make it in Germany: self-check', url: 'https://www.make-it-in-germany.com/en/visa-residence/opportunity-card/self-check' },
    { label: 'Apply online (Consular Services Portal)', url: 'https://digital.diplo.de/chancenkarte' }],
  'germany-apprenticeship': [{ label: 'Make it in Germany: vocational training visa', url: 'https://www.make-it-in-germany.com/en/visa-recognition/visa-types/training' }],
  'germany-short-term-work': [{ label: 'Federal Employment Agency: short-term quota employment', url: 'https://www.arbeitsagentur.de/unternehmen/fachkraefte-ausland/kurzzeitige-kontingentierte-beschaeftigung' }],
  'eu-blue-card': [
    { label: 'EU Immigration Portal: Austria, highly qualified', url: `${EU}/highly-qualified-worker-austria_en` },
    { label: 'Salary floors 2026 (Newland Chase summary)', url: 'https://newlandchase.com/global-increases-in-minimum-salaries-in-2026/' }],
  'ireland-critical-skills': [{ label: 'Critical Skills Occupations List', url: 'https://enterprise.gov.ie/en/what-we-do/workplace-and-skills/employment-permits/employment-permit-eligibility/highly-skilled-eligible-occupations-list/' }],
  'ireland-general-permit': [
    { label: 'Employment permits: latest updates', url: 'https://enterprise.gov.ie/en/what-we-do/workplace-and-skills/employment-permits/latest-updates/' },
    { label: 'Occupation list changes, 28 May 2026', url: 'https://enterprise.gov.ie/en/news-and-events/department-news/2026/may/20260528.html' }],
  'ireland-seasonal-2027': [{ label: 'Employment permits: latest updates', url: 'https://enterprise.gov.ie/en/what-we-do/workplace-and-skills/employment-permits/latest-updates/' }],
  'uk-skilled-worker': [{ label: 'NHS Employers: UK immigration policy updates', url: 'https://www.nhsemployers.org/articles/uk-immigration-policy-latest-updates-and-employer-implications' }],
  'uk-seasonal-worker': [
    { label: 'Home Office: sponsor a seasonal worker', url: 'https://assets.publishing.service.gov.uk/media/6942db70501cdd438f4cf573/Sponsor-a-Seasonal-Worker-12-25-v1.0__3_.pdf' },
    { label: 'Work Rights Centre: operators and process', url: 'https://www.workrightscentre.org/immigration-rights/seasonal-workers/application-process/' }],
  'uk-care-worker': [{ label: 'Scotland Migration Service: care worker changes', url: 'https://migrationservice.scotland.org/resources/guides/health-and-care-visa-changes-for-care-worker-roles' }],
  'france-shortage-jobs': [
    { label: 'EU Immigration Portal: employed worker, France', url: `${EU}/employed-worker-france_en` },
    { label: 'Shortage list update (Fragomen)', url: 'https://www.fragomen.com/insights/france-shortage-occupations-list-updated.html' }],
  'france-talent': [{ label: 'EU Immigration Portal: employed worker, France', url: `${EU}/employed-worker-france_en` }],
  'austria-red-white-red': [
    { label: 'migration.gv.at: skilled workers in shortage occupations', url: 'https://www.migration.gv.at/index8a08.html?id=1050' },
    { label: 'Work in Austria: shortage occupations 2026', url: 'https://www.workinaustria.com/en/about-us/blog/news-on-the-red-white-red-card-shortage-occupations' }],
  'belgium-flanders': [{ label: 'Flanders: middle-skilled shortage occupations', url: 'https://www.vlaanderen.be/en/work-permits-for-foreign-workers/work-permits-categories-and-procedures/work-permits-middle-skilled-shortage-occupations' }],
  'netherlands-skilled-migrant': [{ label: 'KPMG: 2026 salary thresholds', url: 'https://kpmg.com/xx/en/our-insights/gms-flash-alert/2026/flash-alert-2026-004.html' }],
  'switzerland-permit': [{ label: 'State Secretariat for Migration: quotas', url: 'https://www.sem.admin.ch/en/newnsb/7HwBjdg5HpBA' }],
  'denmark-pay-limit': [{ label: 'Deloitte Denmark: 2026 thresholds and Positive List', url: 'https://www.deloitte.com/dk/en/services/tax/perspectives/immigration-news-january-2026.html' }],
  'sweden-work-permit': [{ label: 'Swedish Migration Agency: rules from 1 June 2026', url: 'https://www.migrationsverket.se/en/news/2026-04-17-new-rules-for-work-permits-from-1-june-2026.html' }],
  'finland-seasonal': [{ label: 'Finnish Immigration Service: seasonal work', url: 'https://migri.fi/en/-/kausityo-paasivu-en-2' }],
  'norway-seasonal': [{ label: 'UDI: seasonal workers', url: 'https://udi.no/en/want-to-apply/work-immigration/seasonal-workers/' }],
  'spain-shortage-jobs': [
    { label: 'EU Immigration Portal: employed worker, Spain', url: `${EU}/employed-worker-spain_en` },
    { label: 'Q3 2026 hard-to-fill list (ARC Legal)', url: 'https://www.arc-legal.es/en/sepe-publishes-the-third-quarter-2026-shortage-occupation-list-with-no-significant-changes-from-the-beginning-of-the-year/' }],
  'portugal-work-visa': [{ label: 'Fragomen: Portugal reforms in effect', url: 'https://www.fragomen.com/insights/portugal-significant-immigration-reforms-in-effect.html' }],
  'italy-decreto-flussi': [{ label: 'Italy 2027 pre-filling (EIG Law)', url: 'https://eiglaw.com/italy-opens-2027-work-permit-application-pre-filling/' }],
  'greece-invitation': [{ label: 'National Herald: 89,000 positions', url: 'https://www.thenationalherald.com/greece-hiring-89000-foreigners-in-agriculture-food-elderly-care/' }],
  'malta-single-permit': [{ label: 'Identità Malta', url: 'https://identita.gov.mt/?p=6352' }],
  'poland-work-permit': [
    { label: 'Polish labour offices: seasonal permits', url: 'https://lang-psz.praca.gov.pl/en/-/10217864-zezwolenia-na-prace-sezonowa' },
    { label: 'Polish consulate, Pretoria: national visa', url: 'https://www.gov.pl/web/southafrica/d-type-national-visa' }],
  'czechia-employee-card': [{ label: 'EU Immigration Portal: employed worker, Czechia', url: `${EU}/employed-worker-czechia_en` }],
  'romania-work-permit': [{ label: 'Romania 2026 quota (Workadis)', url: 'https://www.workadis.com/en/resources/foreign-worker-quota-2026/' }],
  'croatia-work-permit': [{ label: 'EU Immigration Portal: seasonal worker, Croatia', url: `${EU}/seasonal-worker-croatia_en` }],
  'austria-seasonal': [
    { label: 'migration.gv.at: seasonal workers', url: 'https://www.migration.gv.at/en/types-of-immigration/fixed-term-employment/seasonal-workers/' },
    { label: 'EU Immigration Portal: seasonal worker, Austria', url: `${EU}/seasonal-worker-austria_en` }],
  'france-seasonal': [
    { label: 'Service-Public: seasonal worker residence card', url: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F21516?lang=en' },
    { label: 'France-Visas: salaried employment', url: 'https://france-visas.gouv.fr/en/activite-salariee' }],
  'belgium-seasonal': [{ label: 'EU Immigration Portal: seasonal worker, Belgium', url: `${EU}/seasonal-worker-belgium_en` }],
  'belgium-wallonia-brussels': [
    { label: 'Wallonia: shortage occupations for foreign workers', url: 'https://emploi.wallonie.be/en/home/travailleurs-etrangers/permis-de-travail/metiers-en-penurie-pour-travailleurs-etrangers.html' },
    { label: 'KPMG: Brussels list, July 2026', url: 'https://kpmg.com/xx/en/our-insights/gms-flash-alert/2026/flash-alert-2026-233.html' }],
  'slovakia-national-visa': [
    { label: 'Fragomen: visa access for shortage industries', url: 'https://www.fragomen.com/insights/slovakia-visa-access-for-labor-shortage-industries-to-be-eased.html' },
    { label: 'Trans.info: driver visas up to one year', url: 'https://trans.info/en/slovakia-doubles-visa-length-506087' }],
  'slovenia-single-permit': [
    { label: 'Employment Service of Slovenia: work in Slovenia', url: 'https://www.ess.gov.si/en/jobseekers/employment-of-non-eu-migrant-workers/work-in-slovenia' },
    { label: 'gov.si: employment of foreign nationals', url: 'https://www.gov.si/en/topics/employment-and-work-of-foreign-nationals/' }],
  'latvia-work-visa': [
    { label: 'State Employment Agency: third-country nationals', url: 'https://www.nva.gov.lv/en/employment-third-country-nationals-latvia' },
    { label: 'EU Immigration Portal: seasonal worker, Latvia', url: `${EU}/seasonal-worker-latvia_en` }],
  'cyprus-general-employment': [{ label: 'Cyprus Mail: who can legally work', url: 'https://cyprus-mail.com/2026/09/27/cyprus-labour-shortages-who-can-legally-work' }],
  'iceland-shortage-permit': [{ label: 'island.is: apply for a work permit', url: 'https://island.is/en/apply-for-a-work-permit' }],
  'albania-unique-permit': [{ label: 'Fragomen: Albania Unique Permit', url: 'https://www.fragomen.com/insights/albania-combined-visa-work-and-residence-permit-now-available.html' }],
  'bosnia-work-permit': [{ label: 'Labour and Employment Agency of BiH: quota', url: 'https://arz.gov.ba/en/portal/post/u-2025-godini-izdato-6702-vazece-radne-dozvole-u-bosni-i-hercegovini-1777892945285' }],
  'estonia-residence-permit': [{ label: 'EU Immigration Portal: employed worker, Estonia', url: `${EU}/employed-worker-estonia_en` }],
  'hungary-guest-worker': [{ label: 'CMS: Hungary stops guest worker permits', url: 'https://cms.law/en/hun/legal-updates/hungary-stops-guest-worker-residence-permits-what-does-this-mean-for-employers' }],
  'eu-talent-pool': [{ label: 'EURES: EU Talent Pool', url: 'https://eures.europa.eu/cant-find-talent-you-need-europe-2026-06-03_en' }],
  'new-zealand-aewv': [{ label: 'Immigration New Zealand: English requirement', url: 'https://www.immigration.govt.nz/about-us/news-centre/english-language-requirements-extended-to-aewv-skill-level-3-roles/' }],
  'new-zealand-seasonal': [{ label: 'Immigration New Zealand: new seasonal visas', url: 'https://www.immigration.govt.nz/about-us/news-centre/new-seasonal-visas-open-8-december-2025' }],
  'australia-skills-in-demand': [{ label: 'Home Affairs: Skills in Demand visa (482)', url: 'https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/temporary-skill-shortage-482' }],
  'canada-express-entry': [
    { label: 'IRCC: 2026 Express Entry categories', url: 'https://www.canada.ca/en/immigration-refugees-citizenship/news/2026/02/canada-prioritizes-top-talent-in-2026-immigration-express-entry-categories.html' },
    { label: 'IRCC: October 2026 changes', url: 'https://www.canada.ca/en/immigration-refugees-citizenship/news/2026/10/canada-refocusing-express-entry-on-top-talent-that-drives-economic-growth.html' }],
  'usa-work-visas': [{ label: 'US State Department: suspension of visa issuance', url: 'https://travel.state.gov/en/newsroom/visas/2026/suspension-of-visa-issuance-to-foreign-nationals-to-protect-the-security-of-the-united-states.html' }],
  'japan-specified-skilled-worker': [
    { label: 'Japan MOFA: work and long-term stay visas', url: 'https://www.mofa.go.jp/j_info/visit/visa/long/index.html' },
    { label: 'Japan Foundation: test countries', url: 'https://www.jpf.go.jp/e/project/japanese/ssw/' }],
  'gulf-employer-visas': [{ label: 'ILO: Africa–Gulf labour mobility dialogue', url: 'https://ilo.org/resource/news/ilo-backs-action-advance-sustainable-labour-mobility-between-africa-and' }],
  'rwanda-teachers': [
    { label: 'Rwanda Ministry of Education: Zimbabwe personnel', url: 'https://mineduc.gov.rw/news-detail/mineduc-receives-zimbabwe-teaching-staff' },
    { label: 'ZBC: second group of 143', url: 'https://www.zbcnews.co.zw/?p=51850' }],
  'african-union-youth-volunteers': [
    { label: 'African Union: Youth Volunteer Corps', url: 'https://www.au.int/en/volunteer/african-union-youth-volunteer-corps' },
    { label: 'AU careers portal', url: 'https://jobs.au.int' }],
  'zimbabwe-global-skills': [{ label: 'The Herald: scheme approved', url: 'https://www.heraldonline.co.zw/govt-approves-scheme-to-protect-workers-in-diaspora/' }],
  'germany-kenya-partnership': [{ label: 'German Labour Ministry: meeting with Kenya', url: 'https://www.bmas.de/EN/Services/Press/recent-publications/2025/meeting-with-kenya-on-sufficient-pool-of-skilled-labour.html' }],
};
