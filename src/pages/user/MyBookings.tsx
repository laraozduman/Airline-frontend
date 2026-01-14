import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { bookingService } from '../../services/bookingService'
import { Booking } from '../../types'
import { Plane, MapPin, Calendar, CreditCard, X, Ticket, ChevronLeft, ChevronRight } from 'lucide-react'
import { format } from 'date-fns'

export default function MyBookings() {
  const queryClient = useQueryClient()
  const [page, setPage] = useState(1)
  const [limit] = useState(5)
  const [cancelConfirm, setCancelConfirm] = useState<{ show: boolean; bookingId: string | null }>({ 
    show: false, 
    bookingId: null 
  })

  // Fetch user's bookings with pagination
  const { data, isLoading } = useQuery({
    queryKey: ['my-bookings', page, limit],
    queryFn: () => bookingService.getMyBookings(page, limit),
  })

  const bookings = data?.bookings || []
  const total = data?.total || 0
  const totalPages = data?.totalPages || 1

  // Cancel booking mutation
  const cancelMutation = useMutation({
    mutationFn: (bookingId: string) => bookingService.cancelBooking(bookingId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-bookings'] })
      queryClient.invalidateQueries({ queryKey: ['bookings'] })
      setCancelConfirm({ show: false, bookingId: null })
    },
    onError: (error: any) => {
      alert(error.response?.data?.message || 'Failed to cancel booking')
    },
  })

  const handleCancelClick = (bookingId: string) => {
    setCancelConfirm({ show: true, bookingId })
  }

  const confirmCancel = () => {
    if (cancelConfirm.bookingId) {
      cancelMutation.mutate(cancelConfirm.bookingId)
    }
  }

  const cancelCancel = () => {
    setCancelConfirm({ show: false, bookingId: null })
  }

  const formatDateTime = (dateString: string) => {
    try {
      return format(new Date(dateString), 'MMM dd, yyyy HH:mm')
    } catch {
      return dateString
    }
  }

  if (isLoading) {
    return (
      <div>
        <h1 className="text-3xl font-bold text-gray-900 mb-6">My Bookings</h1>
        <div className="text-center text-gray-500 py-12">Loading your bookings...</div>
      </div>
    )
  }

  return (
    <div>
      <h1 className="text-3xl font-bold text-gray-900 mb-6">My Bookings</h1>
      
      {bookings.length === 0 ? (
        <div className="bg-white rounded-lg shadow">
          <div className="p-6">
            <div className="text-center text-gray-500 py-12">
              <Ticket className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <p className="text-lg">You don't have any bookings yet</p>
              <p className="text-sm mt-2">Start by searching for flights</p>
              <a
                href="/flights"
                className="inline-block mt-4 px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition"
              >
                Search Flights
              </a>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <p className="text-gray-600">
            You have {bookings.length} {bookings.length === 1 ? 'booking' : 'bookings'}
          </p>
          {bookings.map((booking: Booking) => (
            <div key={booking.id || booking.bookingId} className="bg-white rounded-lg shadow hover:shadow-lg transition p-6">
              <div className="flex flex-col md:flex-row md:items-start md:justify-between">
                <div className="flex-1">
                  <div className="flex items-center space-x-3 mb-4">
                    <Plane className="w-6 h-6 text-blue-600" />
                    <h3 className="text-xl font-bold text-gray-900">
                      {booking.flight?.flightNumber || 'N/A'}
                    </h3>
                    <span className={`px-3 py-1 text-sm font-medium rounded-full ${
                      booking.status === 'confirmed' 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-gray-100 text-gray-800'
                    }`}>
                      {booking.status}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                    <div className="flex items-start space-x-3">
                      <MapPin className="w-5 h-5 text-gray-400 mt-1" />
                      <div>
                        <p className="text-sm text-gray-500">Departure</p>
                        <p className="text-lg font-semibold text-gray-900">
                          {booking.flight?.departure || 'N/A'}
                        </p>
                        <p className="text-sm text-gray-600">
                          {booking.flight?.departureTime ? formatDateTime(booking.flight.departureTime) : 'N/A'}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start space-x-3">
                      <MapPin className="w-5 h-5 text-gray-400 mt-1" />
                      <div>
                        <p className="text-sm text-gray-500">Arrival</p>
                        <p className="text-lg font-semibold text-gray-900">
                          {booking.flight?.arrival || 'N/A'}
                        </p>
                        <p className="text-sm text-gray-600">
                          {booking.flight?.arrivalTime ? formatDateTime(booking.flight.arrivalTime) : 'N/A'}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600">
                    <div className="flex items-center space-x-1">
                      <Calendar className="w-4 h-4" />
                      <span>Booked: {formatDateTime(booking.createdAt || booking.bookingDate)}</span>
                    </div>
                    <div className="flex items-center space-x-1">
                      <CreditCard className="w-4 h-4" />
                      <span>Booking ID: {(booking.id || booking.bookingId).slice(0, 8)}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 md:mt-0 md:ml-8 flex flex-col items-end space-y-2">
                  <div className="text-2xl font-bold text-gray-900">
                    ${booking.flight?.price || 0}
                  </div>
                  {booking.status === 'confirmed' && (
                    <button
                      onClick={() => handleCancelClick(booking.id || booking.bookingId)}
                      className="px-6 py-2 bg-red-600 hover:bg-red-700 text-white font-medium rounded-lg transition flex items-center space-x-2"
                    >
                      <X className="w-4 h-4" />
                      <span>Cancel Booking</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Cancel Confirmation Modal */}
      {cancelConfirm.show && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl p-6 max-w-md w-full mx-4">
            <div className="flex items-start space-x-4">
              <div className="flex-shrink-0">
                <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center">
                  <X className="w-6 h-6 text-red-600" />
                </div>
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Cancel Booking</h3>
                <p className="text-gray-600 mb-6">
                  Are you sure you want to cancel this booking? This action cannot be undone.
                </p>
                <div className="flex justify-end space-x-3">
                  <button
                    onClick={cancelCancel}
                    disabled={cancelMutation.isPending}
                    className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition"
                  >
                    Keep Booking
                  </button>
                  <button
                    onClick={confirmCancel}
                    disabled={cancelMutation.isPending}
                    className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition disabled:opacity-50"
                  >
                    {cancelMutation.isPending ? 'Canceling...' : 'Cancel Booking'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="mt-6 flex items-center justify-between bg-white rounded-lg shadow p-4">
          <div className="text-sm text-gray-600">
            Showing {bookings.length > 0 ? ((page - 1) * limit + 1) : 0} to {Math.min(page * limit, total)} of {total} bookings
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
              className="px-3 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-1"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Previous</span>
            </button>
            <div className="flex items-center space-x-1">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(pageNum => (
                <button
                  key={pageNum}
                  onClick={() => setPage(pageNum)}
                  className={`w-10 h-10 rounded-lg font-medium transition ${
                    pageNum === page
                      ? 'bg-blue-600 text-white'
                      : 'border border-gray-300 text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  {pageNum}
                </button>
              ))}
            </div>
            <button
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="px-3 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-1"
            >
              <span>Next</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
