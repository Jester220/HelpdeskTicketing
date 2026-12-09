# Helpdesk Ticketing System (SE331 Lab Final)

Helpdesk Ticketing System built with **React + Vite + Tailwind CSS**, **Node.js + Express.js**, and **MySQL (`mysql2`)** for **XAMPP / phpMyAdmin**.

---

## Project Structure

```text
.
├── backend/
│   ├── .env                  # Local environment variables (gitignored)
│   ├── .env.example          # Environment variable template
│   ├── package.json
│   └── src/
│       ├── app.js            # Express app, CORS, JSON parser, API mount
│       ├── server.js         # Entry point & initial MySQL check
│       ├── config/
│       │   ├── db.js         # mysql2/promise connection pool
│       │   └── env.js        # Environment & JWT config loader
│       ├── controllers/
│       │   ├── authController.js    # F1 & F2: signup, login, me, forgot/reset password
│       │   └── healthController.js
│       ├── database/
│       │   └── index.js      # Parameterized query() & testConnection()
│       ├── middleware/
│       │   ├── authMiddleware.js    # Central JWT auth + token_version check
│       │   └── errorHandler.js      # 404 and error handling middleware
│       └── routes/
│           ├── authRoutes.js
│           ├── healthRoutes.js
│           └── index.js
├── database/
│   ├── schema.sql            # Full schema (users, tickets, ticket_logs, password_reset_tokens)
│   ├── seed.sql              # Bcrypt-hashed users, sample tickets & logs
│   └── migrations/
│       └── 001_add_token_version.sql  # Adds token_version to existing users table
├── frontend/
│   ├── .env                  # Frontend Vite API base URL (gitignored)
│   ├── .env.example          # Frontend env template
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js        # Vite + Tailwind v4 + /api proxy
│   └── src/
│       ├── App.jsx           # React Router + Protected/Public routes
│       ├── main.jsx
│       ├── index.css
│       ├── context/
│       │   └── AuthContext.jsx
│       ├── components/
│       │   ├── ArchitectureGrid.jsx
│       │   ├── AuthLayout.jsx
│       │   ├── HealthStatusCard.jsx
│       │   ├── JwtSessionPanel.jsx
│       │   └── LayoutShell.jsx
│       ├── pages/
│       │   ├── ForgotPasswordPage.jsx
│       │   ├── HomePage.jsx
│       │   ├── LoginPage.jsx
│       │   ├── ResetPasswordPage.jsx
│       │   └── SignupPage.jsx
│       └── services/
│           └── api.js
├── .gitignore
└── README.md
```

---

## Database Setup (XAMPP / phpMyAdmin)

1. Open **XAMPP Control Panel** and start **Apache** and **MySQL**.
2. Open **phpMyAdmin** at `http://localhost/phpmyadmin`.
3. For a **fresh setup**, import [`database/schema.sql`](database/schema.sql) and then [`database/seed.sql`](database/seed.sql).
4. If you **already imported** the earlier foundation `schema.sql`, run [`database/migrations/001_add_token_version.sql`](database/migrations/001_add_token_version.sql) in `helpdesk_db` to add `users.token_version`.

---

## Environment Configuration

### Backend (`backend/.env`)

```env
PORT=5000
NODE_ENV=development
CORS_ORIGIN=http://localhost:5173
FRONTEND_URL=http://localhost:5173

DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=helpdesk_db

JWT_SECRET=se331_helpdesk_dev_jwt_secret_2026_change_in_prod
JWT_EXPIRES_IN=7d
```

### Frontend (`frontend/.env`)

```env
VITE_API_BASE_URL=/api
```

---

## Running the Application

### 1. Start the Backend

```powershell
cd backend
npm install
npm run dev
```

- Server runs at `http://localhost:5000`
- Public endpoints:
  - `GET /api/health`
  - `POST /api/auth/register` (always assigns role `user`, rejects admin/agent signup)
  - `POST /api/auth/login`
  - `POST /api/auth/forgot-password` (prints 15-minute single-use reset link to backend console)
  - `GET /api/auth/reset-password/validate?token=...`
  - `POST /api/auth/reset-password` (updates bcrypt password, marks token used, increments `token_version`)
- Protected endpoints (`Authorization: Bearer <token>`):
  - `GET /api/auth/me`

### 2. Start the Frontend

```powershell
cd frontend
npm install
npm run dev
```

- Frontend runs at `http://localhost:5173`
- Pages:
  - `/login` — Sign in
  - `/signup` — Public user registration
  - `/forgot-password` — Request 15-minute reset link
  - `/reset-password?token=...` — Validate token and reset password
  - `/` — Protected workspace overview (requires valid JWT)

---

## Seeded Test Accounts

All seeded accounts use the password **`Password123!`**:

| ID | Name | Email | Role | Password |
|----|------|-------|------|----------|
| `1` | Nadia Rahman | `admin@helpdesk.edu` | `admin` | `Password123!` |
| `2` | Tariq Hasan | `tariq@helpdesk.edu` | `user` | `Password123!` |
| `3` | Maya Chowdhury | `maya@helpdesk.edu` | `user` | `Password123!` |
| `4` | Arif Karim | `arif.agent@helpdesk.edu` | `agent` | `Password123!` |
| `5` | Sadia Islam | `sadia.agent@helpdesk.edu` | `agent` | `Password123!` |

---

## JWT Authentication Middleware for Teammates (F3–F6)

[`backend/src/middleware/authMiddleware.js`](backend/src/middleware/authMiddleware.js) exports `authenticate`:

- Reads `Authorization: Bearer <token>`.
- Verifies JWT signature, expiration, and `token_version` against MySQL.
- Attaches `req.user = { id, name, email, role, created_at }`.
- Returns `401` if the token is missing, expired, malformed, or invalidated after a password reset.
