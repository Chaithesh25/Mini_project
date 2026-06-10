# 🚖 UberApp — Project Review Analysis

> **Full-Stack Ride-Sharing Application** | MCA Project Review Presentation

---

## 📌 Project Overview

**Project Name:** UberApp (Uber Clone)  
**Type:** Full-Stack Web Application  
**Architecture:** MERN Stack (MongoDB, Express.js, React, Node.js)  
**Real-Time Communication:** Socket.IO  
**Containerization:** Docker + Docker Compose  
**Mapping:** OpenStreetMap + React Leaflet + OSRM (Open Source Routing Machine)

---

## 🏗️ Architecture Overview

```mermaid
graph TB
    subgraph Frontend ["🖥️ Frontend (React + Vite — Port 5173)"]
        A[App.jsx<br/>Router & Context Setup]
        B[AuthContext]
        C[SocketContext]
        D[RiderDashboard]
        E[DriverDashboard]
        F[Login / Register Pages]
        G[MapComponent]
        H[Navbar / Sidebar]
        I[ProtectedRoute]
    end

    subgraph Backend ["⚙️ Backend (Node.js + Express — Port 5000)"]
        J[server.js<br/>Entry Point]
        K[auth middleware]
        subgraph Routes
            L[userRoutes]
            M[rideRoutes]
        end
        subgraph Controllers
            N[userController]
            O[rideController]
        end
        subgraph Models
            P[User Model]
            Q[Ride Model]
        end
        R[Socket.IO Engine]
    end

    subgraph Database ["🗄️ MongoDB (Port 27017)"]
        S[(Users Collection)]
        T[(Rides Collection)]
    end

    subgraph ExternalAPIs ["🌐 External APIs"]
        U[OpenStreetMap Tiles]
        V[OSRM Routing API]
    end

    A --> B & C & D & E & F & I
    D & E --> G
    G --> U & V
    C -->|Socket.IO Client| R
    D & E -->|HTTP REST API| L & M
    L --> N --> P --> S
    M --> O --> Q & P --> T
    J --> K & L & M & R
```

---

## 📦 Total Module Count

| # | Category | Module / File | Description |
|---|----------|---------------|-------------|
| **Backend** | | | |
| 1 | Entry Point | `server.js` | App bootstrap, middleware, route mounting |
| 2 | Config | `config/db.js` | MongoDB connection setup |
| 3 | Model | `models/User.js` | User schema (rider/driver) |
| 4 | Model | `models/Ride.js` | Ride schema with lifecycle states |
| 5 | Controller | `controllers/userController.js` | Register, Login, Profile, Wallet |
| 6 | Controller | `controllers/rideController.js` | Request, Accept, Update, Cancel rides |
| 7 | Route | `routes/userRoutes.js` | User API endpoints |
| 8 | Route | `routes/rideRoutes.js` | Ride API endpoints |
| 9 | Middleware | `middleware/auth.js` | JWT token verification |
| 10 | Real-Time | `socket/socket.js` | Socket.IO event management |
| **Frontend** | | | |
| 11 | Root | `main.jsx` | React app entry point |
| 12 | Root | `App.jsx` | Router + context providers setup |
| 13 | Context | `context/AuthContext.jsx` | Global auth state management |
| 14 | Context | `context/SocketContext.jsx` | Socket.IO client provider |
| 15 | Page | `pages/Login.jsx` | Login UI + API call |
| 16 | Page | `pages/Register.jsx` | Registration UI + role selection |
| 17 | Page | `pages/RiderDashboard.jsx` | Rider's map, ride booking UI |
| 18 | Page | `pages/DriverDashboard.jsx` | Driver's job board, earnings |
| 19 | Component | `components/MapComponent.jsx` | Interactive Leaflet map |
| 20 | Component | `components/Navbar.jsx` | Top navigation bar |
| 21 | Component | `components/Sidebar.jsx` | Side menu / navigation drawer |
| 22 | Component | `components/ProtectedRoute.jsx` | Auth + role-based route guard |
| **Infrastructure** | | | |
| 23 | DevOps | `docker-compose.yml` | 3-service container orchestration |
| 24 | DevOps | `backend/Dockerfile` | Backend container config |
| 25 | DevOps | `frontend/Dockerfile` | Frontend container config |

> **Total: 25 modules** across Backend, Frontend, and Infrastructure layers.

---

## 🔧 Module Deep-Dive

### 1. 🗄️ Database Layer — MongoDB Models

#### `User.js` Model
Stores both **Riders** and **Drivers** in a single collection with a `role` field.

| Field | Type | Description |
|-------|------|-------------|
| `name` | String | User's display name |
| `email` | String (unique) | Login identifier |
| `password` | String (hashed) | bcrypt-hashed password |
| `role` | Enum: `rider`/`driver` | Determines which dashboard to show |
| `isAvailable` | Boolean | Driver toggles online/offline |
| `walletBalance` | Number | Driver's accumulated earnings |
| `currentLocation` | `{lat, lng}` | Real-time GPS coordinates |

