import api from '../lib/axios'
import { Booking } from '../types'

export const bookingService = {
  async getAllBookings(): Promise<Booking[]> {
    const response = await api.get('/v1/bookings')
    return response.data
  },

  async getMyBookings(page: number = 1, limit: number = 10): Promise<{ bookings: Booking[], total: number, page: number, totalPages: number }> {
    const response = await api.get(`/v1/bookings/my-bookings?page=${page}&limit=${limit}`)
    return response.data
  },

  async createBooking(
    flightId: string, 
    seats: number = 1, 
    useSmiles: boolean = false, 
    smilesAmount: number = 0,
    becomeMember: boolean = false,
    userData?: {
      email: string
      name: string
      phoneNumber?: string
      address?: string
    }
  ): Promise<Booking> {
    console.log('Creating booking with:', { flightId, seats, useSmiles, smilesAmount, becomeMember })
    const response = await api.post('/v1/bookings', { 
      flightId,
      numberOfSeats: seats,
      useSmiles,
      milesAmount: smilesAmount,  // Backend expects 'milesAmount' not 'smilesAmount'
      becomeMember,
      phoneNumber: userData?.phoneNumber || '+1234567890',
      address: userData?.address || '123 Main St',
      passengerEmail: userData?.email || 'user@example.com',
      passengerName: userData?.name || 'Passenger'
    })
    console.log('Booking response:', response.data)
    return response.data
  },

  async cancelBooking(bookingId: string): Promise<void> {
    await api.delete(`/v1/bookings/${bookingId}`)
  },
}
