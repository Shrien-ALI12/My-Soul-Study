# Direct messages between Shery and Tarek

The fixed **ابعتِي لطارق** button opens a real conversation, separate from the AI
study assistant. It remains above course pages and other site dialogs, including
the PDF viewer. For Tarek it is labeled **رسائل شيرين**; the admin header also
opens the same conversation. The existing telephone/WhatsApp links remain in
the conversation footer and top navigation.

Every message is stored in Postgres with its signed-cookie sender, immutable
UUID/body, server sequence/time, read time and notification state. Saving it and
writing the audit event share a transaction. Text is limited to 4,000 characters.
Retrying the same UUID/body returns the original message; a different body or
sender cannot reuse it. Both signed roles can read the shared conversation;
anonymous and other-origin requests are rejected.

After committing any new message, the server immediately sends its text to the
other participant's email using the existing Gmail/Resend configuration. Tarek's recipient
precedence is `STUDY_MESSAGE_EMAIL_TO`, `STUDY_EMAIL_CC`, `STUDY_TEST_EMAIL`, then
the existing default owner address. Shery's recipient is `STUDY_EMAIL_TO`, with
the existing default student address as fallback. A failed email does not remove the message;
both participants can retry its notification. A confirmed notification is not
sent again. Resend uses a durable-message idempotency key. Gmail has a stable
Message-ID, with the same unavoidable acceptance/database-acknowledgment crash
window documented for reward emails.

The email links to `/?messages=open`, which opens the conversation after login.
Replies are sent from the website. Replying to the notification email does not
add that reply to the website conversation. Tarek's replies appear in Shery's
conversation, with unread badges and server-backed read receipts; her Gmail gets
a notification for each new reply. Historical replies marked `not_needed` retain
that status, so enabling notifications does not email the old conversation.

The open conversation polls for new messages and receipt changes every four
seconds while the page is visible. Closed widgets request a lightweight unread
summary every fifteen seconds. Hidden pages do not poll. Opening a conversation
marks the received messages through the loaded server sequence as read. Older
messages have cursor pagination and are loaded explicitly. Message/email/read
events appear under **الرسائل المباشرة** in the activity log; clearing the audit
history does not delete the conversation.

The role-specific draft and its stable request UUID are kept on the device. A
network failure retains them across closing/reloading the page. The user presses
Send again to retry; a draft is never sent automatically. Sensitive session
cookies and provider credentials stay outside the message records.

Before deployment, apply `006_direct_messages.sql` with `npm run db:migrate`.
Verification uses only the existing isolated test database:

```
node scripts/migrate-database.mjs --test
npm run test:messages
npm run test:auth
npm run build
npm run dev -- --mode test --port 4182 --host 127.0.0.1
node scripts/verify-messages-browser.cjs
```

The server suite disables real mail credentials and stubs its transport. The
browser suite checks that email is unconfigured before sending test messages,
uses two isolated browser sessions and removes only its own message fixtures.
