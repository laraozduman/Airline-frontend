import axios from 'axios'
import { useAuthStore } from '../store/authStore'

// Create axios instance
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8080',
  headers: {
    'Content-Type': 'application/json',
  },
})

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = useAuthStore.getState().token
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

// Response interceptor to handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Don't logout for profile or miles-smiles endpoints - might not be deployed yet or user not member
      const url = error.config?.url || ''
      const isProfileEndpoint = url.includes('/auth/profile') || url.includes('/miles-smiles/')
      
      if (!isProfileEndpoint) {
        // Token expired or invalid for other endpoints
        useAuthStore.getState().logout()
        window.location.href = '/login'
      }
    }
    return Promise.reject(error)
  }
)

export default api
