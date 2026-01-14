import { useQuery } from '@tanstack/react-query'
import { bookingService } from '../../services/bookingService'
import { authService } from '../../services/authService'
import { Booking } from '../../types'
import { Calendar, DollarSign, Plane, Award } from 'lucide-react'
import { useAuthStore } from '../../store/authStore'
import { useEffect } from 'react'

export default function UserDashboard() {
  const { user, updateUser } = useAuthStore()
  
  // Fetch user's bookings (unpaginated for dashboard)
  const { data: bookings = [], isLoading } = useQuery<Booking[]>({
    queryKey: ['my-bookings-dashboard'],
    queryFn: async () => {
      // For dashboard, get first 100 bookings
      const result = await bookingService.getMyBookings(1, 100)
      return result.bookings
    },
  })

  // Fetch updated user profile on mount
  useEffect(() => {
    const fetchUserProfile = async () => {
      if (user) {
        try {
          const memberData = await authService.getUserProfile(user.userId)
          updateUser({ ...user, smilesPoints: memberData.milesBalance })
        } catch (error) {
          console.log('Could not fetch miles balance:', error)
        }
      }
    }
    fetchUserProfile()
  }, [])

  // Calculate statistics
  const totalBookings = bookings.length
  const upcomingFlights = bookings.filter((booking: Booking) => {
    if (!booking.flight?.departureTime) return false
    return new Date(booking.flight.departureTime) > new Date() && booking.status === 'confirmed'
  }).length
  const totalSpent = bookings.reduce((sum: number, booking: Booking) => {
    return sum + (booking.flight?.price || 0)
  }, 0)

  return (
    <div>
      <h1 className="text-3xl font-bold text-gray-900 mb-6">Dashboard</h1>
      
      {isLoading ? (
        <div className="text-center text-gray-500 py-12">Loading your dashboard...</div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-gray-500 text-sm font-medium">Total Bookings</h3>
                  <p className="text-3xl font-bold text-gray-900 mt-2">{totalBookings}</p>
                </div>
                <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center">
                  <Calendar className="w-6 h-6 text-blue-600" />
                </div>
              </div>
            </div>
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-gray-500 text-sm font-medium">Upcoming Flights</h3>
                  <p className="text-3xl font-bold text-gray-900 mt-2">{upcomingFlights}</p>
                </div>
                <div className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center">
                  <Plane className="w-6 h-6 text-green-600" />
                </div>
              </div>
            </div>
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-gray-500 text-sm font-medium">Total Spent</h3>
                  <p className="text-3xl font-bold text-gray-900 mt-2">${totalSpent.toFixed(2)}</p>
                </div>
                <div className="w-12 h-12 rounded-full bg-purple-100 flex items-center justify-center">
                  <DollarSign className="w-6 h-6 text-purple-600" />
                </div>
              </div>
            </div>
            {user?.smilesPoints !== undefined && (
              <div className="bg-gradient-to-br from-yellow-50 to-yellow-100 rounded-lg shadow p-6 border-2 border-yellow-200">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-yellow-700 text-sm font-medium">Miles & Smiles</h3>
                    <p className="text-3xl font-bold text-yellow-900 mt-2">{user.smilesPoints?.toLocaleString() || 0}</p>
                    <p className="text-xs text-yellow-600 mt-1">Available Miles</p>
                  </div>
                  <div className="w-12 h-12 rounded-full bg-yellow-200 flex items-center justify-center">
                    <Award className="w-6 h-6 text-yellow-700" />
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="bg-white rounded-lg shadow">
            <div className="p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Quick Actions</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <a 
                  href="/flights" 
                  className="p-6 border-2 border-dashed border-gray-300 rounded-lg hover:border-blue-500 hover:bg-blue-50 transition group"
                >
                  <div className="flex items-center space-x-4">
                    <div className="w-12 h-12 rounded-full bg-blue-100 group-hover:bg-blue-200 flex items-center justify-center transition">
                      <Plane className="w-6 h-6 text-blue-600" />
                    </div>
                    <div>
                      <p className="font-semibold text-gray-900">Search Flights</p>
                      <p className="text-sm text-gray-500 mt-1">Find your next destination</p>
                    </div>
                  </div>
                </a>
                <a 
                  href="/my-bookings" 
                  className="p-6 border-2 border-dashed border-gray-300 rounded-lg hover:border-blue-500 hover:bg-blue-50 transition group"
                >
                  <div className="flex items-center space-x-4">
                    <div className="w-12 h-12 rounded-full bg-green-100 group-hover:bg-green-200 flex items-center justify-center transition">
                      <Calendar className="w-6 h-6 text-green-600" />
                    </div>
                    <div>
                      <p className="font-semibold text-gray-900">View Bookings</p>
                      <p className="text-sm text-gray-500 mt-1">Manage your reservations</p>
                    </div>
                  </div>
                </a>
              </div>
            </div>
          </div>

          {/* Recent Bookings */}
          {bookings.length > 0 && (
            <div className="bg-white rounded-lg shadow mt-6">
              <div className="p-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-4">Recent Bookings</h2>
                <div className="space-y-3">
                  {bookings.slice(0, 5).map((booking: Booking) => (
                    <div key={booking.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition">
                      <div className="flex items-center space-x-4">
                        <Plane className="w-5 h-5 text-gray-400" />
                        <div>
                          <p className="font-medium text-gray-900">{booking.flight?.flightNumber || 'N/A'}</p>
                          <p className="text-sm text-gray-600">
                            {booking.flight?.departure} → {booking.flight?.arrival}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-gray-900">${booking.flight?.price || 0}</p>
                        <span className={`text-xs px-2 py-1 rounded-full ${
                          booking.status === 'confirmed' 
                            ? 'bg-green-100 text-green-800' 
                            : 'bg-gray-100 text-gray-800'
                        }`}>
                          {booking.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
