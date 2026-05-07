# 🤖 Bilal Job Searching Robot

> A premium, production-level Job Aggregator Web Application.
> Auto-scrapes jobs every 24 hours from Rozee.pk & Indeed Pakistan.

---

## 📍 Project Location

```
C:\Users\Ab\.gemini\antigravity\scratch\Bilal Job Searching Robot\
```

---

## 🧱 Tech Stack

| Layer      | Technology                          |
|------------|-------------------------------------|
| Frontend   | React 18 + Vite + Tailwind CSS v4   |
| Animations | Framer Motion                        |
| State      | Zustand (persisted)                  |
| Backend    | Node.js + Express.js                 |
| Database   | MySQL 8+                             |
| Scraper    | Python (BeautifulSoup + Selenium)    |
| Scheduler  | APScheduler (cron every 24h)         |
| Auth       | JWT (access token + refresh rotation)|
| Charts     | Recharts                             |

---

## ⚡ Quick Start (Step by Step)

### 1️⃣ Set up MySQL Database

Open MySQL Workbench or the MySQL shell and run:

```sql
source C:/Users/Ab/.gemini/antigravity/scratch/Bilal Job Searching Robot/schema.sql
```

Or paste the contents of `schema.sql` directly.

---

### 2️⃣ Start the Backend

```bash
cd backend

# Edit .env — change DB_PASSWORD to your MySQL password
# (open backend/.env in a text editor)

npm run dev
```

Backend runs at: **http://localhost:5000**
Health check: **http://localhost:5000/health**

---

### 3️⃣ Start the Frontend

**Open a NEW terminal window:**

```bash
cd frontend
npm run dev
```

Frontend runs at: **http://localhost:5173**

---

### 4️⃣ Start the Scraper (Optional — first run)

**Open a THIRD terminal window:**

```bash
cd scraper

# Install Python packages (first time only):
pip install -r requirements.txt

# Edit scraper/.env — set your DB_PASSWORD

# Run the scraper (scrapes immediately, then repeats every 24h):
python scheduler.py
```

---

## 📁 Folder Structure

```
Bilal Job Searching Robot/
├── schema.sql              ← Run this first in MySQL
├── .gitignore
│
├── backend/
│   ├── .env                ← Set your DB_PASSWORD here
│   ├── .env.example        ← Template
│   ├── package.json
│   └── src/
│       ├── app.js          ← Main entry point
│       ├── config/         ← DB + env config
│       ├── controllers/    ← HTTP handlers
│       ├── middleware/      ← Auth, security, validation
│       ├── models/         ← DB queries
│       ├── routes/         ← Route definitions
│       ├── services/       ← Business logic
│       └── utils/          ← Logger, API responses
│
├── scraper/
│   ├── .env                ← Set your DB_PASSWORD here
│   ├── requirements.txt
│   ├── db.py               ← MySQL connector
│   ├── scheduler.py        ← APScheduler cron
│   └── scrapers/
│       ├── base_scraper.py
│       ├── rozee_scraper.py
│       └── indeed_scraper.py
│
└── frontend/
    ├── vite.config.js
    ├── src/
    │   ├── App.jsx         ← Routes + transitions
    │   ├── index.css       ← Global design system
    │   ├── components/     ← Navbar, JobCard
    │   ├── pages/          ← Home, Jobs, Dashboard, Login, Register, Bookmarks
    │   ├── hooks/          ← useDebounce
    │   ├── store/          ← Zustand global state
    │   └── services/       ← Axios API calls
    └── ...
```

---

## 🔒 Security Features

| Threat          | Defense                                    |
|-----------------|--------------------------------------------|
| SQL Injection   | Parameterized queries (mysql2 + python)    |
| XSS             | xss-clean + express-validator + helmet CSP |
| Brute Force     | Rate limiting (10 auth req/min)            |
| Auth Bypass     | JWT verify + active-user check per request |
| Token Theft     | Refresh token rotation + hash storage      |
| Secret Exposure | All secrets in `.env`, never hardcoded     |
| CORS            | Whitelist-only allowed origins             |

---

## 🔌 API Endpoints

| Method | Endpoint                         | Auth? | Description              |
|--------|----------------------------------|-------|--------------------------|
| POST   | /api/auth/register               | No    | Create account           |
| POST   | /api/auth/login                  | No    | Login → JWT              |
| POST   | /api/auth/refresh                | No    | Refresh access token     |
| POST   | /api/auth/logout                 | Yes   | Invalidate tokens        |
| GET    | /api/auth/me                     | Yes   | Get profile              |
| GET    | /api/jobs                        | No    | Paginated job list       |
| GET    | /api/jobs/:id                    | No    | Single job               |
| GET    | /api/jobs/meta/filters           | No    | Filter options           |
| GET    | /api/bookmarks                   | Yes   | User's saved jobs        |
| POST   | /api/bookmarks/:jobId            | Yes   | Bookmark a job           |
| DELETE | /api/bookmarks/:jobId            | Yes   | Remove bookmark          |
| GET    | /api/dashboard/stats             | No    | Platform analytics       |
| GET    | /api/dashboard/notifications     | Yes   | User notifications       |
| PATCH  | /api/dashboard/notifications/read| Yes   | Mark all read            |

---

## 🎨 Frontend Pages

| Route        | Page           | Description                              |
|--------------|----------------|------------------------------------------|
| `/`          | Home           | Hero + typewriter + stats + features     |
| `/jobs`      | Jobs           | Animated cards + filters + infinite scroll|
| `/dashboard` | Dashboard      | Charts, stats, notifications             |
| `/login`     | Login          | JWT auth form                            |
| `/register`  | Register       | Account creation                         |
| `/bookmarks` | Bookmarks      | Saved jobs (auth required)               |

---

## 🔧 Troubleshooting

**Backend won't start:**
- Check that `.env` has the correct `DB_PASSWORD`
- Ensure MySQL is running on port 3306
- Run `schema.sql` first to create the database

**Frontend won't load:**
- Ensure backend is running (port 5000)
- Vite proxies `/api` to backend automatically in dev

**Scraper finds no jobs:**
- Rozee.pk and Indeed change their HTML frequently
- Check the browser console for selector errors
- Update selectors in `rozee_scraper.py` / `indeed_scraper.py`

---

## 👤 Author

**Bilal Ahmed** — Bilal Job Searching Robot  
Built as a portfolio-grade SaaS project demonstrating full-stack development,  
secure backend architecture, and automated data engineering.
