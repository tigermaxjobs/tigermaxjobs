# Interaction tests

Browser tests for the site-wide interaction system (`lib/interaction`). They run the real site against a
small in-memory stand-in for Supabase, so they never touch the live database.

```
npm i -D playwright            # once, on your own computer (not needed on Render)
node tests/interaction/mock-supabase.mjs &
# .env.local: NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54999, any text for the two keys
npm run build && npm start &
node tests/interaction/flows.mjs desktop && node tests/interaction/flows.mjs mobile
# restart the mock, then:
node tests/interaction/roles.mjs desktop && node tests/interaction/roles.mjs mobile
```

`flows.mjs` covers sign-up, the CV form and upload field, unsaved-changes warning, dropped connection,
database failure, search, applying for a job, offline and sign out. `roles.mjs` covers employer registration,
company profile, posting a vacancy, payment start without Paynow, and staff actions with confirmation dialogs.

Not covered (they need Paynow, the Claude API or real data): a completed payment, reading an attachment
letter, taking a test end to end, workshop registration, certificates.
