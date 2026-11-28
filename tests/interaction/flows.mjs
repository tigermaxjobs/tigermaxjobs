import { chromium } from 'playwright';
const fixture = n => new URL(`./fixtures/${n}`, import.meta.url).pathname;
const BASE = 'http://localhost:3000', MOCK = 'http://127.0.0.1:54999';
const view = process.argv[2] === 'mobile' ? { width: 375, height: 740 } : { width: 1280, height: 860 };
const tag = process.argv[2] === 'mobile' ? 'phone' : 'desktop';
const results = []; const errors = [];
const check = (name, pass, detail = '') => { results.push({ name, pass }); console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`); };
const ctl = q => fetch(`${MOCK}/__control${q || ''}`).then(r => r.json());
const b = await chromium.launch({ channel: 'chrome' });
const ctx = await b.newContext({ viewport: view, isMobile: tag === 'phone', hasTouch: tag === 'phone' });
const p = await ctx.newPage();
p.on('pageerror', e => errors.push('pageerror: ' + e.message));
p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_|net::/.test(m.text())) errors.push('console: ' + m.text()); });
const email = `tester-${tag}-${Date.now()}@example.com`;
// A result counts as shown when it is a toast, or an on-page message that is inside the visible screen.
const toasts = async () => [...(await p.locator('.toast').allInnerTexts()), ...(await p.evaluate(() => [...document.querySelectorAll('main [data-flash]')].filter(e => { const r = e.getBoundingClientRect(); return r.top >= 56 && r.bottom <= innerHeight; }).map(e => e.innerText)))].map(t => t.replace(/\s+/g, ' '));
const closeToasts = async () => { for (const c of await p.locator('.toast-close').all()) await c.click().catch(() => {}); };
const submitBtn = sel => p.locator(sel);

// 1. Sign-up: validation error keeps what was typed
await p.goto(`${BASE}/signup`);
await p.fill('[name=full_name]', 'Test Person'); await p.fill('[name=email]', email);
await p.fill('[name=password]', 'password1'); await p.fill('[name=password2]', 'password2');
await p.check('[name=details_correct]');
const su = submitBtn('form.card button[type=submit]');
await su.evaluate(el => { window.__seen = []; new MutationObserver(() => window.__seen.push([el.innerText, el.disabled])).observe(el, { attributes: true, childList: true, subtree: true, characterData: true }); });
await su.click();
await p.waitForURL(/error=/);
const seen = await p.evaluate(() => window.__seen);
check('sign-up button changes to status and disables at once', seen.some(([t, d]) => t.includes('Creating your account') && d), JSON.stringify(seen[0]));
await p.waitForURL(/error=/); await p.waitForTimeout(900);
check('sign-up error is shown on the page and as a toast', (await p.locator('[data-flash=error]').innerText()).includes('do not match') && (await toasts()).some(t => t.includes('do not match')));
check('sign-up error keeps name, email and tick', await p.inputValue('[name=full_name]') === 'Test Person' && await p.inputValue('[name=email]') === email && await p.isChecked('[name=details_correct]'));
check('button is usable again after the error', !(await su.isDisabled()) && (await su.innerText()) === 'Create account');

// 2. Double click sends once; success goes to the dashboard
await closeToasts();
await p.fill('[name=password2]', 'password1');
const before = (await ctl()).users.length;
await su.dblclick(); await p.keyboard.press('Enter').catch(() => {});
await p.waitForURL(/\/candidate/, { timeout: 20000 }); await p.waitForTimeout(900);
check('double click creates exactly one account', (await ctl()).users.length === before + 1);
check('sign-up success lands on the dashboard with a welcome message', (await p.locator('[data-flash=ok]').first().innerText()).includes('Your account is ready') && (await toasts()).some(t => t.includes('Your account is ready')));

// 3. CV form: wrong file type refused in the browser
await closeToasts();
await p.setInputFiles('[name=cv]', fixture('wrong-type.exe'));
check('wrong file type is refused before sending', (await p.locator('.fileerror').innerText()).includes('not an accepted type'));
await p.setInputFiles('[name=cv]', fixture('cv.pdf'));
check('chosen file shows name and size', (await p.locator('.filestatus').first().innerText()).includes('cv.pdf'));

// 4. CV form: server refusal keeps every field and the file
await p.fill('main form [name=full_name]', 'Test Person'); await p.fill('form [name=phone]', '+263771000000'); await p.fill('form [name=location]', 'Gweru'); await p.fill('form [name=headline]', 'Accounts Clerk');
await p.selectOption('[name=hire_status]', 'open'); await p.selectOption('[name=has_passport]', 'yes');
await p.fill('[name=cv_text]', 'Ten years of bookkeeping.');
await p.check('[name=truthful]'); await p.check('[name=consent]');
const save = p.locator('button[type=submit]', { hasText: 'Save my CV' });
await save.click(); await p.waitForTimeout(120);
const during = await p.locator('button[type=submit].busy').innerText().catch(() => '');
const uploading = await p.locator('.filestatus').first().innerText();
check('CV save shows status on the button and an uploading line for the file', during.includes('Saving your CV profile') && uploading.includes('Uploading'), during);
await p.waitForURL(/error=/); await p.waitForTimeout(900);
check('server refusal (no job type ticked) is explained', (await p.locator('[data-flash=error]').innerText()).includes('at least one job type'));
check('refusal keeps typed fields, selections and the chosen file',
  await p.inputValue('form [name=location]') === 'Gweru' && await p.inputValue('[name=cv_text]') === 'Ten years of bookkeeping.' && await p.inputValue('[name=hire_status]') === 'open'
  && await p.isChecked('[name=truthful]') && (await p.locator('[name=cv]').evaluate(el => el.files.length)) === 1);

// 5. Unsaved-changes warning on leaving
await closeToasts();
//console.log('DBG dirty', await p.evaluate(() => [...document.querySelectorAll('form')].map(f => f.dataset.dirty || '-').join(',')), p.url().slice(0,80));
await p.locator(tag === 'phone' ? 'nav.tabbar a[href="/jobs"]' : 'header.top a[href="/jobs"]').click();
await p.waitForSelector('dialog.confirm[open]');
check('leaving with unsaved changes asks first', (await p.locator('dialog.confirm h2').innerText()).includes('Leave without saving'));
await p.locator('dialog.confirm button', { hasText: 'Stay on this page' }).click();
check('"Stay" keeps the page and the fields', p.url().includes('/candidate') && await p.inputValue('form [name=location]') === 'Gweru');

// 6. Connection drops mid-save: nothing lost, retry offered
await p.check('[name=modes][value=onsite]');
await p.route('**/candidate**', r => r.request().method() === 'POST' ? r.abort('connectionfailed') : r.continue());
await save.click(); await p.waitForSelector('.toast.error');
check('dropped connection shows an error with Try again', (await toasts()).some(t => t.includes('could not reach the server') && t.includes('Try again')));
check('dropped connection keeps the fields', await p.inputValue('[name=cv_text]') === 'Ten years of bookkeeping.' && !(await save.isDisabled()));
await p.unroute('**/candidate**');

// 7. Database failure: plain-language error, nothing lost
await closeToasts(); await ctl('?fail=1');
await save.click(); await p.waitForURL(/error=/); await p.waitForTimeout(900);
check('database failure is reported, not hidden', (await p.locator('[data-flash=error]').count()) === 1 && await p.inputValue('form [name=location]') === 'Gweru');

// 8. Retry succeeds: success only after the server confirms
await closeToasts();
await save.click(); await p.waitForURL(/saved=1/, { timeout: 20000 }); await p.waitForTimeout(900);
const state = await ctl();
check('CV saved: success message, row in database, file in storage', (await p.locator('[data-flash=ok]').first().innerText()).includes('Saved') && state.tables.candidates.length >= 1 && state.uploads.some(u => u.path.includes('/cvs/')));
await closeToasts();
await p.locator(tag === 'phone' ? 'nav.tabbar a[href="/jobs"]' : 'header.top a[href="/jobs"]').click();
await p.waitForTimeout(100);
const bar = await p.locator('.navbar-progress.on').count(); const skel = await p.locator('.skeleton').count();
await p.waitForURL(/\/jobs$/);
check('after saving there is no unsaved warning, and navigation shows progress at once', (await p.locator('dialog.confirm[open]').count()) === 0 && (bar + skel) > 0, `bar ${bar}, skeleton ${skel}`);

// 9. Job search updates the address without a full reload
await p.waitForSelector('a.job');
await p.evaluate(() => { window.__same = true; });
await p.fill('.search [name=q]', 'Accounts'); await p.locator('.search button').click();
await p.waitForURL(/q=Accounts/);
check('search updates the address and keeps the page loaded', await p.evaluate(() => window.__same === true));

// 10. Apply for a job, then try again
await p.locator('a.job').first().click(); await p.waitForURL(/\/jobs\/j/);
const apply = p.locator('button[type=submit]', { hasText: 'Apply with my Tigermax CV' });
const apps0 = (await ctl()).tables.applications.length;
await apply.click(); await p.waitForTimeout(60);
const applying = await p.locator('main button[type=submit]').first().innerText();
await p.waitForURL(/applied=1/); await p.waitForTimeout(900);
check('apply shows "Submitting application…" then confirms', applying.includes('Submitting application') && (await ctl()).tables.applications.length === apps0 + 1, applying);
await p.waitForSelector('.toast, main [data-flash]'); await closeToasts();
await p.goBack(); await p.waitForURL(/\/jobs\/j/); await p.waitForSelector('button[type=submit]:has-text("Apply with my Tigermax CV")');
await p.locator('button[type=submit]', { hasText: 'Apply with my Tigermax CV' }).click();
await p.waitForURL(/\/candidate/); await p.waitForSelector('.toast, main [data-flash]', { timeout: 20000 }); await p.waitForTimeout(300);
check('applying twice does not duplicate and says so', (await ctl()).tables.applications.length === apps0 + 1 && (await toasts()).some(t => t.includes('already applied')));
check('one-time message is removed from the address', !p.url().includes('ok='));

// 11. Offline
await closeToasts(); await ctx.setOffline(true);
await p.locator('button[type=submit]', { hasText: 'Confirm my status' }).click();
await p.waitForSelector('.toast.error');
check('offline: nothing sent, clear message', (await toasts()).some(t => t.includes('You are offline')));
await ctx.setOffline(false); await closeToasts();

// 12. Accessibility hooks and layout
check('status regions for screen readers exist', (await p.locator('[aria-live=polite]').count()) >= 1 && (await p.locator('[aria-live=assertive]').count()) >= 1);
const overflow = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
check('no sideways scrolling', overflow <= 1, `overflow ${overflow}px`);

// 13. Sign out
if (tag === 'desktop') {
  await p.locator('header.top button', { hasText: 'Sign out' }).click();
  await p.waitForURL(u => new URL(u).pathname === '/'); check('sign out returns to the home page', true);
}
check('no script errors in the browser', errors.length === 0, errors.slice(0, 3).join(' | '));
const failed = results.filter(r => !r.pass).length;
console.log(`\n${tag}: ${results.length - failed}/${results.length} passed`);
await b.close();
process.exit(failed ? 1 : 0);
