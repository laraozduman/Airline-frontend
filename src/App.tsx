import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore } from './store/authStore'
import LoginPage from './pages/auth/LoginPage'
import AdminLoginPage from './pages/auth/AdminLoginPage'
import RegisterPage from './pages/auth/RegisterPage'
import AdminRegisterPage from './pages/auth/AdminRegisterPage'
import UserLayout from './layouts/UserLayout'
import AdminLayout from './layouts/AdminLayout'
import FlightSearch from './pages/user/FlightSearch'
import FlightDetails from './pages/user/FlightDetails'
import MyBookings from './pages/user/MyBookings'
import UserDashboard from './pages/user/UserDashboard'
import AdminDashboard from './pages/admin/AdminDashboard'
import FlightManagement from './pages/admin/FlightManagement'

interface ProtectedRouteProps {
  children: React.ReactNode
  requiredRole?: string
}

function App() {
  const { user, isAuthenticated } = useAuthStore()

  // Protected route wrapper
  const ProtectedRoute = ({ children, requiredRole }: ProtectedRouteProps) => {
    if (!isAuthenticated) {
      // Redirect to appropriate login based on required role
      return <Navigate to={requiredRole === 'admin' ? '/admin/login' : '/login'} replace />
    }
    
    if (requiredRole && user?.role !== requiredRole) {
      // Redirect to appropriate area based on actual role
      return <Navigate to={user?.role === 'admin' ? '/admin' : '/flights'} replace />
    }

    return <>{children}</>
  }

  return (
    <Routes>
      {/* Public routes */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/admin/login" element={<AdminLoginPage />} />
      <Route path="/admin/register" element={<AdminRegisterPage />} />

      {/* User routes */}
      <Route
        path="/*"
        element={
          <ProtectedRoute requiredRole="user">
            <UserLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<UserDashboard />} />
        <Route path="flights" element={<FlightSearch />} />
        <Route path="flight/:id" element={<FlightDetails />} />
        <Route path="my-bookings" element={<MyBookings />} />
      </Route>

      {/* Admin routes */}
      <Route
        path="/admin/*"
        element={
          <ProtectedRoute requiredRole="admin">
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<AdminDashboard />} />
        <Route path="flights" element={<FlightManagement />} />
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  )
}

export default App