**Security feature:** Password is auto-hashed using `bcrypt` in a Mongoose `pre-save` hook before it's ever written to the database.

#### `Ride.js` Model
Tracks the complete lifecycle of every ride.

| Field | Type | Description |
|-------|------|-------------|
| `riderId` | ObjectId → User | Who requested the ride |
| `driverId` | ObjectId → User | Who accepted the ride |
| `pickupLocation` | `{lat, lng, address}` | GPS coordinates of pickup |
| `dropLocation` | `{lat, lng, address}` | GPS coordinates of drop-off |
| `status` | Enum | `requested → accepted → ongoing → completed` |
| `fare` | Number | Auto-calculated fare in ₹ |

---

### 2. ⚙️ Backend API Layer

#### User API — `/api/users`

| Method | Route | Auth | Handler | Purpose |
|--------|-------|------|---------|---------|
| POST | `/register` | ❌ Public | `registerUser` | Create new rider/driver account |
| POST | `/login` | ❌ Public | `loginUser` | Authenticate and get JWT token |
| GET | `/profile` | ✅ JWT | `getUserProfile` | Get current user's profile |
| POST | `/withdraw` | ✅ JWT | `withdrawWallet` | Driver withdraws earnings |

#### Ride API — `/api/rides`

| Method | Route | Auth | Handler | Purpose |
|--------|-------|------|---------|---------|
| POST | `/request` | ✅ JWT | `requestRide` | Rider books a ride |
| POST | `/accept` | ✅ JWT | `acceptRide` | Driver accepts a ride |
| GET | `/pending` | ✅ JWT | `getPendingRides` | Driver sees available rides |
| GET | `/current` | ✅ JWT | `getCurrentRide` | Get user's active ride |
| PUT | `/:id/status` | ✅ JWT | `updateRideStatus` | Driver marks ongoing/completed |
| DELETE | `/:id` | ✅ JWT | `cancelRide` | Rider cancels a requested ride |

---

### 3. 🧮 Business Logic — Fare Calculation

The `rideController.js` implements two helper functions:

```
Distance Calculation → Haversine Formula
  Uses Earth's radius (6371 km) + pickup & drop GPS coordinates
  → Returns distance in kilometers

Fare Calculation
  Base Fare: ₹50
  Per KM Rate: ₹15
  Final Fare = ₹50 + (distance × ₹15)
  → Result is rounded to nearest rupee
```

**Example:** A 5 km ride = ₹50 + (5 × ₹15) = **₹125**

---

### 4. ⚡ Real-Time Layer — Socket.IO Events

The app uses WebSockets (Socket.IO) for **real-time, bidirectional communication** between riders and drivers.

| Event (Emitted By) | Direction | Purpose |
|-------------------|-----------|---------|
| `register_user` (Client) | Client → Server | Maps user ID to socket ID |
| `new_ride_request` (Server) | Server → All Drivers | Broadcasts new ride to drivers |
| `ride_accepted` (Server) | Server → Specific Rider | Notifies rider their ride was accepted |
| `ride_updated` (Server) | Server → All | Updates ride status across app |
| `ride_status_updated` (Server) | Server → Specific Rider | Notifies ongoing/completed status |
| `driver_location_update` (Client) | Driver → Server | Driver sends GPS coordinates |
| `driver_location_updated` (Server) | Server → All | Broadcasts driver location |
| `ride_cancelled` (Server) | Server → All | Notifies drivers ride was removed |

---

### 5. 🔐 Authentication Flow

```
1. User registers (POST /api/users/register)
   └── Password hashed with bcrypt (salt rounds: 10)
   └── JWT token generated (30-day expiry)

2. User logs in (POST /api/users/login)
   └── Email looked up in MongoDB
   └── bcrypt.compare() verifies password
   └── JWT token returned

3. Token stored in browser localStorage

4. Protected API calls
   └── Frontend sends: Authorization: Bearer <token>
   └── auth.js middleware decodes token with JWT_SECRET
   └── Attaches req.user for controllers to use

5. Role-based access (ProtectedRoute component)
   └── Riders → /rider-dashboard only
   └── Drivers → /driver-dashboard only
```

---

### 6. 🗺️ Map Features

The `MapComponent.jsx` integrates:

- **OpenStreetMap tiles** — Free, open-source map rendering
- **React Leaflet** — Map library for React
- **OSRM (Open Source Routing Machine)** — Calculates real driving routes between pickup and drop
- **Interactive click-to-select** — Users click the map to set pickup/drop locations
- **Polyline route rendering** — Draws the actual driving path on the map
- **Markers** — Shows pickup, drop, and driver locations

---

### 7. 🖥️ Frontend Pages

| Page | Role | Key Features |
|------|------|-------------|
| **Register.jsx** | All | Name, email, password, role selection (rider/driver) |
| **Login.jsx** | All | Email/password login, auto-redirects by role |
| **RiderDashboard.jsx** | Rider | Map with route, fare estimate, ride booking, live driver tracking |
| **DriverDashboard.jsx** | Driver | Available rides list, accept ride, wallet balance, earnings |

---

