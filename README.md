# Help Desk Ticketing App

One Node process serves the React app and the API. Tickets live in SQLite. Sign-in is an email and password session, with optional Microsoft sign-in.

Requires Node.js 22 or newer.

## Features

- **First-run setup.** An empty database shows a screen that creates the administrator. That account is active immediately.
- **Groups.** An admin assigns every later account to one group and marks it active.
  - **Admin** manages users, sets accounts active, resets passwords, and is the only group that can open Users, Paychex, and Settings.
  - **Technician** can view and update every ticket.
  - **Reporter** can create tickets and see only the tickets they created.
- **Waiting accounts.** A new account can sign in, then stays on a waiting screen until an admin assigns a group and activates it. The last active admin cannot be removed.
- **Tickets.** Priority (low, normal, high, urgent), status (open, in progress, closed), assignee, comments, and reopen. Dashboard counts come from the whole database. Search covers ticket text and comments, and reporters only see their own results.
- **Sessions.** Passwords are stored with scrypt. The browser keeps a bearer token. A client-supplied user id is not accepted.
- **Microsoft sign-in.** When Azure AD is configured, the server checks the ID token against Microsoft's signing keys. Imported directory users stay inactive until an admin assigns a group.
- **Paychex.** Admins can look up companies and workers after saving API credentials in Settings.
- **EmailJS.** Created, closed, and commented tickets can send a template email. Template fields: `event`, `ticket_id`, `ticket_title`, `ticket_description`, `ticket_status`, `ticket_priority`, `ticket_assignee`, `comment_content`, `comment_user`.

## Quick start

```bash
npm install
cd client && npm install && cd ..
npm run dev
```

- App with hot reload: http://localhost:5173
- API: http://localhost:3001

### Production

```bash
npm run build
npm run start:prod
```

The built app and the API are both at http://localhost:3001.

### Tests

```bash
npm test
```

## Environment

Copy the examples and fill in the values you use:

- `server/.env.example`
- `client/.env.example`

Microsoft sign-in needs the same application (client) ID on the server (`AZURE_CLIENT_ID`) and in the client build (`VITE_AZURE_CLIENT_ID`). Paychex and EmailJS are saved from Settings inside the app.

## Database

SQLite file: `server/data/helpdesk.db`. Startup adds missing columns and the sessions table. Accounts that were previously in the old Admins group are treated as admins. Passwords saved by the original app have to be reset before those users can sign in.

## Stack

React 19, Vite 8, Tailwind CSS 4, React Router 7, Express 5, and `better-sqlite3`.

## License

MIT
