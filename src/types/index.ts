export interface User {
  userId: string
  email: string
  role: 'user' | 'admin'
  firstName?: string
  lastName?: string
  firebaseUid?: string
  smilesPoints?: number
}

export interface Flight {
  id: string
  flightNumber: string
  departure: string
  arrival: string
  departureTime: string
  arrivalTime: string
  price: number
  capacity: number
  bookedSeats?: number
  status: string
  airline?: string
  aircraft?: string
}

export interface ConnectionFlight {
  legs: Flight[]
  totalPrice: number
  totalDuration: string
  layoverTime: string
  connectionAirport: string
}

export interface Booking {
  id?: string
  bookingId: string
  userId: string
  flightId: string
  bookingDate: string
  createdAt?: string
  status: 'confirmed' | 'cancelled' | 'pending'
  seatNumber?: string
  totalPrice: number
  flight?: Flight
  smilesUsed?: number
  smilesEarned?: number
}

export interface LoginCredentials {
  email: string
  password: string
}

export interface RegisterData {
  email: string
  password: string
  firstName: string
  lastName: string
  role?: 'user' | 'admin'
}

export interface AuthResponse {
  token: string
  user: User
}
