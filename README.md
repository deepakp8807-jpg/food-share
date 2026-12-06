# FoodShare — Food Waste Management Platform

A full-stack **Food Waste Management** web application built with **React**, **Node.js**, **Express**, **MongoDB**, and **Cloudinary** to connect food donors (restaurants, caterers, grocers, households) with local NGOs, shelters, and community receivers.

---

## Features

- **Role-Based Authentication & Security:** JWT authentication, `bcryptjs` password hashing, strict Donor/Receiver registration, Admin moderation, request sanitization, rate limiting on auth routes, and centralized error handling.
- **Location-Based Food Discovery:** Search by food/category/area, GPS "Near Me" Haversine distance filtering (`5 / 10 / 25 / 50 km`), interactive **Leaflet + OpenStreetMap** map view & pin picker, and Donor saved pickup locations.
- **Food Expiry Automation:** Live expiry countdown badges, `< 2h` expiry warning alerts, automatic scheduled background job marking expired listings unavailable, and server-side blocking of expired food requests.
- **Food Safety & Reporting:** Preparation/expiry validation, storage conditions, packaging type, allergen declarations, mandatory receiver safety disclaimer, and user reporting for unsafe/inappropriate listings.
- **Request & Collection Workflow:** Duplicate request prevention, over-quantity prevention, atomic concurrent collection updates, automatic remaining quantity updates, and cancellation support.
- **In-App Notifications:** Real-time polling notification bell, unread count badge, dropdown panel, mark-as-read, and full notification history.
- **Dashboard, History & Analytics:** Role-specific dashboards (Donor, Receiver, Admin), daily/monthly donation charts, category distribution donut chart, total food saved metrics, and full donation/request history.
- **Admin Console:** User management (block/activate Donors & Receivers), listing moderation, request monitoring, and safety report resolution.

---

## Technology Stack

### Frontend
- **React 19** + **Vite 8** + **React Router DOM 7**
- **Tailwind CSS v4** (`@tailwindcss/vite`)
- **Axios** (interceptors for JWT & expired session handling)
- **Leaflet** (OpenStreetMap interactive map)
- **Lucide React** (icons)

### Backend
- **Node.js (>=20)** + **Express.js**
- **MongoDB Atlas** + **Mongoose**
- **JWT (`jsonwebtoken`)** + **bcryptjs**
- **Multer** + **Cloudinary** (food & profile image uploads)
- **express-validator**

---

## Folder Structure

```text
food-waste-management/
├── backend/
│   ├── config/
│   │   ├── cloudinary.js
│   │   └── db.js
│   ├── controllers/
│   │   ├── adminController.js
│   │   ├── authController.js
│   │   ├── foodController.js
│   │   ├── notificationController.js
│   │   ├── requestController.js
│   │   └── userController.js
│   ├── middleware/
│   │   ├── authMiddleware.js
│   │   └── errorMiddleware.js
│   ├── models/
│   │   ├── Food.js
│   │   ├── FoodRequest.js
│   │   ├── Notification.js
│   │   ├── Report.js
│   │   └── User.js
│   ├── routes/
│   │   ├── adminRoutes.js
│   │   ├── authRoutes.js
│   │   ├── foodRoutes.js
│   │   ├── notificationRoutes.js
│   │   ├── requestRoutes.js
│   │   └── userRoutes.js
│   ├── utils/
│   │   ├── expiryMonitor.js
│   │   ├── generateToken.js
│   │   └── geoUtils.js
│   ├── .env.example
│   ├── .gitignore
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── api/            # Axios client & domain service modules
│   │   ├── components/     # Layout, auth guards, map, charts, UI primitives
│   │   ├── context/        # AuthContext, FoodContext, NotificationContext
│   │   ├── pages/          # Route pages (code-split via React.lazy)
│   │   └── utils/          # Date, expiry, distance & normalizer helpers
│   ├── .env.example
│   ├── .env.production.example
│   ├── package.json
│   ├── vercel.json
│   └── vite.config.js
├── render.yaml
└── README.md
```

---

## Installation & Local Setup

### 1. Backend Setup
```bash
cd backend
npm install
cp .env.example .env
```
Fill in `backend/.env`:
```env
PORT=5000
MONGO_URI=your_mongodb_atlas_connection_string
JWT_SECRET=your_long_random_jwt_secret
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
CLIENT_URL=http://localhost:5173
```
Start the backend:
```bash
npm run dev
```

### 2. Frontend Setup
```bash
cd frontend
npm install
cp .env.example .env
```
Ensure `frontend/.env` points to your backend:
```env
VITE_API_BASE_URL=http://localhost:5000/api
```
Start the frontend:
```bash
npm run dev
```

---

