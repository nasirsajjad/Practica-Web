# Practica

Run commands from the practica folder. The root package manages both applications. Tested on Windows with Node 26 and npm 12.

## Local development

```powershell
npm install
npm run seed
npm run dev
```

Open http://localhost:3000 using localhost as written. The API listens on port 5000. /api is proxied through Next. The default embedded development process runs a real mongod 8.0.12 on loopback, port 27019, with persistent data in .data/db. Its first download on Windows is approximately 749 MB. Use Compass with mongodb://127.0.0.1:27019/practica while the backend runs. Stop the backend before seed or admin commands with this configuration. Automatic initial seeding runs when the catalogue is empty.

For an existing MongoDB instance or Atlas, copy backend/.env.example to **.env at the repository root**, set MONGODB_URI including the database name, and use a dedicated database. Next reads frontend/.env.local, modelled on frontend/.env.example. Never commit secrets. Use a random JWT_SECRET of 32 or more characters for stable sessions across restarts. Without one, local access JWTs expire on restart. Refresh sessions persist.

Register through the site. In development without SMTP, retrieve one-hour account links in .data/mail.txt. This is sensitive local data. Restrict filesystem access and remove old links. For administrator bootstrap, verify the account first, set ADMIN_EMAIL to its lower-case email, stop the server and run npm run admin. No default accounts exist.

## Project folders

- frontend/src/app contains the Next.js pages and shared CSS.
- frontend/src/Studio.tsx contains the main website navigation and practice setup.
- frontend/src/Tools.tsx and Room.tsx contain study tools and session screens.
- backend/src/app.ts contains the API routes. auth.ts manages accounts, db.ts manages MongoDB, and catalog.ts supplies practice content.
- tests and backend/tests contain the automated checks. Sample documents are in tests/fixtures.
- .data/db stores your local records. Keep it if you want to retain your accounts and history.

## Verification

```powershell
npm run check
npm test
npm run build
npm run qa
npm run qa:files
npm start
```

Run QA with ports 3201 and 5201 free. It uses a disposable database and Edge locally. Generated screenshots and logs from tests can be removed from test-results after checking. The API tests use Node's test runner and Supertest. UI tests use Jest and React Testing Library. Run node scripts.cjs while the app is up for anonymous Postman collection smoke checks. Import postman/Practica.postman_collection.json into Postman, set the collection variables for a disposable account, and use its cookie jar. Set id to a record ID and taskId to a catalogue task. The collection is a starting set of requests, not a full automated regression suite.

## API and data

| Routes under /api | Purpose |
| --- | --- |
| GET catalog | Published fields, cards and tasks |
| POST register, login, refresh, logout, logout-all | Cookie sessions |
| GET me and POST profile, password, forgot, reset, verify, resend | Account management |
| GET and POST records, GET and DELETE records/:id | Owned workspace items, filter by kind and zero-based page |
| POST interviews, mock, tasks, action/:id | Create attempts and send draft, pause, resume, answer, submit or end actions |
| POST upload, GET file/:id | Private document extraction and download |
| POST run | Judge0 execution |
| GET and POST admin/:kind | Administrator reads and changes, including POST admin/imports for reviewed search |

Use the exact APP_ORIGIN for the Origin header on changes. Socket.IO uses authenticated cookies and sends clock and update events. REST remains authoritative.

MongoDB collections are users, refreshsessions, catalogs, records and auditlogs. Embedded subjects, roles and skills live in field entries. Questions, tasks, mock items, flashcards and approved sources share catalogs. Records combine owner-specific documents, interviews, answers, submissions, study tools and configurations. Reports, notifications and activity are computed from records. Session expiry and audit cleanup use TTL indexes. Seed content is original Practica material, including scenario variants and five mock items. No external question bank is bundled. Imported items need manual licence and factual review before approval.

## Services and deployment

- GEMINI_KEY and GEMINI_MODEL enable structured interview generation and feedback. Selected extracts, submitted work and answer history are sent to Gemini. Without it, guided prompts and a reasoning-word check are labelled separately. English and Urdu speech recognition depend on the browser and may use the browser vendor's service. The backend does not receive microphone audio.
- JUDGE_URL points to a Judge0 API root supporting synchronous submissions. Set JUDGE_KEY for X-Auth-Token where required. Languages use Judge0 IDs 63, 71, 54 and 62. Configure sandbox limits on the service. Without it, code can be saved, with no execution or test credit.
- SMTP_URL and MAIL_FROM configure transactional mail. Production requires these for account emails.
- Set S3_BUCKET, AWS_REGION and AWS credentials or a workload role. Optionally set S3_ENDPOINT. Block all public bucket access. Production uploads require this storage. Local uploads without S3 are private records in MongoDB. Extraction runs in the API process. Tesseract needs English language assets. File size is capped at 5 MB and extracted text at 40000 characters.
- SEARCH_URL expects a Brave-compatible search endpoint with SEARCH_KEY. Add a published source with a title query, HTTPS source URL, field and verified licence. Searches run daily while the API is active or through the imports action. Only matching hostnames produce pending questions.

## Scope and limitations

The catalogue includes 35 fields and 105 roles. Content beyond the initial scenarios uses reusable question patterns. Daily challenges rotate through weekly prompts. The CV comparison uses lexical overlap. Reports use print-to-PDF and show observable signals rather than grading inferred competence. The dashboard loads the latest 100 records. The administrator edits roles and subjects inside field entries. Planner reminders are in-app. There is no external notification delivery. No live third-party integration or production deployment is certified. Before exposing this service publicly, isolate untrusted document parsing, add malware scanning, run a deployment security review and validate service permissions and retention.
