# SberAI v2

Node.js 20+ / Express backend plus a small password-protected admin dashboard.

## Local start
1. `npm install`
2. Copy `.env.example` to `.env`.
3. Set `AITUNNEL_API_KEY`, verify `AITUNNEL_BASE_URL` and exact `AITUNNEL_MODEL` in your AITunnel account.
4. Set a unique `ADMIN_PASSWORD`.
5. `npm run dev`
6. Open `http://localhost:3000` and `/health`.

## Render
Create a Web Service connected to this GitHub repository:
- Build: `npm install`
- Start: `npm start`

Add environment variables in Render: `AITUNNEL_API_KEY`, `AITUNNEL_BASE_URL`, `AITUNNEL_MODEL`, `ADMIN_PASSWORD`, optionally `SYSTEM_PROMPT`.
Check `https://YOUR-SERVICE.onrender.com/health`. Admin panel: service root `/`.

## What is new in v2
- Password-protected admin dashboard.
- Change model ID and system prompt without redeploying.
- Test AITunnel connection from the dashboard.
- Persistent JSON conversation store and event log in `.data/store.json`.
- Health endpoint and deployment-ready `0.0.0.0` binding.

## Important
The webhook envelope and incoming payload field names must be verified against the exact SmartApp API version and test request shown in Sber Studio. This implementation keeps the protocol adapter isolated in `src/smartapp.js`; do not submit to moderation until an actual Sber Studio test succeeds.

Render's ephemeral filesystem may be reset on deploy/restart. For durable production history, attach a persistent disk or move storage to a managed database. Free instances may sleep when idle.
