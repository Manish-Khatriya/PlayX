# PlayX

🌐 **Live Website:** [Visit PlayX](https://playx-frontend.vercel.app/)

Full-stack gaming accessories e-commerce web application built with React, Spring Boot, and MySQL.

## Tech Stack

- **Frontend:** React 18, Vite, Tailwind CSS, React Router, Axios
- **Backend:** Java 21, Spring Boot 3.3, Spring Security (JWT), Spring Data JPA
- **Database:** MySQL 8
- **Integrations:** Razorpay (Test Mode), Google OAuth, Brevo Email API, Gemini API

## Features

### Customer Storefront
- **Catalog & Search:** Server-side product search, filtering (category, brand, price range, rating, discount, availability, connectivity), 7 sort options, grid/list view, and pagination.
- **Product Pages:** Variant/color selection, technical specs, customer ratings & reviews, related products, Add to Cart, Buy Now, and Wishlist.
- **Festival & Flash Offers:** Timed offers (store-wide, category-specific, or product-specific) with automatic live price deduction, countdown banner, and subtle festival entrance animations (Diwali, Holi, Christmas, New Year, Independence Day, Flash Sale).
- **Cart & Promo Codes:** Server-side pricing calculation, festival savings breakdown in Order Summary, and stackable promo codes (including `PLAYXNEW20` restricted to new users' first order, one-time use).
- **Checkout & Payments:** Saved delivery addresses, Standard/Express shipping options, Razorpay checkout (UPI, cards, netbanking) with server-side HMAC-SHA256 signature verification, and Cash on Delivery (COD).
- **Orders & Invoices:** Order confirmation screen, 4-stage order tracking (`Ordered -> Shipped -> Out for Delivery -> Delivered`), downloadable PDF invoices, and 7-day cancel/return/replacement requests.
- **Authentication & Security:** Email/password auth with BCrypt & JWT, Email OTP verification, Forgot/Reset Password via Brevo Email API, and Google Sign-In.
- **PlayX AI Assistant:** Built-in chat assistant with live awareness of catalog products (at discounted prices), active festival offers, promo codes, and logged-in user order status.
- **UI & Performance:** Light and dark mode toggle, responsive mobile layout, route-level code splitting, and client-side stale-while-revalidate caching.

### Admin Panel (`ROLE_ADMIN`)
- **Dashboard & Analytics:** Live revenue, order, product, and customer stats with interactive sales charts and recent order tracking.
- **Product, Category & Inventory Management:** Full CRUD for products and categories, stock tracking, and automatic discount calculations.
- **Order & Payment Management:** View all customer orders, update fulfillment status, and inspect payment records.
- **Customer Overview:** View registered customers, order history counts, and total spend.
- **Offers & Promo Codes Manager:** Create, schedule, pause, edit, or delete timed festival/flash offers (store/category/product scope) and promo codes (percentage/flat, min order, max cap, new-user-only, and one-time-use rules).
- **Mobile Responsive Admin:** Dedicated mobile card views across all admin pages.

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
export BREVO_API_KEY=your_brevo_api_key
export GEMINI_API_KEY=your_gemini_key

cd backend
mvn spring-boot:run
```

The API runs on `http://localhost:8080` (or `SERVER_PORT` if configured). Database tables and initial catalog data are seeded automatically on first startup.

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

- Storefront: `http://localhost:5173`
- Admin (separate dev port): `npm run dev:admin` (`http://localhost:5174`)

## Testing & Admin Access

- **Customer Storefront:** You can sign up with a new account (or Google Sign-In) directly on the site to test browsing, cart, promo codes, Razorpay test checkout, and order tracking.
- **Admin Panel Access:** Admin credentials are kept private to prevent unauthorized changes on the live demo. If you're interested in testing the Admin Panel, feel free to message me directly and I'll share test access.
