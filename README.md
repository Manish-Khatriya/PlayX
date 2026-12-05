# PlayX

Full-stack gaming accessories e-commerce web app built with React, Spring Boot, and MySQL.

## Tech Stack

- **Frontend:** React 18, Vite, Tailwind CSS, React Router, Axios
- **Backend:** Java 21, Spring Boot 3.3, Spring Security (JWT), Spring Data JPA
- **Database:** MySQL 8
- **Integrations:** Razorpay (Test Mode), Google OAuth, Brevo Email API, Gemini API (store assistant)

## Features

**Storefront**
- Product catalog with server-side search, filters (category, brand, price, rating, connectivity), sorting, and pagination
- Light and dark mode support
- Shopping cart, wishlist, saved addresses, and order tracking with PDF invoices
- Timed festival/flash offers with automatic price discounts and countdown banner
- Promo codes (`PLAYXNEW20` for new users' first order, plus admin-managed coupons)
- Razorpay checkout (UPI, cards, netbanking) with server-side signature verification and Cash on Delivery
- Store assistant chat with live product, offer, coupon, and order lookup

**Admin Panel**
- Sales dashboard with revenue, order metrics, and charts
- Product, category, and inventory management
- Order status updates and payment history
- Customer overview
- Festival offers and promo code management

## Project Structure

```text
PlayX/
├── frontend/    # React + Vite app
├── backend/     # Spring Boot REST API
└── database/    # MySQL setup script
```

## Running Locally

### Prerequisites
- Java 21 & Maven 3.9+
- Node.js 20+
- MySQL 8

### 1. Backend

Set the required environment variables and start Spring Boot:

```bash
export DB_USERNAME=root
export DB_PASSWORD=your_mysql_password
export JWT_SECRET=your_jwt_secret
export RAZORPAY_KEY_ID=rzp_test_xxx
export RAZORPAY_KEY_SECRET=your_razorpay_secret
export GOOGLE_CLIENT_ID=your_google_client_id
export GEMINI_API_KEY=your_gemini_key

cd backend
mvn spring-boot:run
```

The API runs on `http://localhost:8080` (or `SERVER_PORT` if set). Tables and sample data are created automatically on first run.

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

- Storefront: `http://localhost:5173`
- Admin (separate dev port): `npm run dev:admin` (`http://localhost:5174`)

## Default Accounts

| Role | Email | Password |
| :--- | :--- | :--- |
| Admin | `admin@playx.com` | `Admin@123` |
| Customer | `user@playx.com` | `User@123` |
