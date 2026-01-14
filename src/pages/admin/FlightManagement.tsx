import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { flightService } from '../../services/flightService'
import { mlService } from '../../services/mlService'
import { Flight } from '../../types'
import { Pencil, Trash2, Plus, X, Search, Plane, Sparkles } from 'lucide-react'

export default function FlightManagement() {
  const queryClient = useQueryClient()
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingFlight, setEditingFlight] = useState<Flight | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [isPredicting, setIsPredicting] = useState(false)
  const [deleteConfirm, setDeleteConfirm] = useState<{ show: boolean; flightId: string | null }>({ show: false, flightId: null })
  const [formData, setFormData] = useState({
    flightNumber: '',
    departure: '',
    arrival: '',
    departureTime: '',
    arrivalTime: '',
    capacity: '',
    price: '',
    aircraft: '',
  })

  // Fetch flights
  const { data: flightsData, isLoading } = useQuery({
    queryKey: ['flights'],
    queryFn: flightService.getAllFlights,
  })

  const flights = flightsData || []

  // Filter flights based on search
  const filteredFlights = flights.filter((flight) => {
    const search = searchTerm.toLowerCase()
    return (
      flight.flightNumber.toLowerCase().includes(search) ||
      flight.departure.toLowerCase().includes(search) ||
      flight.arrival.toLowerCase().includes(search)
    )
  })

  // Create/Update mutation
  const saveMutation = useMutation({
    mutationFn: (data: Partial<Flight>) =>
      editingFlight
        ? flightService.updateFlight(editingFlight.id, data)
        : flightService.createFlight(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['flights'] })
      closeModal()
    },
  })

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: flightService.deleteFlight,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['flights'] })
      setDeleteConfirm({ show: false, flightId: null })
      alert('Flight deleted successfully')
    },
    onError: (error: any) => {
      console.error('Delete error:', error)
      setDeleteConfirm({ show: false, flightId: null })
      alert(error.response?.data?.message || 'Failed to delete flight')
    },
  })

  const openModal = (flight?: Flight) => {
    if (flight) {
      setEditingFlight(flight)
      setFormData({
        flightNumber: flight.flightNumber,
        departure: flight.departure,
        arrival: flight.arrival,
        departureTime: new Date(flight.departureTime).toISOString().slice(0, 16),
        arrivalTime: new Date(flight.arrivalTime).toISOString().slice(0, 16),
        capacity: flight.capacity.toString(),
        price: flight.price.toString(),
        aircraft: flight.aircraft || '',
      })
    } else {
      setEditingFlight(null)
      setFormData({
        flightNumber: '',
        departure: '',
        arrival: '',
        departureTime: '',
        arrivalTime: '',
        capacity: '',
        price: '',
        aircraft: '',
      })
    }
    setIsModalOpen(true)
  }

  const closeModal = () => {
    setIsModalOpen(false)
    setEditingFlight(null)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    saveMutation.mutate({
      ...formData,
      capacity: parseInt(formData.capacity),
      price: parseFloat(formData.price),
      airline: 'Turkish Airlines', // Always set to Turkish Airlines
    })
  }

  const handlePredictPrice = async () => {
    if (!formData.departure || !formData.arrival || !formData.departureTime || !formData.arrivalTime) {
      alert('Please fill in departure, arrival, departure time, and arrival time first')
      return
    }

    setIsPredicting(true)
    try {
      const today = new Date()
      const daysLeft = Math.ceil((new Date(formData.departureTime).getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
      
      const predictedPrice = await mlService.predictPrice({
        airline: 'Turkish Airlines',
        source_city: formData.departure,
        departure_time: formData.departureTime,
        stops: 0, // Default to direct flight
        arrival_time: formData.arrivalTime,
        destination_city: formData.arrival,
        days_left: Math.max(1, daysLeft),
      })
      setFormData({ ...formData, price: predictedPrice.toFixed(2) })
    } catch (error: any) {
      console.error('Prediction error:', error)
      alert(error.message || 'Failed to predict price. Please try again.')
    } finally {
      setIsPredicting(false)
    }
  }

  const handleDelete = (id: string) => {
    setDeleteConfirm({ show: true, flightId: id })
  }

  const confirmDelete = () => {
    if (deleteConfirm.flightId) {
      deleteMutation.mutate(deleteConfirm.flightId)
    }
    setDeleteConfirm({ show: false, flightId: null })
  }

  const cancelDelete = () => {
    setDeleteConfirm({ show: false, flightId: null })
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Flight Management</h1>
        <button
          onClick={() => openModal()}
          className="flex items-center space-x-2 px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition"
        >
          <Plus className="w-5 h-5" />
          <span>Add New Flight</span>
        </button>
      </div>

      {/* Search Bar */}
      <div className="bg-white rounded-lg shadow p-4 mb-6">
        <div className="flex items-center space-x-2">
          <Search className="w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search by flight number, departure, or arrival..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
      </div>

      {/* Flights Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-gray-500">Loading flights...</div>
        ) : filteredFlights.length === 0 ? (
          <div className="p-12 text-center text-gray-500">
            <Plane className="w-12 h-12 mx-auto mb-4 text-gray-300" />
            <p className="text-lg">No flights found</p>
            <p className="text-sm mt-2">Add your first flight to get started</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Flight Number
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Route
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Departure
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Arrival
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Capacity
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Price
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filteredFlights.map((flight) => (
                  <tr key={flight.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="font-medium text-gray-900">{flight.flightNumber}</div>
                      <div className="text-sm text-gray-500">Turkish Airlines</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                        {flight.departure} → {flight.arrival}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {new Date(flight.departureTime).toLocaleString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {new Date(flight.arrivalTime).toLocaleString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {flight.capacity - (flight.bookedSeats || 0)} / {flight.capacity}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      ${flight.price}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <button
                        onClick={() => openModal(flight)}
                        className="text-blue-600 hover:text-blue-900 mr-4"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(flight.id)}
                        className="text-red-600 hover:text-red-900"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add/Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex justify-between items-center">
              <h2 className="text-2xl font-bold text-gray-900">
                {editingFlight ? 'Edit Flight' : 'Add New Flight'}
              </h2>
              <button onClick={closeModal} className="text-gray-400 hover:text-gray-600">
                <X className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Flight Number *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.flightNumber}
                    onChange={(e) => setFormData({ ...formData, flightNumber: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="e.g., TK100"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Aircraft</label>
                  <input
                    type="text"
                    value={formData.aircraft}
                    onChange={(e) => setFormData({ ...formData, aircraft: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="e.g., Boeing 737"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Departure Airport *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.departure}
                    onChange={(e) => setFormData({ ...formData, departure: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="e.g., IST"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Arrival Airport *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.arrival}
                    onChange={(e) => setFormData({ ...formData, arrival: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="e.g., JFK"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Departure Time *
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={formData.departureTime}
                    onChange={(e) => setFormData({ ...formData, departureTime: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Arrival Time *
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={formData.arrivalTime}
                    onChange={(e) => setFormData({ ...formData, arrivalTime: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Capacity *
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={formData.capacity}
                    onChange={(e) => setFormData({ ...formData, capacity: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="150"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Price ($) *
                  </label>
                  <div className="flex space-x-2">
                    <input
                      type="number"
                      required
                      min="0"
                      step="0.01"
                      value={formData.price}
                      onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                      className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="299.99"
                    />
                    <button
                      type="button"
                      onClick={handlePredictPrice}
                      disabled={isPredicting || !formData.departure || !formData.arrival || !formData.departureTime || !formData.arrivalTime}
                      className="flex items-center space-x-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white font-medium rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
                      title="Predict price using ML model"
                    >
                      <Sparkles className="w-4 h-4" />
                      <span>{isPredicting ? 'Predicting...' : 'Predict'}</span>
                    </button>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    Fill in departure, arrival, departure time, and arrival time first, then click Predict
                  </p>
                </div>
              </div>

              <div className="flex justify-end space-x-4 pt-4">
                <button
                  type="button"
                  onClick={closeModal}
                  className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saveMutation.isPending}
                  className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition disabled:opacity-50"
                >
                  {saveMutation.isPending ? 'Saving...' : editingFlight ? 'Update Flight' : 'Add Flight'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirm.show && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl p-6 max-w-md w-full mx-4">
            <div className="flex items-start space-x-4">
              <div className="flex-shrink-0">
                <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center">
                  <Trash2 className="w-6 h-6 text-red-600" />
                </div>
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Delete Flight</h3>
                <p className="text-gray-600 mb-6">
                  Are you sure you want to delete this flight? This action cannot be undone.
                </p>
                <div className="flex justify-end space-x-3">
                  <button
                    onClick={cancelDelete}
                    className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={confirmDelete}
                    className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
