import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'
import { Plane, Home, Search, Calendar, LogOut, Ticket } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { authService } from '../services/authService'

export default function UserLayout() {
  const location = useLocation()
  const navigate = useNavigate()
  const { user, logout, updateUser } = useAuthStore()
  const hasFetchedMiles = useRef(false)

  // Fetch miles balance only once on mount
  useEffect(() => {
    // Temporarily disabled to prevent rate limiting
    // const fetchMilesBalance = async () => {
    //   if (!user || hasFetchedMiles.current) return
    //   
    //   hasFetchedMiles.current = true
    //   try {
    //     const memberData = await authService.getUserProfile(user.userId)
    //     console.log('Fetched miles on layout mount:', memberData.milesBalance)
    //     updateUser({ ...user, smilesPoints: memberData.milesBalance })
    //   } catch (error: any) {
    //     console.log('Could not fetch miles:', error?.response?.status, error?.message)
    //     // Set miles to 0 if user is not a member or any error occurs
    //     updateUser({ ...user, smilesPoints: 0 })
    //   }
    // }
    // 
    // // Run async but don't block rendering
    // fetchMilesBalance().catch(err => console.error('Miles fetch error:', err))
  }, []) // Only run once on mount

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const navigation = [
    { name: 'Dashboard', href: '/dashboard', icon: Home },
    { name: 'Search Flights', href: '/flights', icon: Search },
    { name: 'My Bookings', href: '/my-bookings', icon: Ticket },
  ]

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-3">
              <div className="bg-blue-600 p-2 rounded-lg">
                <Plane className="w-6 h-6 text-white" />
              </div>
              <span className="text-xl font-bold text-gray-900">Turkish Airlines</span>
            </div>

            <div className="flex items-center space-x-4">
              <span className="text-sm text-gray-700">
                Welcome, <span className="font-medium">{user?.firstName || user?.email}</span>
              </span>
              <button
                onClick={handleLogout}
                className="flex items-center space-x-2 px-4 py-2 text-sm text-gray-700 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition"
              >
                <LogOut className="w-4 h-4" />
                <span>Logout</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Navigation */}
      <nav className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex space-x-8">
            {navigation.map((item) => {
              const Icon = item.icon
              const isActive = location.pathname === item.href
              return (
                <Link
                  key={item.name}
                  to={item.href}
                  className={`flex items-center space-x-2 px-3 py-4 border-b-2 text-sm font-medium transition ${
                    isActive
                      ? 'border-blue-600 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.name}</span>
                </Link>
              )
            })}
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Outlet />
      </main>
    </div>
  )
}
