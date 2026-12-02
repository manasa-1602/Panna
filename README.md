# Panna — Your Space to Learn.

**Panna** is a full-stack student productivity and academic management web application designed to help college students organize assignments, track deadlines, save study resources, and schedule daily study sessions.

## Tech Stack

- **Frontend**: React, HTML, CSS (Tailwind CSS), JavaScript, React Router, Lucide React
- **Backend**: Node.js, Express.js, bcrypt, JSON Web Tokens (JWT)
- **Database**: SQLite (`better-sqlite3`)

## Project Structure

```text
.
├── backend/
│   ├── controllers/
│   │   ├── assignmentController.js
│   │   ├── authController.js
│   │   ├── dashboardController.js
│   │   ├── resourceController.js
│   │   └── sessionController.js
│   ├── database/
│   │   ├── db.js              # SQLite connection (foreign keys & WAL enabled)
│   │   └── init.js            # Database schema initialization script
│   ├── middleware/
│   │   ├── authMiddleware.js  # JWT / session cookie verification
│   │   └── errorMiddleware.js # 404 & centralized error handler
│   ├── routes/
│   │   ├── assignmentRoutes.js
│   │   ├── authRoutes.js
│   │   ├── dashboardRoutes.js
│   │   ├── resourceRoutes.js
│   │   └── sessionRoutes.js
│   ├── app.js                 # Express API setup
│   └── server.js              # Standalone backend entry point
├── src/
│   ├── assets/                # Generated imagery and static assets
│   ├── components/            # Layout, BrandLogo, Modal, ConfirmDialog, ProtectedRoute
│   ├── pages/                 # Login, Register, Dashboard, Assignments, Resources, StudyPlanner
│   ├── services/              # REST API client, AuthContext, date formatting helpers
│   ├── App.jsx                # Route definitions
│   ├── index.css              # Global Tailwind & light/dark theme tokens
│   └── main.jsx               # React entry point
├── index.html
├── package.json
├── server.ts                  # Full-stack Vite + Express server (port 3000)
└── README.md
```

## SQLite Database Schema

The database is stored locally in `backend/database/panna.db` and contains four relational tables:

1. **Users**: `id`, `name`, `email`, `password` (bcrypt-hashed), `created_at`
2. **Assignments**: `id`, `user_id`, `title`, `description`, `subject`, `due_date`, `priority`, `status`, `created_at`, `updated_at`
3. **Resources**: `id`, `user_id`, `title`, `description`, `subject`, `resource_link`, `created_at`, `updated_at`
4. **StudySessions**: `id`, `user_id`, `subject`, `topic`, `session_date`, `start_time`, `end_time`, `description`, `status`, `created_at`, `updated_at`

All user-owned records reference `Users(id)` via `FOREIGN KEY (user_id) REFERENCES Users(id) ON DELETE CASCADE`.

## Setup & Running Locally

### 1. Install Dependencies

```bash
npm install
```

### 2. Initialize the SQLite Database

Create the SQLite tables manually anytime using:

```bash
npm run db:init
```

*(Note: The Express server also runs `initDatabase()` automatically on startup, so tables are created if they do not yet exist.)*

### 3. Start the Application

Start the full-stack application (Express API + React Vite frontend on port `3000`):

```bash
npm run dev
```

Open `http://localhost:3000` in your browser.

If you prefer running the Express backend standalone on port `5000`:

```bash
npm run backend
```

### 4. Build for Production

```bash
npm run build
npm start
```

## REST API Endpoints

| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Register a new student account | No |
| `POST` | `/api/auth/login` | Sign in with email and password | No |
| `POST` | `/api/auth/logout` | Clear active session cookie | No |
| `GET` | `/api/auth/me` | Fetch current logged-in student | Yes |
| `GET` | `/api/dashboard/stats` | Fetch dynamic counts, deadlines, schedule, and activities | Yes |
| `GET` | `/api/assignments` | List assignments (`status`, `priority`, `search` filters) | Yes |
| `POST` | `/api/assignments` | Create a new assignment | Yes |
| `PUT` | `/api/assignments/:id` | Update an existing assignment | Yes |
| `DELETE` | `/api/assignments/:id` | Delete an assignment | Yes |
| `GET` | `/api/resources` | List study resources (`subject`, `search` filters) | Yes |
| `POST` | `/api/resources` | Add an external study resource | Yes |
| `PUT` | `/api/resources/:id` | Update a resource | Yes |
| `DELETE` | `/api/resources/:id` | Delete a resource | Yes |
| `GET` | `/api/sessions` | List study sessions (`filter`, `search` filters) | Yes |
| `POST` | `/api/sessions` | Schedule a new study session | Yes |
| `PUT` | `/api/sessions/:id` | Update or complete a study session | Yes |
| `DELETE` | `/api/sessions/:id` | Delete a study session | Yes |

## Testing Checklist

1. Open `/register`, create a student account, and confirm you are redirected to `/dashboard`.
2. Add an assignment on `/assignments`, test status/priority filters and search, mark it completed, edit it, and delete it.
3. Add a study resource link on `/resources`, filter by subject, open the external link, and edit/delete it.
4. Schedule a study session for today on `/planner`, verify it appears under **Today's Study Schedule** on `/dashboard`, and mark it completed.
5. Toggle Light / Dark mode from the top navigation bar and sign out / sign back in to confirm data persists in SQLite.
