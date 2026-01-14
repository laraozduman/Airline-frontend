import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { flightService } from '../../services/flightService'
import { bookingService } from '../../services/bookingService'
import { authService } from '../../services/authService'
import { Flight } from '../../types'
import { Search, Plane, Clock, MapPin, DollarSign, ArrowLeftRight, X, Users, Ticket, Award, Calendar } from 'lucide-react'
import { format } from 'date-fns'
import { useAuthStore } from '../../store/authStore'

export default function FlightSearch() {
  const queryClient = useQueryClient()
  const { user, updateUser } = useAuthStore()
  const [tripType, setTripType] = useState<'one-way' | 'round-trip'>('one-way')
  const [searchParams, setSearchParams] = useState({
    departure: '',
    arrival: '',
    departureDate: '',
    returnDate: '',
  })
  const [hasSearched, setHasSearched] = useState(false)
  const [selectedOutbound, setSelectedOutbound] = useState<Flight | null>(null)
  const [detailsFlight, setDetailsFlight] = useState<Flight | null>(null)
  const [bookingModal, setBookingModal] = useState<{ show: boolean; flight: Flight | null; isRoundTrip: boolean; returnFlight?: Flight | null }>({ 
    show: false, 
    flight: null, 
    isRoundTrip: false,
    returnFlight: null 
  })
  const [numberOfSeats, setNumberOfSeats] = useState(1)
  const [useSmiles, setUseSmiles] = useState(false)
  const [smilesAmount, setSmilesAmount] = useState(0)
  const [becomeMember, setBecomeMember] = useState(false)
  const [flexibleDates, setFlexibleDates] = useState(false)
  const [directFlightsOnly, setDirectFlightsOnly] = useState(false)

  // Fetch outbound flights (direct + connections)
  const { data: outboundFlights = [], isLoading: isLoadingOutbound, refetch: refetchOutbound } = useQuery({
    queryKey: ['outbound-flights', searchParams.departure, searchParams.arrival, searchParams.departureDate, flexibleDates, directFlightsOnly],
    queryFn: async () => {
      let allResults: any[] = []
      
      // If we have both departure and arrival, use the search API
      if (searchParams.departure && searchParams.arrival) {
        // If flexible dates, search for day before, current day, and day after
        if (flexibleDates && searchParams.departureDate) {
          const date = new Date(searchParams.departureDate)
          const dayBefore = new Date(date)
          dayBefore.setDate(date.getDate() - 1)
          const dayAfter = new Date(date)
          dayAfter.setDate(date.getDate() + 1)
          
          const dates = [
            dayBefore.toISOString().split('T')[0],
            searchParams.departureDate,
            dayAfter.toISOString().split('T')[0]
          ]
          
          for (const dateStr of dates) {
            const directFlights = await flightService.searchFlights({
              departure: searchParams.departure,
              arrival: searchParams.arrival,
              dateFrom: dateStr,
            })
            allResults.push(...directFlights)
          }
        } else {
          // Search for direct flights
          const directFlights = await flightService.searchFlights({
            departure: searchParams.departure,
            arrival: searchParams.arrival,
            dateFrom: searchParams.departureDate || undefined,
          })
          allResults = directFlights
        }
        
        console.log('Direct flights found:', allResults.length)
        
        // If not direct flights only, also search for connecting flights
        if (!directFlightsOnly) {
          const connectingFlights = await flightService.findConnectingFlights({
            departure: searchParams.departure,
            arrival: searchParams.arrival,
            dateFrom: searchParams.departureDate || undefined,
          })
          console.log('Connecting flights found:', connectingFlights.length)
          
          allResults = [...allResults, ...connectingFlights]
        }
      } else {
        // If departure or arrival is missing, get all flights and filter by date on frontend
        const allFlights = await flightService.getAllFlights()
        console.log('Fetched all flights:', allFlights.length)
        
        // Filter by date if provided
        if (searchParams.departureDate) {
          const targetDates: string[] = []
          
          if (flexibleDates) {
            const date = new Date(searchParams.departureDate)
            const dayBefore = new Date(date)
            dayBefore.setDate(date.getDate() - 1)
            const dayAfter = new Date(date)
            dayAfter.setDate(date.getDate() + 1)
            
            targetDates.push(
              dayBefore.toISOString().split('T')[0],
              searchParams.departureDate,
              dayAfter.toISOString().split('T')[0]
            )
          } else {
            targetDates.push(searchParams.departureDate)
          }
          
          allResults = allFlights.filter(flight => {
            const flightDate = new Date(flight.departureTime).toISOString().split('T')[0]
            const matchesDate = targetDates.includes(flightDate)
            const matchesDeparture = !searchParams.departure || flight.departure.toLowerCase().includes(searchParams.departure.toLowerCase())
            const matchesArrival = !searchParams.arrival || flight.arrival.toLowerCase().includes(searchParams.arrival.toLowerCase())
            return matchesDate && matchesDeparture && matchesArrival
          })
          console.log('Filtered flights by date:', allResults.length)
        } else {
          // No date filter, just filter by departure/arrival if provided
          allResults = allFlights.filter(flight => {
            const matchesDeparture = !searchParams.departure || flight.departure.toLowerCase().includes(searchParams.departure.toLowerCase())
            const matchesArrival = !searchParams.arrival || flight.arrival.toLowerCase().includes(searchParams.arrival.toLowerCase())
            return matchesDeparture && matchesArrival
          })
        }
      }
      
      return allResults
    },
    enabled: hasSearched,
    staleTime: 30000, // Consider data stale after 30 seconds
    gcTime: 60000, // Keep in cache for 1 minute
  })

  // Fetch return flights (only for round-trip)
  const { data: returnFlights = [], isLoading: isLoadingReturn } = useQuery({
    queryKey: ['return-flights', selectedOutbound?.arrival, selectedOutbound?.departure, searchParams.returnDate],
    queryFn: () => {
      if (!selectedOutbound) return []
      console.log('Fetching return flights:', {
        departure: selectedOutbound.arrival,
        arrival: selectedOutbound.departure,
        dateFrom: searchParams.returnDate
      })
      return flightService.searchFlights({
        departure: selectedOutbound.arrival,
        arrival: selectedOutbound.departure,
        dateFrom: searchParams.returnDate || undefined,
      })
    },
    enabled: hasSearched && tripType === 'round-trip' && !!selectedOutbound,
    staleTime: 30000, // Consider data stale after 30 seconds
    gcTime: 60000, // Keep in cache for 1 minute
  })

  // Book flight mutation
  const bookMutation = useMutation({
    mutationFn: async (data: { flightIds: string[], seats: number, useSmiles: boolean, smilesAmount: number, becomeMember: boolean }) => {
      console.log('Booking flights:', data.flightIds, 'with data:', data)
      // Book all flights with specified number of seats
      for (const id of data.flightIds) {
        console.log('Booking flight:', id)
        await bookingService.createBooking(
          id, 
          data.seats, 
          data.useSmiles, 
          data.smilesAmount,
          data.becomeMember,
          {
            email: user?.email || 'user@example.com',
            name: `${user?.firstName || ''} ${user?.lastName || ''}`.trim() || 'Passenger',
            phoneNumber: '+1234567890',
            address: '123 Main St'
          }
        )
        console.log('Successfully booked flight:', id)
      }
    },
    onSuccess: async () => {
      console.log('All flights booked successfully')
      // Refresh all flight queries to update capacity
      queryClient.invalidateQueries({ queryKey: ['outbound-flights'] })
      queryClient.invalidateQueries({ queryKey: ['return-flights'] })
      queryClient.invalidateQueries({ queryKey: ['bookings'] })
      queryClient.invalidateQueries({ queryKey: ['my-bookings'] })
      
      // Fetch updated user profile to get new smiles points
      if (user) {
        try {
          const memberData = await authService.getUserProfile(user.userId)
          console.log('Updated member data:', memberData)
          updateUser({ ...user, smilesPoints: memberData.milesBalance })
        } catch (error) {
          console.log('Could not refresh miles balance:', error)
        }
      }
      
      setSelectedOutbound(null)
      setBookingModal({ show: false, flight: null, isRoundTrip: false, returnFlight: null })
      setNumberOfSeats(1)
      setUseSmiles(false)
      setSmilesAmount(0)
      setBecomeMember(false)
      alert(bookingModal.isRoundTrip ? 'Round-trip booked successfully!' : 'Flight booked successfully!')
    },
    onError: (error: any) => {
      console.error('Booking error:', error)
      console.error('Error response:', error.response)
      alert(error.response?.data?.message || error.message || 'Failed to book flight')
    },
  })

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    setHasSearched(true)
    setSelectedOutbound(null)
  }

  const handleBookOneWay = async (flight: Flight) => {
    console.log('handleBookOneWay called with flight:', flight.id)
    console.log('Opening booking modal...')
    setBookingModal({ show: true, flight, isRoundTrip: false, returnFlight: null })
    setNumberOfSeats(1)
    setUseSmiles(false)
    setSmilesAmount(0)
    setBecomeMember(false)
    console.log('Booking modal state set')
  }

  const handleSelectOutbound = (flight: Flight) => {
    setSelectedOutbound(flight)
  }

  const handleBookRoundTrip = async (returnFlight: Flight) => {
    if (selectedOutbound) {
      console.log('handleBookRoundTrip called with return flight:', returnFlight.id)
      console.log('Opening booking modal...')
      setBookingModal({ show: true, flight: selectedOutbound, isRoundTrip: true, returnFlight })
      setNumberOfSeats(1)
      setUseSmiles(false)
      setSmilesAmount(0)
      setBecomeMember(false)
      console.log('Booking modal state set')
    }
  }

  const confirmBooking = () => {
    const { flight, isRoundTrip, returnFlight } = bookingModal
    if (!flight) return

    let flightIds: string[] = []
    
    // Handle connection flights - book both legs
    if ((flight as any).isConnection && (flight as any).legs) {
      flightIds = (flight as any).legs.map((leg: Flight) => leg.id)
    } else {
      flightIds = [flight.id]
    }
    
    // Add return flight if round trip
    if (isRoundTrip && returnFlight) {
      if ((returnFlight as any).isConnection && (returnFlight as any).legs) {
        flightIds.push(...(returnFlight as any).legs.map((leg: Flight) => leg.id))
      } else {
        flightIds.push(returnFlight.id)
      }
    }
    
    console.log('Booking flight IDs:', flightIds)
    bookMutation.mutate({ flightIds, seats: numberOfSeats, useSmiles, smilesAmount, becomeMember })
  }

  const cancelBooking = () => {
    setBookingModal({ show: false, flight: null, isRoundTrip: false, returnFlight: null })
    setNumberOfSeats(1)
    setUseSmiles(false)
    setSmilesAmount(0)
    setBecomeMember(false)
  }

  const formatDateTime = (dateString: string) => {
    try {
      return format(new Date(dateString), 'MMM dd, yyyy HH:mm')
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

  const handleShowDetails = (flight: Flight) => {
    setDetailsFlight(flight)
  }

  const handleCloseDetails = () => {
    setDetailsFlight(null)
  }

  return (
    <div>
      <h1 className="text-3xl font-bold text-gray-900 mb-6">Search Flights</h1>
      
      {/* Search Form */}
      <form onSubmit={handleSearch} className="bg-white rounded-lg shadow p-6 mb-8">
        {/* Trip Type Toggle */}
        <div className="mb-6">
          <div className="inline-flex rounded-lg border border-gray-300 p-1">
            <button
              type="button"
              onClick={() => setTripType('one-way')}
              className={`px-4 py-2 rounded-md text-sm font-medium transition ${
                tripType === 'one-way'
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              One Way
            </button>
            <button
              type="button"
              onClick={() => setTripType('round-trip')}
              className={`px-4 py-2 rounded-md text-sm font-medium transition flex items-center space-x-2 ${
                tripType === 'round-trip'
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <ArrowLeftRight className="w-4 h-4" />
              <span>Round Trip</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Departure
            </label>
            <input
              type="text"
              placeholder="e.g., IST, JFK"
              value={searchParams.departure}
              onChange={(e) => setSearchParams({ ...searchParams, departure: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Arrival
            </label>
            <input
              type="text"
              placeholder="e.g., LAX, LHR"
              value={searchParams.arrival}
              onChange={(e) => setSearchParams({ ...searchParams, arrival: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Departure Date
            </label>
            <input
              type="date"
              value={searchParams.departureDate}
              onChange={(e) => setSearchParams({ ...searchParams, departureDate: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          {tripType === 'round-trip' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Return Date
              </label>
              <input
                type="date"
                value={searchParams.returnDate}
                onChange={(e) => setSearchParams({ ...searchParams, returnDate: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          )}
        </div>
        
        {/* Filter Options */}
        <div className="flex flex-wrap gap-3 mt-4">
          <button
            type="button"
            onClick={() => setFlexibleDates(!flexibleDates)}
            className={`px-4 py-2 rounded-lg font-medium transition flex items-center space-x-2 ${
              flexibleDates
                ? 'bg-green-100 text-green-700 border-2 border-green-600'
                : 'bg-gray-100 text-gray-700 border-2 border-gray-300 hover:bg-gray-200'
            }`}
          >
            <Calendar className="w-4 h-4" />
            <span>Flexible Dates (±1 day)</span>
          </button>
          <button
            type="button"
            onClick={() => setDirectFlightsOnly(!directFlightsOnly)}
            className={`px-4 py-2 rounded-lg font-medium transition flex items-center space-x-2 ${
              directFlightsOnly
                ? 'bg-green-100 text-green-700 border-2 border-green-600'
                : 'bg-gray-100 text-gray-700 border-2 border-gray-300 hover:bg-gray-200'
            }`}
          >
            <Plane className="w-4 h-4" />
            <span>Direct Flights Only</span>
          </button>
        </div>
        
        <div className="flex gap-3 mt-4">
          <button
            type="submit"
            className="flex-1 md:flex-initial px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition flex items-center justify-center space-x-2"
          >
            <Search className="w-4 h-4" />
            <span>Search Flights</span>
          </button>
          {hasSearched && (
            <button
              type="button"
              onClick={() => {
                refetchOutbound()
                queryClient.invalidateQueries({ queryKey: ['return-flights'] })
              }}
              className="px-6 py-2 border border-gray-300 hover:bg-gray-50 text-gray-700 font-medium rounded-lg transition flex items-center justify-center space-x-2"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              <span>Refresh</span>
            </button>
          )}
        </div>
      </form>

      {/* Results */}
      {isLoadingOutbound ? (
        <div className="text-center text-gray-500 py-12">Loading flights...</div>
      ) : !hasSearched ? (
        <div className="text-center text-gray-500 py-12">
          Enter search criteria to find available flights
        </div>
      ) : (
        <>
          {/* Outbound Flights */}
          <div className="mb-8">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">
              {tripType === 'round-trip' ? 'Select Outbound Flight' : 'Available Flights'}
              {outboundFlights.length > 0 && (
                <span className="text-gray-500 text-base font-normal ml-2">
                  ({outboundFlights.length} {outboundFlights.length === 1 ? 'flight' : 'flights'})
                </span>
              )}
            </h2>
            
            {outboundFlights.length === 0 ? (
              <div className="text-center text-gray-500 py-12 bg-white rounded-lg shadow">
                <p className="text-lg">No flights found</p>
                <p className="text-sm mt-2">Try adjusting your search criteria or enable Flexible Dates</p>
              </div>
            ) : (
              <div className="space-y-4">
                {outboundFlights.map((flight: any, index: number) => {
                  const isConnection = flight.isConnection
                  const flightId = isConnection ? `connection-${index}` : flight.id
                  const isSelected = isConnection 
                    ? selectedOutbound?.id === flightId
                    : selectedOutbound?.id === flight.id
                  
                  return (
                  <div 
                    key={flightId} 
                    className={`bg-white rounded-lg shadow hover:shadow-lg transition p-6 ${
                      isSelected ? 'ring-2 ring-blue-600' : ''
                    }`}
                  >
                    {isConnection ? (
                      // Connection Flight Display
                      <div>
                        <div className="flex items-center space-x-2 mb-4 text-orange-600">
                          <Plane className="w-5 h-5" />
                          <span className="font-semibold">Connection Flight</span>
                          <span className="px-2 py-1 bg-orange-100 text-orange-800 text-xs font-medium rounded-full">
                            1 Stop
                          </span>
                        </div>
                        
                        {flight.legs.map((leg: Flight, legIndex: number) => (
                          <div key={leg.id} className="mb-4 pb-4 border-b last:border-b-0 last:pb-0">
                            <div className="flex items-center space-x-2 mb-2">
                              <span className="text-sm font-medium text-gray-600">
                                Leg {legIndex + 1}: {leg.flightNumber}
                              </span>
                              <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs font-medium rounded-full">
                                {leg.aircraft || 'N/A'}
                              </span>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                              <div className="flex items-start space-x-2">
                                <MapPin className="w-4 h-4 text-gray-400 mt-1" />
                                <div>
                                  <p className="text-xs text-gray-500">Departure</p>
                                  <p className="font-semibold text-gray-900">{leg.departure}</p>
                                  <p className="text-xs text-gray-600">{formatDateTime(leg.departureTime)}</p>
                                </div>
                              </div>
                              <div className="flex items-start space-x-2">
                                <MapPin className="w-4 h-4 text-gray-400 mt-1" />
                                <div>
                                  <p className="text-xs text-gray-500">Arrival</p>
                                  <p className="font-semibold text-gray-900">{leg.arrival}</p>
                                  <p className="text-xs text-gray-600">{formatDateTime(leg.arrivalTime)}</p>
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                        
                        <div className="flex items-center justify-between mt-4 pt-4 border-t">
                          <div className="space-y-1 text-sm text-gray-600">
                            <div className="flex items-center space-x-2">
                              <Clock className="w-4 h-4" />
                              <span>Total Duration: {flight.totalDuration}</span>
                            </div>
                            <div className="flex items-center space-x-2">
                              <MapPin className="w-4 h-4" />
                              <span>Layover in {flight.connectionAirport}: {flight.layoverTime}</span>
                            </div>
                          </div>
                          <div className="flex flex-col items-end space-y-2">
                            <div className="flex items-center space-x-2 text-2xl font-bold text-gray-900">
                              <DollarSign className="w-6 h-6 text-green-600" />
                              <span>${flight.totalPrice}</span>
                            </div>
                            {tripType === 'one-way' ? (
                              <button
                                onClick={() => {
                                  // Store connection as special flight object
                                  const connectionFlight = {
                                    ...flight.legs[0],
                                    id: flightId,
                                    price: flight.totalPrice,
                                    isConnection: true,
                                    legs: flight.legs
                                  }
                                  handleBookOneWay(connectionFlight)
                                }}
                                disabled={bookMutation.isPending}
                                className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition disabled:opacity-50"
                              >
                                {bookMutation.isPending ? 'Booking...' : 'Book Connection'}
                              </button>
                            ) : (
                              <button
                                onClick={() => {
                                  const connectionFlight = {
                                    ...flight.legs[0],
                                    id: flightId,
                                    price: flight.totalPrice,
                                    isConnection: true,
                                    legs: flight.legs
                                  }
                                  handleSelectOutbound(connectionFlight)
                                }}
                                className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition"
                              >
                                {isSelected ? 'Selected' : 'Select Outbound'}
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    ) : (
                      // Direct Flight Display
                    <div className="flex flex-col md:flex-row md:items-center md:justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-3 mb-4">
                          <Plane className="w-6 h-6 text-blue-600" />
                          <button
                            onClick={() => handleShowDetails(flight)}
                            className="text-xl font-bold text-gray-900 hover:text-blue-600 transition underline-offset-4 hover:underline"
                          >
                            {flight.flightNumber}
                          </button>
                          <span className="px-3 py-1 bg-blue-100 text-blue-800 text-sm font-medium rounded-full">
                            {flight.aircraft || 'N/A'}
                          </span>
                          {selectedOutbound?.id === flight.id && (
                            <span className="px-3 py-1 bg-green-100 text-green-800 text-sm font-medium rounded-full">
                              Selected
                            </span>
                          )}
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                          <div className="flex items-start space-x-3">
                            <MapPin className="w-5 h-5 text-gray-400 mt-1" />
                            <div>
                              <p className="text-sm text-gray-500">Departure</p>
                              <p className="text-lg font-semibold text-gray-900">{flight.departure}</p>
                              <p className="text-sm text-gray-600">{formatDateTime(flight.departureTime)}</p>
                            </div>
                          </div>
                          <div className="flex items-start space-x-3">
                            <MapPin className="w-5 h-5 text-gray-400 mt-1" />
                            <div>
                              <p className="text-sm text-gray-500">Arrival</p>
                              <p className="text-lg font-semibold text-gray-900">{flight.arrival}</p>
                              <p className="text-sm text-gray-600">{formatDateTime(flight.arrivalTime)}</p>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center space-x-4 text-sm text-gray-600">
                          <div className="flex items-center space-x-1">
                            <Clock className="w-4 h-4" />
                            <span>{calculateDuration(flight.departureTime, flight.arrivalTime)}</span>
                          </div>
                          <div className="flex items-center space-x-1">
                            <Users className="w-4 h-4" />
                            <span>{flight.capacity - (flight.bookedSeats || 0)} seats available</span>
                          </div>
                        </div>
                      </div>

                      <div className="mt-4 md:mt-0 md:ml-8 flex flex-col items-end space-y-2">
                        <div className="flex items-center space-x-2 text-2xl font-bold text-gray-900">
                          <DollarSign className="w-6 h-6 text-green-600" />
                          <span>${flight.price}</span>
                        </div>
                        {tripType === 'one-way' ? (
                          <button
                            onClick={() => handleBookOneWay(flight)}
                            disabled={bookMutation.isPending}
                            className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition disabled:opacity-50"
                          >
                            {bookMutation.isPending ? 'Booking...' : 'Book Now'}
                          </button>
                        ) : (
                          <button
                            onClick={() => handleSelectOutbound(flight)}
                            className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition"
                          >
                            {isSelected ? 'Selected' : 'Select Flight'}
                          </button>
                        )}
                      </div>
                    </div>
                    )}
                  </div>
                )})}
              </div>
            )}
          </div>

          {/* Return Flights */}
          {tripType === 'round-trip' && selectedOutbound && (
            <div>
              <h2 className="text-xl font-semibold text-gray-900 mb-4">
                Select Return Flight
                {returnFlights.length > 0 && (
                  <span className="text-gray-500 text-base font-normal ml-2">
                    ({returnFlights.length} {returnFlights.length === 1 ? 'flight' : 'flights'})
                  </span>
                )}
              </h2>
              
              {isLoadingReturn ? (
                <div className="text-center text-gray-500 py-12 bg-white rounded-lg shadow">
                  Loading return flights...
                </div>
              ) : returnFlights.length === 0 ? (
                <div className="text-center text-gray-500 py-12 bg-white rounded-lg shadow">
                  <p className="text-lg">No return flights found</p>
                  <p className="text-sm mt-2">Try selecting a different outbound flight or adjusting return date</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {returnFlights.map((flight: Flight) => (
                    <div key={flight.id} className="bg-white rounded-lg shadow hover:shadow-lg transition p-6">
                      <div className="flex flex-col md:flex-row md:items-center md:justify-between">
                        <div className="flex-1">
                          <div className="flex items-center space-x-3 mb-4">
                            <Plane className="w-6 h-6 text-green-600 transform rotate-180" />
                            <h3 className="text-xl font-bold text-gray-900">{flight.flightNumber}</h3>
                            <span className="px-3 py-1 bg-green-100 text-green-800 text-sm font-medium rounded-full">
                              {flight.aircraft || 'N/A'}
                            </span>
                            <span className="px-3 py-1 bg-purple-100 text-purple-800 text-sm font-medium rounded-full">
                              Return
                            </span>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                            <div className="flex items-start space-x-3">
                              <MapPin className="w-5 h-5 text-gray-400 mt-1" />
                              <div>
                                <p className="text-sm text-gray-500">Departure</p>
                                <p className="text-lg font-semibold text-gray-900">{flight.departure}</p>
                                <p className="text-sm text-gray-600">{formatDateTime(flight.departureTime)}</p>
                              </div>
                            </div>
                            <div className="flex items-start space-x-3">
                              <MapPin className="w-5 h-5 text-gray-400 mt-1" />
                              <div>
                                <p className="text-sm text-gray-500">Arrival</p>
                                <p className="text-lg font-semibold text-gray-900">{flight.arrival}</p>
                                <p className="text-sm text-gray-600">{formatDateTime(flight.arrivalTime)}</p>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center space-x-4 text-sm text-gray-600">
                            <div className="flex items-center space-x-1">
                              <Clock className="w-4 h-4" />
                              <span>Capacity: {flight.capacity}</span>
                            </div>
                          </div>
                        </div>

                        <div className="mt-4 md:mt-0 md:ml-8 flex flex-col items-end space-y-2">
                          <div className="text-sm text-gray-500">Round-trip total:</div>
                          <div className="flex items-center space-x-2 text-2xl font-bold text-gray-900">
                            <DollarSign className="w-6 h-6 text-green-600" />
                            <span>${(Number(selectedOutbound?.price || 0) + Number(flight.price || 0)).toFixed(2)}</span>
                          </div>
                          <button
                            onClick={() => handleBookRoundTrip(flight)}
                            disabled={bookMutation.isPending}
                            className="px-6 py-2 bg-green-600 hover:bg-green-700 text-white font-medium rounded-lg transition disabled:opacity-50"
                          >
                            Book Round Trip
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* Flight Details Modal */}
      {detailsFlight && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="sticky top-0 bg-gradient-to-r from-blue-600 to-blue-700 p-6 text-white">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-white bg-opacity-20 rounded-full flex items-center justify-center">
                    <Plane className="w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold">{detailsFlight.flightNumber}</h2>
                    <p className="text-blue-100">{detailsFlight.airline || 'Airline'} • {detailsFlight.aircraft || 'Aircraft'}</p>
                  </div>
                </div>
                <button
                  onClick={handleCloseDetails}
                  className="w-10 h-10 rounded-full bg-white bg-opacity-20 hover:bg-opacity-30 flex items-center justify-center transition"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <div className="p-6">
              {/* Route Info */}
              <div className="flex items-center justify-between mb-6">
                <div className="flex-1">
                  <div className="flex items-center space-x-2 mb-1">
                    <MapPin className="w-5 h-5 text-blue-600" />
                    <span className="text-sm text-gray-500">Departure</span>
                  </div>
                  <h3 className="text-2xl font-bold text-gray-900">{detailsFlight.departure}</h3>
                  <p className="text-sm text-gray-600">{formatDateTime(detailsFlight.departureTime)}</p>
                </div>

                <div className="flex-shrink-0 px-4">
                  <div className="flex flex-col items-center">
                    <Plane className="w-6 h-6 text-blue-600 transform rotate-90 mb-1" />
                    <p className="text-xs text-gray-500">
                      {calculateDuration(detailsFlight.departureTime, detailsFlight.arrivalTime)}
                    </p>
                  </div>
                </div>

                <div className="flex-1 text-right">
                  <div className="flex items-center justify-end space-x-2 mb-1">
                    <span className="text-sm text-gray-500">Arrival</span>
                    <MapPin className="w-5 h-5 text-blue-600" />
                  </div>
                  <h3 className="text-2xl font-bold text-gray-900">{detailsFlight.arrival}</h3>
                  <p className="text-sm text-gray-600">{formatDateTime(detailsFlight.arrivalTime)}</p>
                </div>
              </div>

              {/* Flight Stats Grid */}
              <div className="grid grid-cols-3 gap-4 mb-6">
                <div className="bg-gray-50 rounded-lg p-4 text-center">
                  <Users className="w-6 h-6 text-blue-600 mx-auto mb-2" />
                  <p className="text-lg font-bold text-gray-900">{detailsFlight.capacity}</p>
                  <p className="text-xs text-gray-500">Total Seats</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-4 text-center">
                  <Ticket className="w-6 h-6 text-green-600 mx-auto mb-2" />
                  <p className="text-lg font-bold text-gray-900">
                    {detailsFlight.capacity - (detailsFlight.bookedSeats || 0)}
                  </p>
                  <p className="text-xs text-gray-500">Available</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-4 text-center">
                  <DollarSign className="w-6 h-6 text-purple-600 mx-auto mb-2" />
                  <p className="text-lg font-bold text-gray-900">${detailsFlight.price}</p>
                  <p className="text-xs text-gray-500">Per Seat</p>
                </div>
              </div>

              {/* Availability Bar */}
              <div className="mb-6">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-gray-700">Seat Availability</span>
                  <span className="text-sm text-gray-600">
                    {detailsFlight.bookedSeats || 0} / {detailsFlight.capacity} booked
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      ((detailsFlight.bookedSeats || 0) / detailsFlight.capacity) * 100 > 80
                        ? 'bg-red-600'
                        : ((detailsFlight.bookedSeats || 0) / detailsFlight.capacity) * 100 > 50
                        ? 'bg-yellow-500'
                        : 'bg-green-600'
                    }`}
                    style={{
                      width: `${((detailsFlight.bookedSeats || 0) / detailsFlight.capacity) * 100}%`,
                    }}
                  />
                </div>
              </div>

              {/* Book Button */}
              <button
                onClick={async () => {
                  await handleBookOneWay(detailsFlight)
                  handleCloseDetails()
                }}
                disabled={bookMutation.isPending || (detailsFlight.capacity - (detailsFlight.bookedSeats || 0)) === 0}
                className="w-full px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
              >
                {(detailsFlight.capacity - (detailsFlight.bookedSeats || 0)) === 0 ? (
                  <span>Sold Out</span>
                ) : (
                  <>
                    <Ticket className="w-5 h-5" />
                    <span>Book Now - ${detailsFlight.price}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Booking Confirmation Modal */}
      {bookingModal.show && bookingModal.flight && (() => {
        const flight = bookingModal.flight
        const returnFlight = bookingModal.returnFlight
        const maxSeats = flight.capacity - (flight.bookedSeats || 0)
        const totalPrice = bookingModal.isRoundTrip && returnFlight 
          ? (Number(flight.price) + Number(returnFlight.price)) * numberOfSeats
          : Number(flight.price) * numberOfSeats
        const availableSmiles = user?.smilesPoints || 0
        const maxSmilesUsable = Math.min(availableSmiles, totalPrice)
        const finalPrice = useSmiles ? totalPrice - smilesAmount : totalPrice
        // Miles are earned only on cash paid (10% of cash amount), not on miles spent
        const smilesEarned = Math.floor(finalPrice * 0.1)
        
        return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-start space-x-4 mb-6">
                <div className="flex-shrink-0">
                  <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center">
                    <Ticket className="w-6 h-6 text-blue-600" />
                  </div>
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">
                    {bookingModal.isRoundTrip ? 'Book Round Trip' : 'Book Flight'}
                  </h3>
                  <div className="space-y-2 text-sm text-gray-600">
                    <div>
                      <p className="font-medium text-gray-900">Outbound: {flight.flightNumber}</p>
                      <p>{flight.departure} → {flight.arrival}</p>
                    </div>
                    {bookingModal.isRoundTrip && returnFlight && (
                      <div>
                        <p className="font-medium text-gray-900">Return: {returnFlight.flightNumber}</p>
                        <p>{returnFlight.departure} → {returnFlight.arrival}</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Number of Seats */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Number of Seats
                </label>
                <div className="flex items-center space-x-4">
                  <button
                    onClick={() => setNumberOfSeats(Math.max(1, numberOfSeats - 1))}
                    className="w-10 h-10 rounded-lg border border-gray-300 hover:bg-gray-50 flex items-center justify-center text-lg font-semibold"
                  >
                    -
                  </button>
                  <input
                    type="number"
                    min="1"
                    max={maxSeats}
                    value={numberOfSeats}
                    onChange={(e) => setNumberOfSeats(Math.max(1, parseInt(e.target.value) || 1))}
                    className="w-20 px-4 py-2 text-center border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                  <button
                    onClick={() => setNumberOfSeats(Math.min(maxSeats, numberOfSeats + 1))}
                    className="w-10 h-10 rounded-lg border border-gray-300 hover:bg-gray-50 flex items-center justify-center text-lg font-semibold"
                  >
                    +
                  </button>
                  <span className="text-sm text-gray-500">
                    (max {maxSeats} available)
                  </span>
                </div>
              </div>

              {/* Smiles & Miles Section */}
              <div className="mb-6">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center space-x-2">
                    <Award className="w-5 h-5 text-yellow-600" />
                    <span className="text-sm font-medium text-gray-700">Smiles & Miles</span>
                  </div>
                  {user?.smilesPoints !== undefined && user.smilesPoints >= 0 ? (
                    <button
                      onClick={() => {
                        setUseSmiles(!useSmiles)
                        if (!useSmiles) {
                          setSmilesAmount(0)
                        }
                      }}
                      className={`px-4 py-1.5 rounded-full text-sm font-medium transition ${
                        useSmiles 
                          ? 'bg-yellow-100 text-yellow-800 border-2 border-yellow-600' 
                          : 'bg-gray-100 text-gray-600 border-2 border-gray-300 hover:bg-gray-200'
                      }`}
                    >
                      {useSmiles ? 'Using Miles' : 'Use Miles'}
                    </button>
                  ) : null}
                </div>

                <div className="bg-yellow-50 rounded-lg p-3 space-y-2">
                  {user?.smilesPoints !== undefined && user.smilesPoints >= 0 ? (
                    <>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-600">Available Miles:</span>
                        <span className="font-semibold text-yellow-700">{availableSmiles.toLocaleString()}</span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-600">You'll earn:</span>
                        <span className="font-semibold text-green-700">+{smilesEarned.toLocaleString()} miles</span>
                      </div>
                      
                      {useSmiles && (
                        <div className="mt-3 pt-3 border-t border-yellow-200">
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Miles to use (max {maxSmilesUsable.toLocaleString()}):
                          </label>
                          <div className="flex items-center space-x-2">
                            <input
                              type="range"
                              min="0"
                              max={maxSmilesUsable}
                              step="10"
                              value={smilesAmount}
                              onChange={(e) => setSmilesAmount(Number(e.target.value))}
                              className="flex-1"
                            />
                            <input
                              type="number"
                              min="0"
                              max={maxSmilesUsable}
                              value={smilesAmount}
                              onChange={(e) => setSmilesAmount(Math.min(maxSmilesUsable, Math.max(0, Number(e.target.value))))}
                              className="w-24 px-2 py-1 text-center border border-gray-300 rounded text-sm"
                            />
                          </div>
                          <div className="mt-2 text-xs text-gray-600 text-center">
                            Paying ${smilesAmount.toFixed(2)} with miles
                          </div>
                        </div>
                      )}
                    </>
                  ) : (
                    <>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-600">You'll earn:</span>
                        <span className="font-semibold text-green-700">+{smilesEarned.toLocaleString()} miles</span>
                      </div>
                      <div className="mt-3 pt-3 border-t border-yellow-200">
                        <label className="flex items-center space-x-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={becomeMember}
                            onChange={(e) => setBecomeMember(e.target.checked)}
                            className="w-4 h-4 text-yellow-600 border-gray-300 rounded focus:ring-yellow-500"
                          />
                          <span className="text-sm text-gray-700">
                            Join Smiles & Miles program (free!)
                          </span>
                        </label>
                        <p className="text-xs text-gray-500 mt-1 ml-6">
                          Become a member and start earning miles on every flight
                        </p>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Price Summary */}
              <div className="bg-gray-50 rounded-lg p-4 mb-6">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-gray-600">Price per seat:</span>
                  <span className="text-sm font-medium text-gray-900">${flight.price}</span>
                </div>
                {bookingModal.isRoundTrip && returnFlight && (
                  <>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm text-gray-600">Return price per seat:</span>
                      <span className="text-sm font-medium text-gray-900">${returnFlight.price}</span>
                    </div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm text-gray-600">Number of seats:</span>
                      <span className="text-sm font-medium text-gray-900">×{numberOfSeats}</span>
                    </div>
                    <div className="border-t border-gray-200 my-2"></div>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm text-gray-600">Subtotal:</span>
                      <span className="text-sm font-medium text-gray-900">${totalPrice.toFixed(2)}</span>
                    </div>
                  </>
                )}
                {!bookingModal.isRoundTrip && (
                  <>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm text-gray-600">Number of seats:</span>
                      <span className="text-sm font-medium text-gray-900">×{numberOfSeats}</span>
                    </div>
                    <div className="border-t border-gray-200 my-2"></div>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm text-gray-600">Subtotal:</span>
                      <span className="text-sm font-medium text-gray-900">${totalPrice.toFixed(2)}</span>
                    </div>
                  </>
                )}
                {useSmiles && smilesAmount > 0 && (
                  <div className="flex items-center justify-between mb-2 text-yellow-700">
                    <span className="text-sm font-medium flex items-center space-x-1">
                      <Award className="w-4 h-4" />
                      <span>Miles discount:</span>
                    </span>
                    <span className="text-sm font-medium">-${smilesAmount.toFixed(2)}</span>
                  </div>
                )}
                <div className="border-t border-gray-300 my-2"></div>
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-gray-900">Final Total:</span>
                  <span className="text-xl font-bold text-gray-900">
                    ${finalPrice.toFixed(2)}
                  </span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex space-x-3">
                <button
                  onClick={cancelBooking}
                  disabled={bookMutation.isPending}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition"
                >
                  Cancel
                </button>
                <button
                  onClick={confirmBooking}
                  disabled={bookMutation.isPending}
                  className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition disabled:opacity-50"
                >
                  {bookMutation.isPending ? 'Booking...' : 'Confirm Booking'}
                </button>
              </div>
            </div>
          </div>
        </div>
        )
      })()}
    </div>
  )
}
