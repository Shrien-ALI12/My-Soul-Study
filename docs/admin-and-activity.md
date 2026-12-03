# Admin workspace and activity coverage

The dashboard opens on an overview, with Shery's current points, course/file and
recording counts, five recent saved activities, email readiness and shortcuts.
Desktop navigation is grouped into monitoring, study content and settings.
Mobile uses a labeled section selector; all original authoring tools remain.
The reset action stays behind a separate details control and confirmation.
Colors come from the existing light/dark palette.

The activity view initially filters to Shery; the user filter can show Tarek or
both. The latest-activity panel reads committed server records, never invents
activity or counts browser-pending events as saved.

Coverage includes authenticated entry, returning cookie sessions, visible session
time, pause/resume/end, buttons and links, controls with button roles, selections,
checkboxes/radios, selected file metadata, opening/closing details, scroll
milestones, media playback, opened study files/sections, flipped/mastered cards,
review answers/results, formal and essay exams, notes, chat questions/responses,
point earnings, gifts, reward claims and confirmed email sends. Server writes and
their audit record commit together; client interactions use the durable retry
outbox. Origin checks, cookie-derived actor roles, deduplication, redaction,
lightweight lists and full-detail expansion remain in place.

Raw keystrokes, passwords/provider keys, local image/audio bytes and activity
inside third-party PDF/website frames are not collected. A browser that is closed
abruptly may save its remaining outbox only on its next visit; unavailable storage
or a never-returning device cannot guarantee delivery. The application does not
claim an exact exit timestamp when the browser provides no lifecycle event.

Validation:

```
npm run test:auth
npm run test:audit
npm run test:rewards
npm run build
npm run dev -- --mode test --port 4181 --host 127.0.0.1
node scripts/verify-rewards-browser.cjs
npm run dev -- --mode test --port 4176 --host 127.0.0.1
node scripts/verify-shared-browser.cjs
```

Server suites use the existing isolated test database. The rewards browser suite
uses fake API data, checks returning-session tracking and real DOM interaction
capture, password exclusion, all dashboard sections, mobile overflow and desktop
navigation. Its screenshots include both theme modes. The shared browser suite
uses separate owner/student browser contexts and the test database.
