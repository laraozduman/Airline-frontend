import api from '../lib/axios'
import { Flight } from '../types'

export const flightService = {
  async getAllFlights(): Promise<Flight[]> {
    const response = await api.get('/v1/flights')
    return response.data.flights || response.data
  },

  async searchFlights(params: {
    departure?: string
    arrival?: string
    dateFrom?: string
    dateTo?: string
  }): Promise<Flight[]> {
    const response = await api.get('/v1/flights/search', { params })
    return response.data.flights || response.data
  },

  async getFlightById(id: string): Promise<Flight> {
    const response = await api.get(`/v1/flights/${id}`)
    return response.data.flight || response.data
  },

  async createFlight(flight: Partial<Flight>): Promise<Flight> {
    const response = await api.post('/v1/flights', flight)
    return response.data.flight || response.data
  },

  async updateFlight(id: string, flight: Partial<Flight>): Promise<Flight> {
    const response = await api.put(`/v1/flights/${id}`, flight)
    return response.data.flight || response.data
  },

  async deleteFlight(id: string): Promise<void> {
    await api.delete(`/v1/flights/${id}`)
  },

  async findConnectingFlights(params: {
    departure: string
    arrival: string
    dateFrom?: string
  }): Promise<any[]> {
    try {
      // Get all flights - don't pass dateFrom if it might cause 400 errors
      const searchParams: any = {}
      if (params.dateFrom) {
        searchParams.dateFrom = params.dateFrom
      }
      
      const allFlights = await this.getAllFlights()
      console.log('All flights for connection search:', allFlights.length)
      
      const connections: any[] = []
      
      // Find flights from departure airport
      const firstLegs = allFlights.filter(f => 
        f.departure.toLowerCase().includes(params.departure.toLowerCase()) &&
        f.status === 'scheduled'
      )
      
      console.log('Potential first legs:', firstLegs.length)
      
      // For each first leg, find connecting flights
      for (const firstFlight of firstLegs) {
        const connectingFlights = allFlights.filter(secondFlight => {
          // Second flight must depart from where first flight arrives
          if (!secondFlight.departure.toLowerCase().includes(firstFlight.arrival.toLowerCase())) {
            return false
          }
          
          // Second flight must arrive at destination
          if (!secondFlight.arrival.toLowerCase().includes(params.arrival.toLowerCase())) {
            return false
          }
          
          // Calculate layover time
          const firstArrival = new Date(firstFlight.arrivalTime)
          const secondDeparture = new Date(secondFlight.departureTime)
          const layoverHours = (secondDeparture.getTime() - firstArrival.getTime()) / (1000 * 60 * 60)
          
          // Layover must be between 1 and 24 hours
          return layoverHours >= 1 && layoverHours <= 24 && secondFlight.status === 'scheduled'
        })
        
        // Create connection objects
        for (const secondFlight of connectingFlights) {
          const firstArrival = new Date(firstFlight.arrivalTime)
          const secondDeparture = new Date(secondFlight.departureTime)
          const layoverMs = secondDeparture.getTime() - firstArrival.getTime()
          const layoverHours = Math.floor(layoverMs / (1000 * 60 * 60))
          const layoverMinutes = Math.floor((layoverMs % (1000 * 60 * 60)) / (1000 * 60))
          
          const firstDeparture = new Date(firstFlight.departureTime)
          const secondArrival = new Date(secondFlight.arrivalTime)
          const totalDurationMs = secondArrival.getTime() - firstDeparture.getTime()
          const totalHours = Math.floor(totalDurationMs / (1000 * 60 * 60))
          const totalMinutes = Math.floor((totalDurationMs % (1000 * 60 * 60)) / (1000 * 60))
          
          connections.push({
            legs: [firstFlight, secondFlight],
            totalPrice: Number(firstFlight.price) + Number(secondFlight.price),
            totalDuration: `${totalHours}h ${totalMinutes}m`,
            layoverTime: `${layoverHours}h ${layoverMinutes}m`,
            connectionAirport: firstFlight.arrival,
            isConnection: true
          })
        }
      }
      
      console.log('Connections found:', connections.length)
      return connections
    } catch (error) {
      console.error('Error finding connecting flights:', error)
      return []
    }
  },
}
