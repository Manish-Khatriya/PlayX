# PlayX — Full Stack Gaming Accessories E-Commerce Platform

A complete, commercial-grade full-stack gaming accessories e-commerce web application built with **React.js (Vite + Tailwind CSS)**, **Java 21**, **Spring Boot 3.3**, **MySQL 8**, **JWT Authentication**, and **Razorpay Test Mode** payments.

---

## Project Architecture & Folder Structure

```text
PlayX/
├── frontend/          # Standalone React.js + Vite + Tailwind CSS app (Port 5173)
├── backend/           # Standalone Java 21 + Spring Boot 3.x REST API (Port 8080)
├── database/          # MySQL 8 schema setup script (playx_db_setup.sql)
├── README.md
└── .gitignore
```

- **Frontend**: `http://localhost:5173`
- **Backend API**: `http://localhost:8080/api`
- **MySQL Database**: `localhost:3306` (`playx_db`)

---

## Key Features

### Customer Storefront (Ice Blue & Royal Blue Light Theme)
- **Home Page**: Premium hero banner (`Level Up Your Gaming Experience`), 4 trust badges, Top Categories, Featured Products, Best Sellers, Latest Deals, Popular Brands, Newsletter & Footer.
- **Authentication**: Split-screen Login & Register pages with validation, BCrypt password hashing, and JWT sessions.
- **Advanced Dynamic Shop**: Server-side MySQL search, 7 sort modes (Popularity, Price Low-High, Price High-Low, Newest, Highest Rated, Best Selling, Biggest Discount), multi-filter sidebar (Category, Brand, Price Range, Rating, Availability, Discount %, Connectivity: Wired/Wireless/Bluetooth/USB), active filter chips, Grid/List view toggle, and pagination via JPA `Specification`.
- **Product Details**: Image gallery, color/variant selection, technical specifications, ratings & reviews, Add to Cart, Buy Now, Wishlist, and Related Products.
- **Cart & Coupons**: Server-side cart total calculation, quantity updates, and promo codes (`PLAYX10` for 10% off, `GAMER500` for ₹500 off).
- **Checkout & Razorpay Test Mode**: Saved addresses + add new address, Standard/Express delivery, Razorpay Standard Checkout (UPI, Cards, Netbanking, Wallets) with server-side HMAC-SHA256 signature verification, duplicate payment protection, and Cash on Delivery.
- **User Dashboard & Order Tracking**: Profile, My Orders, Wishlist, Saved Addresses, Payment History, Account Settings, and 4-stage order tracking timeline (`Ordered -> Shipped -> Out for Delivery -> Delivered`).

### Protected Admin Panel (`ROLE_ADMIN` Only)
- **Dashboard Overview**: Live KPIs (Total Revenue, Total Orders, Total Products, Total Customers), Monthly Sales Overview chart, Recent Orders, and Best Selling Products.
- **Product Management**: Add, Edit, and Delete products with live inventory & discount calculation.
- **Category Management**: Create, update, and remove store categories.
- **Order Management**: View all orders and update fulfillment status.
- **Customer Management**: View registered customers, order counts, and lifetime spend.

---

## Prerequisites

- **Java 21** (Temurin / OpenJDK 21)
- **Apache Maven 3.9+**
- **Node.js 20+** and **npm 10+**
- **MySQL Server 8.0+**

---

## Setup & Run Instructions

### 1. MySQL Database Setup
Start your MySQL 8 server on port `3306` and run the schema script:

```bash
mysql -u root -p < database/playx_db_setup.sql
```

> Note: Spring Boot is also configured with `createDatabaseIfNotExist=true` and `spring.jpa.hibernate.ddl-auto=update`, and includes a `DataSeeder` that automatically seeds roles, categories, brands, coupons, 12+ gaming products, and demo accounts on first startup.

### 2. Backend Setup (Spring Boot — Port 8080)

Set the required environment variables (never hardcode secrets in source code).

**PowerShell (Windows):**
```powershell
$env:JAVA_HOME="C:\Program Files\Eclipse Adoptium\jdk-21.0.13.10002-hotspot"
$env:DB_USERNAME="root"
$env:DB_PASSWORD="your_mysql_password"
$env:JWT_SECRET="PlayXSuperSecureJwtSecretKeyForAcademicProject2026GamingStore!"
$env:RAZORPAY_KEY_ID="rzp_test_your_key_id"
$env:RAZORPAY_KEY_SECRET="your_razorpay_test_secret"

cd PlayX\backend
mvn spring-boot:run
```

Backend will start on **http://localhost:8080**.

### 3. Frontend Setup (React + Vite — Port 5173)

Open a **new terminal**:
```bash
cd PlayX/frontend
npm install
npm run dev
```

Frontend will start on **http://localhost:5173**.

---

## Demo Credentials (Auto-Seeded)

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@playx.com` | `Admin@123` |
| **Customer** | `user@playx.com` | `User@123` |

### Sample Coupon Codes
- `PLAYX10` — 10% off on orders above ₹1,000 (up to ₹2,500)
- `GAMER500` — Flat ₹500 off on orders above ₹2,999

---

## Razorpay Test Mode Configuration

1. Log in to the [Razorpay Dashboard](https://dashboard.razorpay.com/) and toggle **Test Mode** ON.
2. Go to **Settings → API Keys** and generate a **Test Key ID** (`rzp_test_...`) and **Test Key Secret**.
3. Export `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` in the backend terminal before starting Spring Boot.
4. Only the public `razorpayKeyId` is sent to the React frontend; `RAZORPAY_KEY_SECRET` stays strictly on the Spring Boot server for order creation and HMAC-SHA256 payment verification.

---

## REST API Reference

| Module | Endpoints |
| :--- | :--- |
| **Auth** | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `PUT /api/auth/profile` |
| **Products** | `GET /api/products` (with search, filters, sort, pagination), `GET /api/products/{id}`, `POST/PUT/DELETE /api/products` (ADMIN) |
| **Categories & Brands** | `GET /api/categories`, `POST/PUT/DELETE /api/categories` (ADMIN), `GET /api/brands` |
| **Cart** | `GET /api/cart`, `POST /api/cart/items`, `PUT /api/cart/items/{id}`, `DELETE /api/cart/items/{id}`, `POST/DELETE /api/cart/coupon` |
| **Wishlist** | `GET /api/wishlist`, `POST /api/wishlist`, `DELETE /api/wishlist/{productId}` |
| **Addresses** | `GET /api/addresses`, `POST /api/addresses`, `DELETE /api/addresses/{id}` |
| **Orders** | `POST /api/orders`, `GET /api/orders`, `GET /api/orders/{id}` |
| **Payments** | `POST /api/payments/create-order`, `POST /api/payments/verify`, `POST /api/payments/failure` |
| **Admin** | `GET /api/admin/dashboard`, `GET /api/admin/orders`, `PUT /api/admin/orders/{id}/status`, `GET /api/admin/customers` |
