# PrepMate backend overhaul — development candidate

Back up your current backend. Copy the supplied backend files over the existing backend, retaining your local .env. No secrets, uploads, or Git history are included. Set DNS_SERVERS=8.8.8.8,8.8.4.4 in .env for the confirmed local DNS workaround. Use a new development database name in MONGO_URI; do not delete an existing database automatically. JWT_SECRET must be at least 32 characters; rotate previously shared credentials. Run npm ci and npm run dev. GET /health should return database:true.

Existing route paths and successful response shapes are retained where practical. Password changes revoke existing JWTs; sign in again. Feedback now requires authentication and does not send automatic replies to arbitrary addresses. Chrome extensions must be explicitly allowlisted via EXTENSION_ORIGINS. Set FRONTEND_ORIGINS for deployed frontends.

New authenticated endpoints: GET /api/saved/sheet or /api/saved/contest; PUT /api/saved/:kind/:resourceId with {"favorite":true} or {"opened":true}. Frontend integration is still required. IDs must be stable. No live contest feed, reminders, calendar events or leaderboard is implemented here.

Test signup, OTP, login, password reset, profile edits, password change/relogin, two-user ownership isolation, notes, tasks, chat, uploads, feedback and saved resources. Syntax checked only; no live MongoDB, SMTP or Gemini integration tests performed. Remaining work includes atomic OTP consumption and quotas, note HTML sanitization, upload signature validation/private storage, pagination, distributed rate limits, comprehensive CSRF/session policy and transactional account deletion. Existing local upload storage remains public; do not deploy with sensitive files. This is not production-ready.
