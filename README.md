# Help Desk Ticketing App

Single-deployment help desk app with Azure AD, Paychex, and EmailJS. The Express server serves the React frontend and API from one process.

## Features

- **Azure AD**: Sign-in and import users (backend/frontend) from Microsoft Graph
- **Paychex**: Native integration (company/workers) — configure API key in Settings
- **Groups**: Multiple groups per user; one group can approve/deny registrations and reset passwords
- **Approval workflow**: Users can register but cannot create tickets until approved
- **Tickets & comments**: Create, search history, close; EmailJS notifications (created, closed, comment)

## Quick Start

```bash
cd helpdesk-app
npm install
cd client && npm install && cd ..
```

### Development (client hot-reload + server)

```bash
npm run dev
```

- Frontend: http://localhost:5173 (Vite)
- API: http://localhost:3001

### Production (single server, serves built frontend)

```bash
npm run build
npm run start:prod
```

- App: http://localhost:3001

## Environment

Create `server/.env` (and optionally `client/.env` for Azure AD client id):

**Server (`server/.env`):**
- `PORT=3001`
- `NODE_ENV=development`

**Azure AD (client):**  
Use `.env` in `client/` with:
- `VITE_AZURE_CLIENT_ID` — Azure app (client) ID
- `VITE_AZURE_TENANT_ID` — Tenant ID (or `common`)
- `VITE_AZURE_REDIRECT_URI` — e.g. `http://localhost:5173` (dev) or your production URL

**Paychex:**  
Configure in the app under Settings → Paychex (API key/secret). Stored in DB.

**EmailJS:**  
Configure in the app under **Settings → Email**: Service ID, Template ID, Public Key. Used for ticket created/closed/comment emails. In your EmailJS template you can use variables: `{{event}}`, `{{ticket_id}}`, `{{ticket_title}}`, `{{ticket_description}}`, `{{ticket_status}}`, `{{comment_content}}`, `{{comment_user}}`.

## Default admin

The **first user** who registers (when the database is empty) is automatically approved and added to the **Admins** group so they can approve others, reset passwords, and configure Paychex/EmailJS.

## Database

SQLite file: `server/data/helpdesk.db`. No separate DB server.

## License

MIT
