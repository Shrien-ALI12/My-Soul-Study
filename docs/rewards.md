# Gifts and reward claims

The store is enabled for signed-in visitors and contains twelve rewards, priced
from 50 to 2,000 points. Existing claimed flags are retained when the catalog grows.
The existing eight-hour point cycle is unchanged. The wheel now grants one
server-selected gift per eight hours, records it and uses the same email flow.

Points are submitted with a source and study context. A durable browser outbox
retries offline earnings with the same UUID; the server deduplicates them.
The activity itself is reported by the browser, not independently verified by
the server. Server rules validate the source and allowed point amounts.

Claims use server catalog prices and lock both shared documents in one database
transaction. That transaction deducts points, consumes earning records in order,
records the receipt and appends its audit event. A reward can be claimed once.
Imported balance is explicitly described as older points when its activity is
unavailable. Old clients cannot clear confirmed claims by saving a stale list.

The admin dashboard's **الهدايا والمكافآت المستلمة** button shows the gift, time,
point cost, remaining balance and the contributing activities with study context.
The store also shows the latest 100 receipts. Older receipts remain in the database.

Immediately after committing a claim, the server sends confirmation to
`STUDY_EMAIL_TO` (default Shery's existing address), with a copy to
`STUDY_EMAIL_CC` (fallback `STUDY_TEST_EMAIL`, then Tarek's existing address).
Configure the existing `GMAIL_USER` and `GMAIL_APP_PASSWORD`, or
`RESEND_API_KEY` and `RESEND_FROM_EMAIL`, on the deployment. These stay server-only.
Reward confirmations do not depend on the exam report email toggle.

An email failure does not undo a confirmed claim or deduct more points. It shows
as incomplete with an explicit retry button. A successful provider acknowledgment
is stored separately. Sent receipts cannot be resent through the retry action.
Resend retries use the claim UUID as an idempotency key. Gmail uses a stable
Message-ID; a crash after provider acceptance but before database acknowledgment
can still cause a duplicate on retry. Database persistence and external SMTP
delivery cannot share one atomic transaction.

Before publishing, apply the versioned schema migration `005_rewards.sql`:

```
npm run db:migrate
```

Verification uses only the existing isolated test branch:

```
node scripts/migrate-database.mjs --test
npm run test:rewards
npm run test:auth
npm run build
npm run dev -- --mode test --port 4181 --host 127.0.0.1
node scripts/verify-rewards-browser.cjs
```

The server suite disables real email providers and uses a fake transport to
verify successful retries. Browser tests use API fixtures. Neither sends real email.
