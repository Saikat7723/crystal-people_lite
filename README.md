# Crystal People Lite

Open Demo.html in Chrome or Edge for the offline preview. Use the same browser profile for both roles. Select Manager and enter admin123. Click Write Review and score Rahul, submit, sign out, then choose Employee and enter rahul123. Local records live in browser storage and are accessible to anyone using that profile. Only use fictional data.

## Development
Use Node 22.12+ and run npm ci, then npm run dev. Run npx playwright install chromium and npm test for the local browser test. npm run build produces dist.

## Local Gemini coaching
Set GEMINI_API_KEY in .env and optionally GEMINI_MODEL, then restart npm run dev on localhost. With Supabase unset, Vite enables Gemini for fictional browser records on loopback only. Submission sends the current scores, month, feedback and up to five earlier score sets to Gemini. Generate Insights and Regenerate Insights save the result in this browser. Demo.html stays offline. Never put private keys in VITE_ variables.

## Connected deployment
1. Create a dedicated Supabase demo project. Run supabase/migrations/001_reviews.sql then 002_staff.sql once in the SQL editor. For an existing installation apply only the missing migration and rerun the fictional account seed to populate staff. Use a project with six-character demo passwords allowed.
2. Copy .env.example to .env. Supply the project URL, anon key, server-only service role key, Gemini key and an available Gemini model. Never prefix either private key with VITE_. Keep .env out of Git.
3. Run node --env-file=.env scripts/seed.js to provision the 21 confirmed fictional accounts. Only the seed script sets staff IDs. Connected mode starts with no reviews.
4. Push the source to GitHub and import the repository into Vercel as Vite, with the same five environment variables. Deploy from the repository root to include api/coach.js. Vite development serves /api/coach locally.
5. Check the connected demo label. Repeat the handoff above across two browsers. Confirm one row in Supabase, stored coaching, and no Rahul record returned in Priya's network response. Verify duplicate inserts fail. Check the selected model's quota before sharing.
6. Submit the deployment URL, repository URL, Technical-Overview.pdf and Note.md. Do not submit Demo.html as the connected app.

All accounts have visible demo passwords. Anyone can sign in as manager. Use synthetic feedback only, since comments and ratings are sent to Gemini. Disable the demo after evaluation. For real use replace shared credentials, restrict signup, rate-limit AI usage, and add privacy review and audit controls.

## Source map
- src/main.jsx mounts React. App.jsx composes the signed-in dashboard.
- src/components contains forms, team filters, summaries and review cards.
- src/hooks/useReviews.js coordinates sign-in, saving, and coaching.
- src/services selects Supabase or local storage. src/domain holds the roster and score and month helpers.
- api/coach.js authorizes requests and persists coaching. server/gemini.js calls Gemini 3.1 Flash-Lite and validates its output.
- supabase/migrations contains the schema and access policies. scripts holds provisioning and packaging utilities.
- tests covers the local browser workflow and service behavior with mocked Gemini responses.

Edit src files and run npm run demo to regenerate Demo.html and the PDF. Run npm run build for deployment. Never edit the generated HTML bundle directly.


Apply supabase/migrations/003_profile.sql after the staff migration for optional HTTPS avatar_url, designation and joining_date fields. Email comes from the signed-in Auth user. Account appearance is a per-user preference on this browser.

Apply 004_directory_email.sql before seeding demo accounts. The review workspace reads optional staff email, avatar_url, designation and joining_date from the directory.

## Reports and Insights
Deploy api/reports.js alongside api/coach.js. The report endpoint uses the verified manager token with the anon key and existing staff and review RLS policies. It fetches scoped records in pages, calculates summaries, and provides searchable paginated detail results. The offline demo runs the same calculations on fictional records. Run npm run demo before testing changes to the standalone bundle.

Periods use whole review months through the selected month, with a custom range of up to 120 months. Prior periods have the same number of months. Coverage is completed employee-months divided by roster size times months. The database has no historical eligibility roster, so this uses current assignments. Period changes are withheld above a 20 percentage point coverage gap. Per-record changes compare the immediately preceding calendar month. AI receives anonymous aggregate facts and uses fact references for numerical evidence. Reports include private staff data and should only be exported to authorized recipients.
