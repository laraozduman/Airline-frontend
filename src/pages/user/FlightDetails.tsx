import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { flightService } from '../../services/flightService'
import { bookingService } from '../../services/bookingService'
import { Plane, MapPin, Calendar, Clock, DollarSign, Users, ArrowLeft, Ticket } from 'lucide-react'
import { format } from 'date-fns'

export default function FlightDetails() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  // Fetch flight details
  const { data: flight, isLoading } = useQuery({
    queryKey: ['flight', id],
    queryFn: () => flightService.getFlightById(id!),
    enabled: !!id,
  })

  // Book flight mutation
  const bookMutation = useMutation({
    mutationFn: () => bookingService.createBooking(id!, 1),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bookings'] })
      queryClient.invalidateQueries({ queryKey: ['my-bookings'] })
      alert('Flight booked successfully!')
      navigate('/my-bookings')
    },
    onError: (error: any) => {
      alert(error.response?.data?.message || 'Failed to book flight')
    },
  })

  const handleBookFlight = () => {
    if (confirm('Book this flight?')) {
      bookMutation.mutate()
    }
  }

  const formatDateTime = (dateString: string) => {
    try {
      return format(new Date(dateString), 'EEEE, MMMM dd, yyyy \'at\' HH:mm')
    } catch {
      return dateString
    }
  }

  const formatTime = (dateString: string) => {
    try {
      return format(new Date(dateString), 'HH:mm')
    } catch {
      return dateString
    }
  }

  const calculateDuration = (departure: string, arrival: string) => {
    try {
      const dep = new Date(departure)
      const arr = new Date(arrival)
      const diff = arr.getTime() - dep.getTime()
      const hours = Math.floor(diff / (1000 * 60 * 60))
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))
      return `${hours}h ${minutes}m`
    } catch {
      return 'N/A'
    }
  }

  if (isLoading) {
    return (
      <div className="text-center text-gray-500 py-12">Loading flight details...</div>
    )
  }

  if (!flight) {
    return (
      <div className="text-center py-12">
        <p className="text-lg text-gray-900 mb-4">Flight not found</p>
        <button
          onClick={() => navigate('/flights')}
          className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition"
        >
          Back to Search
        </button>
      </div>
    )
  }

  const seatsLeft = flight.capacity - (flight.bookedSeats || 0)
  const seatsPercentage = ((flight.bookedSeats || 0) / flight.capacity) * 100

  return (
    <div>
      {/* Header */}
      <div className="mb-6">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center space-x-2 text-gray-600 hover:text-gray-900 mb-4"
        >
          <ArrowLeft className="w-5 h-5" />
          <span>Back</span>
        </button>
        <h1 className="text-3xl font-bold text-gray-900">Flight Details</h1>
      </div>

      {/* Main Card */}
      <div className="bg-white rounded-lg shadow-lg overflow-hidden">
        {/* Flight Header */}
        <div className="bg-gradient-to-r from-blue-600 to-blue-700 p-6 text-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="w-16 h-16 bg-white bg-opacity-20 rounded-full flex items-center justify-center">
                <Plane className="w-8 h-8" />
              </div>
              <div>
                <h2 className="text-3xl font-bold">{flight.flightNumber}</h2>
                <p className="text-blue-100">{flight.airline || 'Airline'} • {flight.aircraft || 'Aircraft'}</p>
              </div>
            </div>
            <div className="text-right">
              <div className="text-4xl font-bold">${flight.price}</div>
              <p className="text-blue-100">per seat</p>
            </div>
          </div>
        </div>

        {/* Flight Route */}
        <div className="p-8">
          <div className="flex items-center justify-between mb-8">
            <div className="flex-1">
              <div className="flex items-center space-x-3 mb-2">
                <MapPin className="w-6 h-6 text-blue-600" />
                <span className="text-sm text-gray-500">Departure</span>
              </div>
              <h3 className="text-3xl font-bold text-gray-900">{flight.departure}</h3>
              <p className="text-lg text-gray-600 mt-1">{formatDateTime(flight.departureTime)}</p>
              <p className="text-sm text-gray-500 mt-1">{formatTime(flight.departureTime)}</p>
            </div>

            <div className="flex-shrink-0 px-8">
              <div className="flex flex-col items-center">
                <div className="w-24 h-1 bg-gray-300 rounded relative">
                  <div className="absolute right-0 top-1/2 transform translate-x-1/2 -translate-y-1/2">
                    <Plane className="w-6 h-6 text-blue-600 transform rotate-90" />
                  </div>
                </div>
                <p className="text-sm text-gray-500 mt-2">
                  {calculateDuration(flight.departureTime, flight.arrivalTime)}
                </p>
              </div>
            </div>

            <div className="flex-1 text-right">
              <div className="flex items-center justify-end space-x-3 mb-2">
                <span className="text-sm text-gray-500">Arrival</span>
                <MapPin className="w-6 h-6 text-blue-600" />
              </div>
              <h3 className="text-3xl font-bold text-gray-900">{flight.arrival}</h3>
              <p className="text-lg text-gray-600 mt-1">{formatDateTime(flight.arrivalTime)}</p>
              <p className="text-sm text-gray-500 mt-1">{formatTime(flight.arrivalTime)}</p>
            </div>
          </div>

          {/* Flight Information Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div className="bg-gray-50 rounded-lg p-6">
              <div className="flex items-center space-x-3 mb-2">
                <Users className="w-6 h-6 text-blue-600" />
                <span className="text-sm font-medium text-gray-600">Capacity</span>
              </div>
              <p className="text-2xl font-bold text-gray-900">{flight.capacity} seats</p>
              <p className="text-sm text-gray-500 mt-1">Total capacity</p>
            </div>

            <div className="bg-gray-50 rounded-lg p-6">
              <div className="flex items-center space-x-3 mb-2">
                <Ticket className="w-6 h-6 text-green-600" />
                <span className="text-sm font-medium text-gray-600">Available</span>
              </div>
              <p className="text-2xl font-bold text-gray-900">{seatsLeft} seats</p>
              <p className="text-sm text-gray-500 mt-1">Seats remaining</p>
            </div>

            <div className="bg-gray-50 rounded-lg p-6">
              <div className="flex items-center space-x-3 mb-2">
                <Clock className="w-6 h-6 text-purple-600" />
                <span className="text-sm font-medium text-gray-600">Status</span>
              </div>
              <p className="text-2xl font-bold text-gray-900 capitalize">{flight.status}</p>
              <p className="text-sm text-gray-500 mt-1">Flight status</p>
            </div>
          </div>

          {/* Availability Bar */}
          <div className="mb-8">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-gray-700">Seat Availability</span>
              <span className="text-sm text-gray-600">
                {flight.bookedSeats || 0} / {flight.capacity} booked
              </span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  seatsPercentage > 80 ? 'bg-red-600' : seatsPercentage > 50 ? 'bg-yellow-500' : 'bg-green-600'
                }`}
                style={{ width: `${seatsPercentage}%` }}
              />
            </div>
            <p className="text-xs text-gray-500 mt-1">
              {seatsPercentage > 80 ? 'Limited availability' : seatsPercentage > 50 ? 'Filling up fast' : 'Plenty of seats available'}
            </p>
          </div>

          {/* Booking Button */}
          <div className="flex items-center justify-between pt-6 border-t border-gray-200">
            <div>
              <p className="text-sm text-gray-600">Total Price (1 passenger)</p>
              <p className="text-3xl font-bold text-gray-900">${flight.price}</p>
            </div>
            <button
              onClick={handleBookFlight}
              disabled={bookMutation.isPending || seatsLeft === 0}
              className="px-8 py-4 bg-blue-600 hover:bg-blue-700 text-white text-lg font-semibold rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
            >
              {bookMutation.isPending ? (
                <span>Booking...</span>
              ) : seatsLeft === 0 ? (
                <span>Sold Out</span>
              ) : (
                <>
                  <Ticket className="w-5 h-5" />
                  <span>Book Now</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