### 8. 🐳 Deployment — Docker Compose

The app runs as **3 containerized services**:

```
Service 1: MongoDB        → Port 27017 (Database)
Service 2: Backend API    → Port 5000  (Express + Socket.IO)
Service 3: Frontend App   → Port 5173  (React + Vite)
```

All services are connected through an internal Docker network. The backend and frontend have separate Dockerfiles for isolated builds.

---

## 🛠️ Technology Stack Summary

### Backend
| Technology | Version | Purpose |
|------------|---------|---------|
| Node.js | Runtime | JavaScript server runtime |
| Express.js | v5.x | REST API framework |
| MongoDB | Latest | NoSQL database |
| Mongoose | v9.x | MongoDB ODM |
| Socket.IO | v4.x | Real-time WebSocket server |
| JSON Web Token (JWT) | v9.x | Stateless authentication |
| bcrypt | v6.x | Password hashing |
| dotenv | v17.x | Environment variable management |
| nodemon | v3.x | Dev auto-restart |

### Frontend
| Technology | Version | Purpose |
|------------|---------|---------|
| React | v19.x | UI library |
| Vite | v8.x | Build tool & dev server |
| React Router DOM | v7.x | Client-side routing |
| React Leaflet | v5.x | Map integration |
| Leaflet | v1.9.x | Core mapping library |
| Socket.IO Client | v4.x | Real-time WebSocket client |
| Tailwind CSS | v4.x | Utility-first CSS framework |
| Lucide React | v1.x | Icon library |

---

## 🔄 Ride Lifecycle — End-to-End Flow

```
RIDER                                    SERVER                                   DRIVER
  │                                         │                                        │
  │── POST /api/rides/request ─────────────►│                                        │
  │   {pickupLocation, dropLocation}        │── Calculates distance (Haversine)      │
  │                                         │── Calculates fare (₹50 + ₹15/km)      │
  │                                         │── Creates Ride (status: requested)     │
  │                                         │── Socket: new_ride_request ───────────►│
  │                                         │                                        │
  │                                         │◄── POST /api/rides/accept ─────────────│
  │                                         │    {rideId}                            │
  │                                         │── Updates Ride (status: accepted)      │
  │◄── Socket: ride_accepted ───────────────│                                        │
  │                                         │                                        │
  │   [Rider sees driver on map in          │◄── Socket: driver_location_update ─────│
  │    real-time via Socket events]         │── Socket: driver_location_updated ────►│
  │◄────────────────────────────────────────│    (broadcasts to rider)               │
  │                                         │                                        │
  │                                         │◄── PUT /api/rides/:id/status ──────────│
  │                                         │    {status: ongoing}                   │
  │◄── Socket: ride_status_updated ─────────│                                        │
  │                                         │                                        │
  │                                         │◄── PUT /api/rides/:id/status ──────────│
  │                                         │    {status: completed}                 │
  │                                         │── Driver wallet += fare amount         │
  │◄── Socket: ride_status_updated ─────────│                                        │
```

---

## 📊 Project Statistics

| Metric | Count |
|--------|-------|
| Total Modules/Files | **25** |
| Backend Files | **10** |
| Frontend Files | **12** |
| Infrastructure Files | **3** |
| REST API Endpoints | **10** |
| Socket.IO Events | **8** |
| Database Collections | **2** (Users, Rides) |
| User Roles | **2** (Rider, Driver) |
| Ride Status States | **4** (requested → accepted → ongoing → completed) |
| External APIs Used | **2** (OpenStreetMap, OSRM) |

---

## ✅ Key Features Implemented

- [x] **User Registration & Login** with role selection (Rider / Driver)
- [x] **JWT-based Authentication** with 30-day token expiry
- [x] **Password Security** using bcrypt hashing
- [x] **Role-based Route Protection** (Riders can't access driver dashboard)
- [x] **Interactive Map** with click-to-select pickup and drop points
- [x] **Real-time Route Visualization** using OSRM driving directions
- [x] **Automated Fare Calculation** using Haversine distance formula
- [x] **Real-time Ride Broadcasting** — drivers see new requests instantly
- [x] **Real-time Ride Acceptance** — riders get notified instantly
- [x] **Live Driver Location Tracking** via Socket.IO
- [x] **Ride Status Updates** in real-time (ongoing → completed)
- [x] **Driver Wallet System** — fare added on ride completion
- [x] **Wallet Withdrawal** feature for drivers
- [x] **Ride Cancellation** with socket broadcast
- [x] **Docker Containerization** with 3-service compose setup
- [x] **Indigo/Violet Premium UI** with Tailwind CSS

---

## 🚀 Future Scope (Planned Features)

- [ ] Ride Pooling / Shared Rides (fare splitting, multi-passenger matching)
- [ ] Payment Gateway Integration (Razorpay / Stripe)
- [ ] Driver Ratings & Reviews
- [ ] Trip History & Receipts
- [ ] Push Notifications
- [ ] Geospatial Driver Matching (find nearest driver using MongoDB 2dsphere index)
- [ ] Admin Dashboard with analytics
