# Helpdesk Ticketing System (SE331 Lab Final)

Shared project foundation for the 3-member **Helpdesk Ticketing System** built with **React + Vite + Tailwind CSS**, **Node.js + Express.js**, and **MySQL (`mysql2`)** for **XAMPP / phpMyAdmin**.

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
│       │   └── env.js        # Environment variable loader
│       ├── controllers/
│       │   ├── authController.js
│       │   └── healthController.js
│       ├── database/
│       │   └── index.js      # Parameterized query() & testConnection()
│       ├── middleware/
│       │   ├── authMiddleware.js  # Isolated temporary x-user-id auth
│       │   └── errorHandler.js    # 404 and error handling middleware
│       └── routes/
│           ├── authRoutes.js
│           ├── healthRoutes.js
│           └── index.js
├── database/
│   ├── schema.sql            # Database & table definitions (4 tables)
│   └── seed.sql              # Bcrypt-hashed users, sample tickets & logs
├── frontend/
│   ├── .env                  # Frontend Vite API base URL (gitignored)
│   ├── .env.example          # Frontend env template
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js        # Vite + Tailwind v4 + /api proxy
│   └── src/
│       ├── App.jsx
│       ├── main.jsx
│       ├── index.css
│       ├── components/
│       │   ├── ArchitectureGrid.jsx
│       │   ├── HealthStatusCard.jsx
│       │   ├── LayoutShell.jsx
│       │   └── TempAuthPanel.jsx
│       ├── pages/
│       │   └── HomePage.jsx
│       └── services/
│           └── api.js
├── .gitignore
└── README.md
```

---

## Database Setup (XAMPP / phpMyAdmin)

1. Open **XAMPP Control Panel** and start **Apache** and **MySQL**.
2. Open **phpMyAdmin** at `http://localhost/phpmyadmin`.
3. Click **Import** (or **SQL**), select [`database/schema.sql`](database/schema.sql), and run it. This creates the `helpdesk_db` database and the 4 tables:
   - `users` (`id`, `name`, `email`, `password`, `role`, `created_at`)
   - `tickets` (`id`, `code`, `title`, `description`, `category`, `priority`, `status`, `created_by`, `assigned_to`, `created_at`, `resolution_note`)
   - `ticket_logs` (`id`, `ticket`, `changed_by`, `old_status`, `new_status`, `changed_at`)
   - `password_reset_tokens` (`id`, `user_id`, `token_hash`, `expires_at`, `used_at`, `created_at`)
4. Import [`database/seed.sql`](database/seed.sql) into `helpdesk_db` to insert the test accounts, sample tickets, and sample status logs.

### Optional CLI Import

If `mysql` is in your PATH (for example `C:\xampp\mysql\bin\mysql.exe`):

```powershell
mysql -u root < database/schema.sql
mysql -u root helpdesk_db < database/seed.sql
```

---

## Environment Configuration

### Backend (`backend/.env`)

Copy `backend/.env.example` to `backend/.env` if it does not already exist, and adjust credentials if your XAMPP MySQL uses a password or custom port:

```env
PORT=5000
NODE_ENV=development
CORS_ORIGIN=http://localhost:5173

DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=helpdesk_db
```

### Frontend (`frontend/.env`)

Copy `frontend/.env.example` to `frontend/.env` (already configured to use the Vite `/api` proxy by default):

```env
VITE_API_BASE_URL=/api
```

---

## Installation & Running

### 1. Start the Backend

```powershell
cd backend
npm install
npm run dev
```

- Server runs at `http://localhost:5000`
- Health check endpoint: `GET http://localhost:5000/api/health`
- Temporary auth test endpoint: `GET http://localhost:5000/api/auth/me` (requires `x-user-id` header)

### 2. Start the Frontend

Open a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

- Frontend runs at `http://localhost:5173`

### 3. Production Build Check (Frontend)

```powershell
cd frontend
npm run build
```

---

## Seeded Test Accounts

All seeded accounts use the same plaintext password: **`Password123!`** (stored as bcrypt hashes in `database/seed.sql`).

| ID | Name | Email | Role | Password |
|----|------|-------|------|----------|
| `1` | Nadia Rahman | `admin@helpdesk.edu` | `admin` | `Password123!` |
| `2` | Tariq Hasan | `tariq@helpdesk.edu` | `user` | `Password123!` |
| `3` | Maya Chowdhury | `maya@helpdesk.edu` | `user` | `Password123!` |
| `4` | Arif Karim | `arif.agent@helpdesk.edu` | `agent` | `Password123!` |
| `5` | Sadia Islam | `sadia.agent@helpdesk.edu` | `agent` | `Password123!` |

---

## Temporary Authentication Middleware

[`backend/src/middleware/authMiddleware.js`](backend/src/middleware/authMiddleware.js) provides `authenticate`:

- Reads the `x-user-id` request header.
- Queries MySQL (`users`) using a parameterized SQL statement.
- Attaches `{ id, name, email, role, created_at }` to `req.user`.
- Returns HTTP `401` if the header is missing, malformed, or does not match an existing user.

This file is isolated so **Member 1** can replace it with real JWT authentication in **F1 / F2** without changing other teammates' route contracts.

---

## Team Feature Split (Not Yet Implemented)

- **Member 1**: Shared Foundation + **F1 / F2** (Authentication & Password Reset)
- **Member 2**: **F3 / F4** (Ticket Creation, Listing, Filtering & Details)
- **Member 3**: **F5 / F6** (Ticket Assignment, Status Workflow & Audit Logs)
