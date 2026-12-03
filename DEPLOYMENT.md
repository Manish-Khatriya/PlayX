# PlayX Production Deployment Guide

PlayX is ready for free/low-cost cloud deployment using **Vercel (Frontend)** + **Render (Spring Boot Backend)** + **Aiven / Railway (MySQL Database)**.

---

## Step 1: Cloud MySQL Database (Aiven Free Tier or Railway)
1. Create a free MySQL 8 database on [Aiven.io](https://aiven.io) or [Railway.app](https://railway.app).
2. Create database `playx_db` (or use the default database name provided).
3. Copy your JDBC URL, username, and password:
   ```text
   DB_URL=jdbc:mysql://<HOST>:<PORT>/<DB_NAME>?useSSL=true&requireSSL=true&serverTimezone=Asia/Kolkata
   DB_USERNAME=<YOUR_DB_USER>
   DB_PASSWORD=<YOUR_DB_PASSWORD>
   ```
   *(Spring Boot auto-creates all tables and seeds products/categories/admin account on first startup!)*

---

## Step 2: Deploy Spring Boot Backend on Render
1. Go to [render.com](https://render.com) → **New +** → **Web Service** → Connect GitHub repo `Manish-Khatriya/PlayX`.
2. Settings:
   - **Root Directory:** `backend`
   - **Runtime:** `Docker` (uses `backend/Dockerfile` automatically)
3. Add Environment Variables in Render:
   - `DB_URL`
   - `DB_USERNAME`
   - `DB_PASSWORD`
   - `JWT_SECRET` (any 64-char random string)
   - `CORS_ALLOWED_ORIGINS` = `https://<your-vercel-domain>.vercel.app`
   - `RAZORPAY_KEY_ID` & `RAZORPAY_KEY_SECRET`
   - `GOOGLE_CLIENT_ID`
   - `MAIL_USERNAME` & `MAIL_PASSWORD` (Gmail App Password)
   - `GEMINI_API_KEY` (Google Gemini API key for PlayX AI Chatbot)
4. Click **Create Web Service** → Copy your live backend URL, e.g. `https://playx-backend.onrender.com`.

---

## Step 3: Deploy React Frontend on Vercel
1. Go to [vercel.com](https://vercel.com) → **Add New Project** → Import `Manish-Khatriya/PlayX`.
2. Settings:
   - **Root Directory:** `frontend`
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. Add Environment Variables in Vercel:
   - `VITE_API_BASE_URL` = `https://playx-backend.onrender.com/api`
   - `VITE_GOOGLE_CLIENT_ID` = `<your-google-client-id>`
   - `VITE_RAZORPAY_KEY_ID` = `<your-razorpay-key-id>`
4. Click **Deploy**!
   - Storefront: `https://<your-app>.vercel.app/`
   - Admin Portal (protected by Admin Login): `https://<your-app>.vercel.app/admin`
5. Don't forget to add your Vercel URL to **Google Cloud Console → OAuth Authorized JavaScript Origins** and Render's `CORS_ALLOWED_ORIGINS`!
