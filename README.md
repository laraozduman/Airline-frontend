# Airline Frontend - React Web Application

A modern React + TypeScript web application for an airline booking system with separate interfaces for users and administrators.

## 🚀 Features

### User Features
- ✈️ Search and book flights
- 📅 View booking history
- 🔐 Secure authentication
- 📱 Responsive design

### Admin Features
- ✏️ Flight management (CRUD operations)
- 📊 Booking management
- 📈 Dashboard analytics
- 👥 User management

## 🛠️ Tech Stack

- **React 18** - UI library
- **TypeScript** - Type safety
- **Vite** - Build tool
- **React Router** - Navigation
- **TailwindCSS** - Styling
- **Zustand** - State management
- **React Query** - Data fetching
- **Axios** - HTTP client
- **Lucide React** - Icons

## 📦 Installation

1. Install dependencies:
```bash
cd Airline-frontend
npm install
```

2. Create environment file:
```bash
cp .env.example .env
```

3. Update the `.env` file with your backend API URL:
```
VITE_API_URL=http://localhost:8080
```

## 🚀 Development

Start the development server:
```bash
npm run dev
```

The app will run on `http://localhost:3000`

## 🏗️ Build

Build for production:
```bash
npm run build
```

Preview production build:
```bash
npm run preview
```

## 📁 Project Structure

```
src/
├── layouts/          # Page layouts
│   ├── UserLayout.tsx
│   └── AdminLayout.tsx
├── pages/           # Page components
│   ├── auth/        # Authentication pages
│   ├── user/        # User pages
│   └── admin/       # Admin pages
├── services/        # API services
│   ├── authService.ts
│   ├── flightService.ts
│   └── bookingService.ts
├── store/           # State management
│   └── authStore.ts
├── types/           # TypeScript types
│   └── index.ts
├── lib/             # Utilities
│   └── axios.ts
├── App.tsx          # Main app component
├── main.tsx         # Entry point
└── index.css        # Global styles
```

## 🔐 Authentication

The app uses JWT token-based authentication:
- Tokens are stored in localStorage via Zustand persist
- Automatic token refresh on API calls
- Role-based routing (user/admin)

## 🎨 Styling

- **TailwindCSS** for utility-first styling
- Custom color palette with primary blue theme
- Responsive design for mobile, tablet, and desktop

## 🌐 API Integration

The frontend connects to the backend API gateway at `http://localhost:8080`:
- `/v1/auth/*` - Authentication endpoints
- `/v1/flights/*` - Flight management
- `/v1/bookings/*` - Booking management

## 👥 Default Credentials

For testing:
- **Admin**: admin@airlines.com / admin123
- **User**: Create via registration

## 📝 Next Steps

1. ✅ Install dependencies: `npm install`
2. ✅ Configure environment variables
3. ✅ Start development server: `npm run dev`
4. 🔄 Implement flight search functionality
5. 🔄 Add booking creation flow
6. 🔄 Build admin CRUD operations
7. 🔄 Add form validations
8. 🔄 Implement loading states
9. 🔄 Add error boundaries
10. 🔄 Write tests

## 🤝 Contributing

This is part of a fullstack airline management system. The backend is in the `Airline-backend` folder.
