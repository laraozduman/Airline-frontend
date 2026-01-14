# Airline Booking System

A full-stack airline booking system with flight search, booking management, Miles & Smiles rewards program, and ML-powered price prediction.

## 🚀 Deployed URLs

### Frontend (Deployed on Vercel)
- **Production URL**: https://airline-frontend-kappa.vercel.app
- **User Portal**: Flight search, booking, Miles & Smiles management
- **Admin Portal**: Flight management, booking oversight, ML price prediction

### Backend (Deployed on Google Cloud Run)
- **API Gateway**: https://gateway-882344695975.europe-west1.run.app
- **Architecture**: Microservices (IAM Service, Flight Service, ML Service, Notification Service)

## 📋 Features

### User Features
- **Flight Search**: Search flights by route and date
- **Flexible Dates**: Search flights ±1 day from selected date
- **Direct & Connecting Flights**: View both direct flights and connection options (1-24h layover)
- **Round-Trip Booking**: Book complete round-trip itineraries
- **Miles & Smiles Program**:
  - Earn 10% of ticket price as miles points
  - Pay with miles (up to full ticket price)
  - Mixed payment (miles + cash)
  - Become member during checkout
- **Booking Management**: View and cancel bookings with pagination
- **Seat Selection**: Choose number of seats per booking

### Admin Features
- **Flight Management**: CRUD operations for flights
- **ML Price Prediction**: Predict optimal flight pricing using machine learning
- **Booking Overview**: Monitor all bookings across the system
- **Search & Filter**: Find flights by number, route, or airport

## 🏗️ Architecture & Design

### Frontend Stack
- **Framework**: React 18 + TypeScript
- **Build Tool**: Vite
- **State Management**: 
  - Zustand (auth state with localStorage persistence)
  - TanStack React Query v5 (server state caching)
- **Routing**: React Router v6
- **Styling**: Tailwind CSS v3
- **Icons**: Lucide React
- **Date Handling**: date-fns
- **HTTP Client**: Axios with interceptors

### Backend Stack
- **Runtime**: Node.js + TypeScript
- **Framework**: Express.js
- **Database**: PostgreSQL with TypeORM
- **Authentication**: Firebase Auth + JWT
- **Deployment**: Docker + Google Cloud Run
- **ML Service**: Python (Flask) with scikit-learn

### Microservices Architecture

```
┌─────────────────┐
│   API Gateway   │  (Port 8080)
│  (Express.js)   │
└────────┬────────┘
         │
    ┌────┴────┬─────────┬──────────────┐
    │         │         │              │
┌───▼────┐ ┌─▼──────┐ ┌▼────────┐ ┌───▼──────────┐
│  IAM   │ │ Flight │ │   ML    │ │ Notification │
│Service │ │Service │ │ Service │ │   Service    │
└────────┘ └────────┘ └─────────┘ └──────────────┘
```

## 📊 Data Models

### Entity Relationship Diagram

```
┌─────────────────────┐
│       User          │
├─────────────────────┤
│ id (PK)             │
│ firebaseUid (UNIQUE)│
│ email (UNIQUE)      │
│ firstName           │
│ lastName            │
│ role (admin/user)   │
│ isActive            │
│ createdAt           │
│ updatedAt           │
└──────────┬──────────┘
           │
           │ 1:1
           │
┌──────────▼──────────┐
│   MilesSmilesMember │
├─────────────────────┤
│ id (PK)             │
│ userId (FK, UNIQUE) │
│ milesBalance        │
│ tierStatus          │
│ createdAt           │
│ updatedAt           │
└─────────────────────┘


┌─────────────────────┐
│      Flight         │
├─────────────────────┤
│ id (PK)             │
│ flightNumber        │
│ departure           │
│ arrival             │
│ departureTime       │
│ arrivalTime         │
│ capacity            │
│ bookedSeats         │
│ price               │
│ airline             │
│ aircraft            │
│ status              │
│ createdAt           │
│ updatedAt           │
└──────────┬──────────┘
           │
           │ 1:N
           │
┌──────────▼──────────┐
│      Booking        │
├─────────────────────┤
│ id (PK)             │
│ flightId (FK)       │
│ userId (FK)         │
│ numberOfSeats       │
│ totalPrice          │
│ milesUsed           │
│ milesEarned         │
│ passengerEmail      │
│ passengerName       │
│ passengerPhone      │
│ passengerAddress    │
│ status              │
│ bookingDate         │
│ createdAt           │
│ updatedAt           │
└─────────────────────┘
```

### Key Relationships
- **User ↔ MilesSmilesMember**: One-to-One relationship
- **Flight ↔ Booking**: One-to-Many (one flight can have multiple bookings)
- **User ↔ Booking**: One-to-Many (one user can have multiple bookings)

## 🎯 Design Decisions & Assumptions

### Authentication
- **Firebase + JWT Hybrid**: Firebase handles user credentials, JWT tokens for API authentication
- **Role-based Access**: Separate login portals for users and admins
- **Token Persistence**: Zustand with localStorage for persistent sessions

### Flight Search
- **Client-side Connection Logic**: Connecting flights calculated on frontend to reduce backend complexity
- **Layover Window**: 1-24 hour layover range for valid connections
- **Flexible Dates**: Optional ±1 day search implemented as multiple API calls
- **Date Filtering**: Backend filters by date; frontend handles partial searches

