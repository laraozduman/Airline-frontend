import api from '../lib/axios'
import { LoginCredentials, RegisterData, AuthResponse } from '../types'

export const authService = {
  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    const response = await api.post('/v1/auth/login', credentials)
    return response.data
  },

  async register(data: RegisterData): Promise<AuthResponse> {
    const response = await api.post('/v1/auth/register', data)
    return response.data
  },

  async validateToken(): Promise<{ valid: boolean; user: any }> {
    const response = await api.post('/v1/auth/validate')
    return response.data
  },

  async getUserProfile(userId: string): Promise<any> {
    // Call the miles-smiles endpoint with userId in path
    const response = await api.get(`/v1/miles-smiles/member/${userId}`)
    return response.data
  },
}
