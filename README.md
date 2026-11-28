# EduTrack — College Management System

A clean, full-stack college attendance & management portal built with **Flask + MongoDB Atlas** (backend) and **React + Vite** (frontend).

---

## ✨ Features

| Role | What they can do |
|---|---|
| **Admin** | Manage teachers, students, courses, sections, audit logs, settings |
| **Teacher** | Mark & edit attendance, approve leave requests, post notices |
| **Student** | View attendance, apply for leave, read notices, download transcript |

- **Email notifications** via Brevo (Sendinblue) on new assignments & absence alerts
- **Secure JWT auth** with role-based access
- **Live analytics** — attendance % per student, defaulter reports, section charts

---

## 🗂️ Project Structure

```
CollegeManagementSystem/
├── backend/              # Flask API
│   ├── app/
│   │   ├── api/          # Route blueprints (auth, admin, teacher, student)
│   │   ├── core/         # DB connection, security helpers
│   │   ├── services/     # Business logic (attendance, leave, notice …)
│   │   └── __init__.py   # App factory
│   ├── config.py
│   ├── run.py
│   ├── seed.py           # Seeds demo data into Atlas
│   ├── requirements.txt
│   └── .env              # ← you create this (see below)
└── frontend/             # React + Vite
    ├── src/
    │   ├── pages/        # Admin, Teacher, Student, Auth, Landing
    │   ├── components/   # Shared UI components
    │   ├── context/      # AuthContext
    │   └── styles/       # base.css, landing.css, auth.css …
    ├── .env              # ← you create this (see below)
    └── package.json
```

---

## 🚀 Getting Started (Local — no Docker needed)

### Prerequisites

- **Python 3.10+** on your PATH  
- **Node 18+** and **npm 9+** on your PATH  
- A free **MongoDB Atlas** cluster with a database user

---

### 1 · Clone & configure environment variables

#### `backend/.env`
```dotenv
PORT=5000
MONGO_URI=mongodb+srv://<USER>:<PASS>@<CLUSTER>.mongodb.net/collegemanagementsystemDB?retryWrites=true&w=majority
JWT_SECRET=change_this_to_a_random_string
JWT_EXPIRES_IN=7d
NODE_ENV=development
CLIENT_URL=http://localhost:5173
BREVO_API_KEY=your_brevo_key_here
BREVO_SENDER_EMAIL=you@yourdomain.com
BREVO_SENDER_NAME=EduTrack
```

#### `frontend/.env`
```dotenv
VITE_API_BASE=http://127.0.0.1:5000/api
```

---

### 2 · Backend setup

```powershell
# Open a PowerShell terminal in the project root

cd backend

# Create and activate a virtual environment
python -m venv venv
.\venv\Scripts\Activate.ps1      # Windows
# source venv/bin/activate       # Mac / Linux

# Install dependencies
pip install -r requirements.txt
```

---

### 3 · Seed the Atlas database (run once)

```powershell
# Still inside backend/ with venv active
python seed.py
```

You'll see:
```
Database seeding completed successfully!
Default Test Accounts:
1. Admin:   admin / Admin@123
2. Teacher: dr.sharma / Teacher@123
3. Teacher: prof.verma / Teacher@123
4. Student: bca2024010 / Student@123
5. Student: bca2024009 / Student@123  (attendance defaulter — good for testing)
```

> **Tip:** If you ever want a fresh start, drop the `collegemanagementsystemDB` database in Atlas UI and re-run `python seed.py`.

---

### 4 · Start the Flask API

```powershell
# backend/ with venv active
python -m flask run
# → Running on http://127.0.0.1:5000
```

---

### 5 · Frontend setup & start

Open a **second** terminal:

```powershell
cd frontend
npm install          # first time only
npm run dev
# → http://localhost:5173
```

---

### 6 · Open the app

Navigate to **http://localhost:5173** and log in with any seeded account.

---

## 🔑 Test Accounts

| Role | Username | Password |
|---|---|---|
| Admin | `admin` | `Admin@123` |
| Teacher | `dr.sharma` | `Teacher@123` |
| Teacher | `prof.verma` | `Teacher@123` |
| Student | `bca2024010` | `Student@123` |
| Student (defaulter) | `bca2024009` | `Student@123` |

---

## 🌐 Deployment

### Backend — Render / Railway / Fly.io

1. Push repo to GitHub.
2. Create a new **Web Service** pointing to the `backend/` directory.
3. Set **Build command:** `pip install -r requirements.txt`
4. Set **Start command:** `gunicorn "app:create_app()"`
5. Add all environment variables from `backend/.env` in the dashboard.

### Frontend — Vercel / Netlify

1. Import the repo; set **Root directory** to `frontend/`.
2. Set **Build command:** `npm run build`
3. Set **Output directory:** `dist`
4. Add environment variable: `VITE_API_BASE=https://your-backend-url.com/api`

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite, React Router v6 |
| Styling | Custom CSS (violet/teal palette), no CSS framework |
| Backend | Python 3, Flask, PyMongo |
| Database | MongoDB Atlas |
| Auth | JWT (PyJWT) + bcrypt |
| Email | Brevo (Sendinblue) API |

---

## 📄 License

MIT — free to use, modify and deploy.
