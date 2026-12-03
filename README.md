# Student Notes Hub (MERN)

A starter MERN application with separate **Admin** and **Student** login experiences.

## Features
- Student registration (public registration always creates a `user` role).
- Admin login (admin accounts are created only with the seed script).
- JWT authentication and role-protected backend routes.
- Upload PDF notes, browse/search notes, and download PDFs.
- Students can delete their own uploads; admins can delete any note.
- MongoDB Atlas support.

## Requirements
- Node.js 18+
- MongoDB Atlas account or local MongoDB
- VS Code

## 1. Backend setup
```bash
cd backend
npm install
```
Copy `.env.example` to `.env` and fill in:
- `MONGO_URI`
- `JWT_SECRET` (use a long random secret)
- `ADMIN_NAME`
- `ADMIN_EMAIL`
- `ADMIN_PASSWORD`

Create the admin account:
```bash
npm run seed:admin
```
Start the backend:
```bash
npm run dev
```
Backend runs at `http://localhost:5000`.

**Important:** Never share your `.env` file or commit it to GitHub. Do not create admin accounts through the public registration form.

## 2. Frontend setup
Open another terminal:
```bash
cd frontend
npm install
npm run dev
```
Open the Vite URL shown in the terminal (normally `http://localhost:5173`).

## 3. Login flow
- Students use **Create student account** to register.
- Admins use the **Admin login** tab with the credentials configured in `backend/.env`.
- The frontend hides admin controls from students, and the backend independently checks roles.

## API endpoints
| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Create student account |
| POST | `/api/auth/login` | Public | Login |
| GET | `/api/auth/me` | Logged in | Current profile |
| GET | `/api/notes` | Logged in | List/search notes |
| POST | `/api/notes` | Logged in | Upload PDF note |
| DELETE | `/api/notes/:id` | Owner or admin | Delete note |

Uploaded PDFs are stored in `backend/uploads` for this starter version. For production deployment, use cloud object storage (e.g. Cloudinary or S3) and configure file access carefully.
