# RoomMate Connect – Auth-enabled setup

This fork adds a full-stack authentication flow on top of the existing Vite + React front-end. The client now talks to a lightweight Express API backed by MongoDB for secure login and signup. When a local Mongo instance isn't available the API automatically boots an in-memory Mongo server for development, so the flow works out of the box.

## Requirements

- Node.js 18+
- npm 9+
- MongoDB instance (local `mongod` or cloud connection string); optional thanks to the in-memory fallback

## Environment configuration

1. Duplicate `server/.env.example` to `server/.env` and set the values:

   ```env
   PORT=5000
   # Use "memory" to start the bundled in-memory Mongo server automatically.
   # Swap with your real connection string in production.
   MONGO_URI=memory
   JWT_SECRET=replace-with-a-strong-secret
   CLIENT_URL=http://localhost:5173
   ```

2. (Optional) Create project-level `.env.local` (git-ignored) for the client if your API origin differs:

   ```env
   VITE_API_URL=http://localhost:5001
   ```

   By default, the client falls back to `http://localhost:5000`.

## Installation

Install dependencies for both the client and server:

```bash
# Client
npm install

# Server
cd server
npm install
```

## Development

Open two terminals:

```bash
# Terminal 1 – start the API server (will spin up in-memory Mongo if none is running)
cd server
npm run dev

# Terminal 2 – start the Vite dev server
cd ..
npm run dev
```

- Client: <http://localhost:5173>
- API: <http://localhost:5000>

## Production build

```bash
npm run build
```

Artifacts land in `dist/`. Serve them with any static server and point them to the running API.

## Auth flow overview

- **Signup/Login:** `SignupLoginPage` calls the Express API over `fetch`, storing the JWT and user profile in local storage.
- **Session persistence:** `AuthProvider` rehydrates sessions on reload and verifies them via `GET /api/auth/me`.
- **Protected state:** The header shows the user’s name and adds a logout button when authenticated.

## API endpoints

- `POST /api/auth/signup` – create a user (name, email, password)
- `POST /api/auth/login` – authenticate and receive a JWT
- `GET /api/auth/me` – fetch the current user with `Authorization: Bearer <token>`
- `GET /api/health` – readiness check

## Testing checklist

- `npm run build` – ✔️ ensures the React app compiles
- API server start – ✔️ automatically spins up in-memory Mongo if it can't reach the configured URI

## Next steps

- Add password reset / email verification
- Gate additional pages (e.g., chat, post-room) based on authentication state
- Replace alert-based validation with inline errors for improved UX