## User Roles & Permissions

| Role | Capabilities |
| :--- | :--- |
| **Donor** | Register/login, add/edit/delete/cancel own food listings, upload food images, save pickup locations, view received requests, accept/reject/mark requests collected, view Donor analytics & history. |
| **Receiver** | Register/login, browse/search/filter food by category, location & distance radius, view map & safety info, submit/cancel food requests, track request history, report unsafe listings. |
| **Admin** | Access `/admin` console & `/api/admin/*`, view platform overview & analytics, block/activate users, moderate/cancel food listings, monitor all requests, resolve/dismiss safety reports. *(Admin accounts are provisioned directly in the database for security; public registration only allows `Donor` and `Receiver`.)* |

---

## API Documentation (Base URL: `/api`)

### Health
- `GET /health` & `GET /api/health` — Service health check

### Authentication (`/api/auth`)
- `POST /api/auth/register` — Register as `Donor` or `Receiver`
- `POST /api/auth/login` — Sign in and receive JWT
- `GET /api/auth/me` — Get current authenticated user (`Private`)

### Users (`/api/users`)
- `GET /api/users/profile` — Get user profile (`Private`)
- `PUT /api/users/profile` — Update profile & optional avatar upload (`Private`)
- `POST /api/users/locations` — Save a pickup/discovery location (`Private`)
- `DELETE /api/users/locations/:locationId` — Delete a saved location (`Private`)

### Foods (`/api/foods`)
- `GET /api/foods` — Search & filter foods (`search`, `category`, `location`, `status`, `lat`, `lng`, `radiusKm`, `sort`, `page`, `limit`)
- `GET /api/foods/:id` — Get single food listing (`Public`)
- `POST /api/foods` — Create food listing with optional `image` upload (`Private: Donor`)
- `PUT /api/foods/:id` — Update food listing (`Private: Donor owner / Admin`)
- `DELETE /api/foods/:id` — Delete food listing (`Private: Donor owner / Admin`)
- `POST /api/foods/:id/report` — Report unsafe or inappropriate listing (`Private`)

### Food Requests (`/api/requests`)
- `POST /api/requests` — Request available food (`Private: Receiver`)
- `GET /api/requests/my` — Receiver's request history (`Private: Receiver`)
- `GET /api/requests/received` — Donor's received requests (`Private: Donor`)
- `PUT /api/requests/:id/status` — Update status to `Accepted`, `Rejected`, or `Collected` (`Private: Donor owner / Admin`)
- `PUT /api/requests/:id/cancel` — Cancel pending/accepted request (`Private: Receiver owner / Admin`)

### Notifications (`/api/notifications`)
- `GET /api/notifications` — List notifications & unread count (`Private`)
- `PUT /api/notifications/:id/read` — Mark notification as read (`Private`)
- `PUT /api/notifications/read-all` — Mark all notifications read (`Private`)

### Dashboard, History & Analytics (`/api/dashboard`)
- `GET /api/dashboard/stats` — Role-based dashboard metrics & recent activities (`Private`)
- `GET /api/dashboard/history` — Role-based donation/request history (`Private`)
- `GET /api/dashboard/analytics` — Daily/monthly donations, category breakdown, food saved metrics (`Private`)

### Admin (`/api/admin`) — `Private: Admin`
- `GET /api/admin/overview` — Platform totals & open report counts
- `GET /api/admin/users` — List & filter users
- `PUT /api/admin/users/:id/status` — Block or activate a user
- `GET /api/admin/foods` — List & filter all food listings
- `PUT /api/admin/foods/:id/moderate` — Moderate/cancel a listing
- `GET /api/admin/requests` — Monitor all platform requests
- `GET /api/admin/reports` — List safety/inappropriate reports
- `PUT /api/admin/reports/:id/resolve` — Resolve or dismiss a report

---

## Production Deployment

### Backend (Render)
1. Push the repository to GitHub (ensure `.env` is gitignored).
2. Create a new **Web Service** on [Render](https://render.com) pointing to `backend` (or import `render.yaml`).
3. Set Build Command: `npm install` and Start Command: `npm start`.
4. Set Health Check Path: `/health`.
5. Configure environment variables: `NODE_ENV=production`, `MONGO_URI`, `JWT_SECRET`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, and `CLIENT_URL` (your Vercel URL).

### Frontend (Vercel)
1. Import the GitHub repository into [Vercel](https://vercel.com) with **Root Directory** set to `frontend`.
2. Framework Preset: **Vite** (`npm run build`, output directory `dist`).
3. Add Environment Variable: `VITE_API_BASE_URL=https://<your-render-service>.onrender.com/api`.
4. `frontend/vercel.json` automatically handles React Router client-side route rewrites.
