# Uber Clone Ride Booking App

A full-stack Uber-like ride booking application built with React, Node.js, Express, MongoDB, and Socket.io.

## Features

- **Authentication**: JWT-based authentication for Riders and Drivers.
- **Real-Time Tracking**: Powered by Socket.io to stream location and ride status updates instantly.
- **Interactive Maps**: Integrated React-Leaflet for location picking and route visualization.
- **Responsive UI**: Built with Tailwind CSS for a seamless mobile and desktop experience.
- **Role-based Dashboards**: Specific views for Drivers (to see requests and go online) and Riders (to request rides).

## Tech Stack

- **Frontend**: React, Vite, Tailwind CSS, React Router, Socket.io-client, Leaflet
- **Backend**: Node.js, Express, MongoDB (Mongoose), Socket.io, JWT
- **Containerization**: Docker, Docker Compose

## Quick Start (Docker)

1. Make sure Docker and Docker Compose are installed.
2. Run the application:
   ```bash
   docker-compose up --build
   ```
3. Access the Frontend at `http://localhost:5173`
4. Access the Backend API at `http://localhost:5000`

## Manual Setup

### 1. Backend Setup

```bash
cd backend
npm install
# Create a .env file based on .env.example
npm start
# Server runs on port 5000
```

### 2. Frontend Setup

```bash
cd frontend
npm install
npm run dev
# Frontend runs on port 5173
```

## API Testing Examples (cURL)

**1. Register a Rider**
```bash
curl -X POST http://localhost:5000/api/users/register \
-H "Content-Type: application/json" \
-d '{"name": "John Doe", "email": "rider@example.com", "password": "password123", "role": "rider"}'
```

**2. Register a Driver**
```bash
curl -X POST http://localhost:5000/api/users/register \
-H "Content-Type: application/json" \
-d '{"name": "Jane Driver", "email": "driver@example.com", "password": "password123", "role": "driver"}'
```

**3. Login**
```bash
curl -X POST http://localhost:5000/api/users/login \
-H "Content-Type: application/json" \
-d '{"email": "rider@example.com", "password": "password123"}'
```
*(Copy the token from the response for authenticated requests)*

**4. Request a Ride (Rider)**
```bash
curl -X POST http://localhost:5000/api/rides/request \
-H "Authorization: Bearer YOUR_TOKEN_HERE" \
-H "Content-Type: application/json" \
-d '{"pickupLocation": {"lat": 12.9716, "lng": 77.5946, "address": "Home"}, "dropLocation": {"lat": 12.9352, "lng": 77.6245, "address": "Office"}}'
```

**5. Accept a Ride (Driver)**
```bash
curl -X POST http://localhost:5000/api/rides/accept \
-H "Authorization: Bearer YOUR_TOKEN_HERE" \
-H "Content-Type: application/json" \
-d '{"rideId": "RIDE_ID_HERE"}'
```
# Mini_project