### Miles & Smiles Program
- **Earning Rate**: Fixed 10% of ticket price converted to miles
- **Usage**: Miles can cover partial or full ticket price
- **Member Creation**: Users can become members during booking (no pre-registration required)
- **Balance Updates**: Real-time balance updates after booking/cancellation

### Booking Flow
- **Multi-step Process**: Search → Select → Configure (seats, miles) → Confirm
- **Round-trip**: Two-step selection (outbound, then return flight)
- **Passenger Info**: Basic contact information collected per booking
- **Cancellation**: Simple cancellation with miles refund for members

### Caching Strategy
- **React Query**: 30s stale time, 60s garbage collection time
- **Invalidation**: Explicit invalidation after mutations (booking, cancellation)
- **Optimistic Updates**: Not implemented to ensure data consistency

## 🐛 Issues Encountered & Solutions

### 1. CORS Issues with Microservices
**Problem**: Frontend couldn't access backend services due to CORS restrictions  
**Solution**: Configured CORS middleware in API Gateway to allow Vercel domain

### 2. 401 Redirects During Profile Fetch
**Problem**: Fetching user profile before booking caused 401 errors and redirects for non-members  
**Solution**: Removed profile fetch from booking flow; handled member status directly in mutation

### 3. Connection Flight 400 Errors
**Problem**: Backend couldn't handle connection flight queries with date parameters  
**Solution**: Moved connection flight logic to frontend; fetch all flights and filter client-side

### 4. TypeScript Build Errors on Deployment
**Problem**: Unused imports and incorrect types causing Vercel build failures  
**Solution**: Cleaned up imports, added proper TypeScript types for React Query functions

### 5. Miles Balance Not Updating
**Problem**: User's miles balance not refreshing after booking  
**Solution**: Added explicit profile refetch in booking mutation success handler

### 6. Date Search Not Filtering
**Problem**: Flights not filtered by date when searching  
**Solution**: Backend date filtering with `DATE()` SQL function; frontend fallback for partial searches

### 7. Pagination State Issues
**Problem**: Booking pagination not maintaining state between navigations  
**Solution**: Local state management with proper page number tracking

### 8. Delete Crashes in Admin Panel
**Problem**: Flight deletion causing UI crashes without error messages  
**Solution**: Added comprehensive error handling and user feedback in delete mutation

### 9. Token Expiration Handling
**Problem**: 401 errors causing logout even for optional endpoints  
**Solution**: Axios interceptor with endpoint-specific logic (ignore 401 for Miles & Smiles)

### 10. Round-trip Navigation Issues
**Problem**: Round-trip bookings redirecting to home instead of showing confirmation  
**Solution**: Removed unnecessary async operations and streamlined booking flow

## 🔧 Environment Variables

### Frontend (.env)
```env
VITE_API_URL=https://gateway-882344695975.europe-west1.run.app
```

### Backend Services (.env example)
```env
# Database
DB_HOST=<postgres-host>
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=<password>
DB_NAME=airline_db

# Firebase
FIREBASE_PROJECT_ID=<project-id>
FIREBASE_PRIVATE_KEY=<private-key>
FIREBASE_CLIENT_EMAIL=<client-email>

# JWT
JWT_SECRET=<your-secret-key>
JWT_EXPIRES_IN=24h

# Service URLs
IAM_SERVICE_URL=http://iam-service:3001
FLIGHT_SERVICE_URL=http://flight-service:3002
ML_SERVICE_URL=http://ml-service:5001
NOTIFICATION_SERVICE_URL=http://notification-service:3004
```

## 📦 Installation & Development

### Prerequisites
- Node.js 18+
- PostgreSQL 14+
- Python 3.9+ (for ML service)
- Docker (optional)

### Frontend Setup
```bash
cd Airline-frontend
npm install
npm run dev  # Development server on port 3000
npm run build  # Production build
```

### Backend Setup
```bash
cd Airline-backend

# Start all services with Docker Compose
docker-compose up -d

# Or run individually
cd iam-service && npm install && npm run dev
cd flight-service && npm install && npm run dev
cd ml-service && pip install -r requirements.txt && python app.py
cd notification-service && npm install && npm run dev
cd gateway && npm install && npm run dev
```

## 🧪 Testing

### User Flow Testing
1. Register new user account
2. Search for flights (with/without dates)
3. Book one-way flight
4. Book round-trip with Miles & Smiles
5. View bookings with pagination
6. Cancel booking

### Admin Flow Testing
1. Login as admin
2. Add new flight with ML price prediction
3. Edit existing flight
4. Search and filter flights
5. View booking management

## 📝 Key Technical Highlights

- **Microservices Architecture**: Independently deployable services for scalability
- **ML Integration**: Real-time price prediction using trained scikit-learn models
- **Responsive Design**: Mobile-first approach with Tailwind CSS
- **Type Safety**: End-to-end TypeScript for frontend and backend
- **Caching Strategy**: Optimized data fetching with React Query
- **Error Handling**: Comprehensive error boundaries and user feedback
- **Authentication**: Secure JWT-based auth with Firebase integration

## 📄 License
This project is part of an academic assignment.

---

**Deployed on:**
- Frontend: Vercel
- Backend: Google Cloud Run
- Database: PostgreSQL (Cloud SQL)
- ML Model: Flask + scikit-learn
