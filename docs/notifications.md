# Notifications and study messages

Activity for Shery is sent to Telegram only. Tarek study activity and owner login
remain silent; an explicit test message is the exception. The email section
remains available for messages
to Shery, selectable templates and automatic exam reports. Redis and `/api/sessions`
are removed; existing browser study data is left intact.

## Server setup

Set these variables on Vercel, for each deployment environment used:

- `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`
- `STUDY_ADMIN_PIN`: the private administrator login code
- `STUDY_SESSION_SECRET`: optional stable cookie signing secret. Without it, an
  available server bot token or Resend API key signs sessions. A short admin PIN
  is never used as a signing secret.
- `STUDY_TAREK_CODE`, `STUDY_SHERY_CODE`: optional private gate codes. Replace the
  old nickname defaults for an actually private deployment.
- `RESEND_API_KEY`, `RESEND_FROM_EMAIL`: email API key and a sender address on a
  domain verified in Resend.
- `STUDY_EMAIL_TO`: Shery's destination address; defaults to the original address.
- `STUDY_EMAIL_CC`: optional copy recipient.

Do not prefix secrets with `VITE_`. `.env.local` is ignored by Git and is used by
`npm run dev` for local API routes. It is **not** uploaded as Vercel configuration.
`.env.example` contains variable names only. Rotate the old Telegram token in
BotFather: it previously existed in client code and Git history. Update the server
variable afterwards. No token is returned by either API or embedded in client JS.

Email sending now fails explicitly when configuration is missing or the provider
rejects delivery. A provider accepting a message does not guarantee inbox placement.

The nickname study gate does not depend on Telegram delivery succeeding. The
current server retains a legacy provider fallback, overridden by deployment
environment variables. Session signatures use a high-entropy server secret or
provider credential, never a public shared string. When the API is unavailable, built-in nicknames can open the local bundled study UI;
this is a convenience gate, not a private-content authentication boundary. It never
grants administrator or server API access. Explicit invalid-code responses are
still rejected. Administration always requires server verification and its PIN.

## Captured activity

Login/device/server IP and approximate Vercel location headers; session start,
pause/resume and end; visible and elapsed duration; doctor/file views and links;
button/link clicks, selections, debounced scrolling, audio playback; submitted chat
questions with mode/context and full text replies; exam answers and results; essay
text and evaluation; notes, study additions, points and rewards; email send events.

Passwords and API keys are excluded. Draft text is not recorded while typing.
Uploaded files/images/audio are represented by names, sizes or links when available;
the activity channel is **not a backup of their binary contents**. All event details
are included in plain-text messages, including full chat replies,
file/button names and session durations. Chemical symbols and user text are not
interpreted as Telegram HTML. Large text reports are sent as JSON documents or
numbered fragments without text truncation.

## Delivery guarantees and limits

Events start dispatching automatically after about 200 ms (critical events immediately),
with closely spaced actions grouped and a short pacing interval. A 12-second timer
checks for pending retries. Events are stored in a browser outbox until the
server confirms Telegram acceptance with a message ID. Failed requests retain events
for retry. Server-side duplicate requests await the original provider response;
failed receipts are removed rather than silently acknowledged on the next retry.

The gate generates one login event ID. Authorization attempts immediate delivery
and returns an explicit delivery result. If it fails or the request times out,
the browser retains that same login ID in its outbox and retries. A confirmed
server login is not queued again. Each page load also records `session_start`,
including returning visitors who already unlocked the nickname gate. Background
and restored pages record pause/resume events.

Admin elevation preserves the study visitor's role. Shery's pending events are
retained while Tarek uses the browser, and wait until Shery is signed in again.
Anonymous or expired-cookie requests are rejected, not assumed to be Shery;
the browser keeps the events and requests renewed authorization. Offline study
entry is explicitly marked unauthenticated and probes for API recovery.
The activity panel distinguishes queued, failed and confirmed batches; it shows
records for the current browser. Cross-device history is available in Telegram.

`pagehide` uses a small keepalive request, but browsers cannot guarantee execution
when a phone force-closes a tab or loses power. Unconfirmed events are retried when
the browser reopens. Offline delivery requires that same browser's storage to
remain available. Cookie expiry brings the login gate back.

Duplicate event IDs are suppressed within the current server instance for 30
minutes. Without a persistent external store, duplicate suppression cannot be
guaranteed across cold starts or multiple server instances. This is intentionally
an at-least-once outbox, not an exactly-once audit database. Rate limits also apply
per instance; a public/high-traffic deployment needs a shared edge rate limit.

## Verification

`node scripts/verify-notifications.mjs` mocks **all** outgoing Telegram/email
requests. It checks authentication, origin checks, credential isolation, duplicate
retries, long reports, error handling, redaction and the persistent browser queue.
The login browser regression mocks provider requests and checks failed-provider
recovery, offline entry, blocked browser storage and returning visits. The browser
notification regression also intercepts local notification APIs.
Do not run the older general browser scripts against a configured live server
without intercepting `/api/telegram` and `/api/send-email` first.
