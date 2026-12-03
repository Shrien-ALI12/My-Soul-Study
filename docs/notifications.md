# Shared study data, files, and audit history

The site uses one shared study workspace for Tarek and Shery. Postgres is the
source of truth for authored course material, notes, points and the reset time,
rewards, schedule, chat history, announcements, and email settings/history.
Bundled study packs remain in the application; only authored additions are stored
for the course catalog. Theme, welcome-message state, credentials, and pending
offline changes remain device settings. Gemini keys are never imported into study
documents or audit records.

Audio, images, PDFs, Word and PowerPoint files are uploaded to the private Neon
`study-media` bucket. Database rows contain file keys/metadata, not base64 binary
data. Uploads are limited to 25 MiB per file. Browsers receive short-lived upload
URLs; the server verifies the uploaded size and type before publishing a file.
Playback and downloads require a signed site session and use expiring read URLs.

## Provisioned environment

- Neon project: `shery-study-hub` (`long-glade-07024077`), Frankfurt.
- Production branch: `production` (`br-super-dream-bhvis554`).
- Database: `shery`; private bucket: `study-media`.
- Separate verification branch: `codex/verify-shared-data`
  (`br-delicate-lab-bhyfyrf4`). It contains synthetic test data, not imported user data.

Credentials are in the ignored `.env.local`. The newly issued storage credential
is shown there once under `STUDY_STORAGE_ACCESS_KEY_ID`,
`STUDY_STORAGE_SECRET_ACCESS_KEY`, and `STUDY_STORAGE_API_TOKEN`; store that file
securely. The API token is a backup credential and is not needed by the app.
Do not commit or send that file. No paid plan was enabled.

## Deploy the website

The database and bucket are provisioned independently of the website deployment.
Add these server-only environment variables to the existing Vercel project for
the environments that will run this code, using the production values in
`.env.local`:

```
DATABASE_URL
STUDY_SESSION_SECRET
STUDY_ADMIN_PIN
STUDY_TAREK_CODE
STUDY_SHERY_CODE
STUDY_STORAGE_ENDPOINT
STUDY_STORAGE_REGION
STUDY_STORAGE_ACCESS_KEY_ID
STUDY_STORAGE_SECRET_ACCESS_KEY
STUDY_MEDIA_BUCKET
```

`DATABASE_URL` uses the pooled endpoint. `DATABASE_URL_UNPOOLED` is only required
when applying migrations, not for the deployed API. Keep the existing Gmail or
Resend configuration if email sending is used. Remove the old Telegram variables
after rollout; the new app makes no Telegram calls. Until they are removed, the
server can use an existing bot token only to verify older session signatures.
Set the two optional study codes to retain custom gate codes; without them the
current built-in nicknames continue to work. No `VITE_` prefix belongs on a secret.

Deploy this code after adding the environment variables. A static-only
`vite preview` deployment cannot provide these API routes; use Vercel Functions
or `npm run dev` for local work. The database schema has already been applied to
both configured branches. Future changes are versioned in `migrations/`:

```
npm run db:migrate
```

Migrations use a direct connection, run in one transaction, record their version,
and are safe to re-run.

## Move existing phone data

After deploying, open the updated site in the **same browser and origin** that
holds the old data. A different browser, domain, or private tab cannot access it.
The site imports notes, progress, rewards, schedule, and chat after login. Open
the admin dashboard on the owner's phone to import authored course additions,
announcements, email settings/history and voice recordings. The recordings tab
shows migration progress and retryable errors. Keep the original recordings
until they are visible and playable from Shery's device.

Original legacy localStorage entries remain as a backup. Import receipts prevent
repeating a successful import. Imports add missing records without replacing
newer server data; deletion tombstones prevent a stale phone from restoring a
deleted note or recording. Empty default data does not replace populated server
data. Legacy entries containing a lost `blob:` URL or no audio file cannot be
recovered from that URL: select the original recording from the phone again.

The browser caches current data and pending edits. Version checks reject stale
writes; record-level merging preserves unrelated concurrent edits. Changes that
cannot be saved stay pending with a retry action. Administrator success messages
wait for server confirmation. Refreshing or returning to the page reloads shared
data; the recordings list also refreshes whenever its dialog opens.

## Audit history

Open **لوحة التحكم → سجل النشاط والتغييرات**. The admin-only view lists records
from all devices, with actor, server receipt time, client event time, session,
source, device context and details. Filter by actor/type/date, search, paginate,
or download the currently displayed rows as JSON.

Server changes and their audit record commit in the same database transaction.
Change records also identify the edited fields and records. Client interactions
use a persistent outbox and leave it only after a committed
database acknowledgment. A unique `(actor_role,event_id)` key deduplicates retries
across processes and cold starts. The actor comes from the signed HttpOnly cookie;
clients cannot claim a different role or a server source. Client-reported actions
are distinguished from confirmed server mutations. Records cannot be updated or
deleted through the app; a database trigger rejects row updates and deletes.
This is an application audit trail, not a third-party tamper-proof archive.

Passwords, PINs, cookies, provider credentials, inline binary data and URL query
secrets are redacted on the server. Rate limits and payload caps limit ingestion.
Events from both Tarek and Shery can be audited, and no messages are sent to
Telegram. Existing Telegram messages remain in Telegram; the site imports only
history/outbox entries available in each browser, not Telegram's remote history.
Email remains a separate explicit feature, with accepted sends recorded in the
audit trail as well.

## Verification

Use the isolated branch in ignored `.env.test.local`, never production:

```
node scripts/migrate-database.mjs --test
npm run test:shared
npm run dev -- --mode test --port 4176 --host 127.0.0.1
node scripts/verify-shared-browser.cjs
```

The API suite checks authorization, origin checks, durable deduplication,
redaction, immutable records, pagination, migration receipts, deleted-record
protection, concurrent writes, real private uploads/downloads, and offline audit
recovery. The browser suite uses isolated Chrome contexts, simulates a failed
publication, imports a phone recording, checks second-device playback and notes,
and inspects the audit screen at a 390px mobile viewport. All fixtures stay on
the verification branch. Tests never send Telegram or email messages.
