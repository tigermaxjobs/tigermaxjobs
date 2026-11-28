// Minimal stand-in for Supabase (auth + REST + storage) so the site's screens can be exercised locally
// without touching the live database. In-memory only.
import http from 'node:http';
const users = new Map(); // email -> {id,password,role,full_name}
const tables = { profiles: [], candidates: [], jobs: [
  { id: 'j1', title: 'Accounts Clerk', employer_name: 'Mock Milling', location: 'Harare', work_mode: 'onsite', country: 'Zimbabwe', category: 'Accounting', closes: '2026-12-20', featured: true, pay: null, status: 'live', summary: 'Keep the books.', requirements: ['Diploma'], documents: ['CV'], apply_method: 'platform' },
  { id: 'j2', title: 'Remote Support Agent', employer_name: 'Mock Online', location: null, work_mode: 'remote', country: 'Online', category: 'Customer Service', closes: null, featured: false, pay: 'US$400', status: 'live', summary: 'Help customers.', requirements: [], documents: [], apply_method: 'email' },
], applications: [], employers: [] };
users.set('staff@example.com', { id: 'staff1', email: 'staff@example.com', password: 'staffpass1', role: 'staff', full_name: 'Office' });
tables.profiles.push({ id: 'staff1', role: 'staff', full_name: 'Office' });
tables.employers.push({ id: 'e-seed', owner_id: 'nobody', name: 'Seed Mining', verified: false, listing_credits: 0, plan: 'none', contact_email: 'hr@seed.example' });
let failNext = 0, delay = Number(process.env.MOCK_DELAY || 400), uploads = [];
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
const token = u => `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: u.id, email: u.email, role: 'authenticated', exp: Math.floor(Date.now() / 1000) + 3600 })}.sig`;
const userObj = u => ({ id: u.id, aud: 'authenticated', role: 'authenticated', email: u.email, user_metadata: { role: u.role, full_name: u.full_name }, app_metadata: {}, created_at: new Date().toISOString() });
const byToken = h => { try { const p = JSON.parse(Buffer.from((h || '').split(' ')[1].split('.')[1], 'base64url')); return [...users.values()].find(u => u.id === p.sub); } catch { return null; } };
http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x'); const chunks = []; for await (const c of req) chunks.push(c);
  const raw = Buffer.concat(chunks); let body = {}; try { body = JSON.parse(raw.toString() || '{}'); } catch {}
  const send = (code, obj, headers = {}) => setTimeout(() => { res.writeHead(code, { 'content-type': 'application/json', ...headers }); res.end(JSON.stringify(obj)); }, delay);
  const p = url.pathname;
  if (p === '/__control') { if (url.searchParams.has('fail')) failNext = Number(url.searchParams.get('fail')); if (url.searchParams.has('delay')) delay = Number(url.searchParams.get('delay')); res.end(JSON.stringify({ users: [...users.keys()], tables, uploads })); return; }
  if (failNext > 0 && req.method !== 'GET' && p.startsWith('/rest')) { failNext--; return send(500, { message: 'mock database failure', code: 'XX000' }); }
  if (p === '/auth/v1/admin/users' && req.method === 'POST') {
    if (users.has(body.email)) return send(422, { code: 422, error_code: 'email_exists', msg: 'A user with this email address has already been registered' });
    const u = { id: 'u' + (users.size + 1), email: body.email, password: body.password, role: body.user_metadata?.role || 'candidate', full_name: body.user_metadata?.full_name };
    users.set(u.email, u); tables.profiles.push({ id: u.id, role: u.role, full_name: u.full_name });
    return send(200, userObj(u));
  }
  if (p === '/auth/v1/token') {
    const u = users.get(body.email);
    if (!u || u.password !== body.password) return send(400, { code: 400, error_code: 'invalid_credentials', msg: 'Invalid login credentials' });
    return send(200, { access_token: token(u), token_type: 'bearer', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, refresh_token: 'r-' + u.id, user: userObj(u) });
  }
  if (p === '/auth/v1/user') { const u = byToken(req.headers.authorization); return u ? send(200, userObj(u)) : send(401, { code: 401, msg: 'invalid JWT' }); }
  if (p === '/auth/v1/logout') return send(204, {});
  if (p === '/auth/v1/recover') return send(200, {});
  if (p.startsWith('/storage/v1/object/')) { uploads.push({ path: p, bytes: raw.length }); return send(200, { Key: p, Id: 'x' }); }
  if (p.startsWith('/rest/v1/rpc/')) return send(200, null);
  if (p.startsWith('/rest/v1/')) {
    const t = p.split('/')[3]; const rows = (tables[t] ||= []);
    const filt = r => [...url.searchParams].every(([k, v]) => !v.startsWith('eq.') || String(r[k]) === v.slice(3));
    const single = (req.headers.accept || '').includes('vnd.pgrst.object');
    if (req.method === 'GET') { const got = rows.filter(filt); if (single) return got.length ? send(200, got[0]) : send(406, { code: 'PGRST116', message: 'no rows', details: 'The result contains 0 rows' }); return send(200, got); }
    if (req.method === 'POST') { const add = (Array.isArray(body) ? body : [body]).map(r => ({ id: t[0] + (rows.length + 1), ...r })); rows.push(...add); return send(201, single ? add[0] : add); }
    if (req.method === 'PATCH') { const got = rows.filter(filt); got.forEach(r => Object.assign(r, body)); return send(200, got); }
    return send(200, []);
  }
  send(404, { message: 'mock: not found ' + p });
}).listen(54999, () => console.log('mock supabase on 54999'));
