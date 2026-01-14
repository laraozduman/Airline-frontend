import api from '../lib/axios'

interface PricePredictionRequest {
  airline: string
  source_city: string
  departure_time: string
  stops: number
  arrival_time: string
  destination_city: string
  class: string
  duration: number
  days_left: number
}

export interface PricePredictionResponse {
  predictedPrice: number
  status: string
  currency: string
}

/**
 * Calculate duration in hours between two datetime strings
 */
function calculateDuration(departureTime: string, arrivalTime: string): number {
  try {
    const departure = new Date(departureTime)
    const arrival = new Date(arrivalTime)
    const diffMs = arrival.getTime() - departure.getTime()
    const diffHours = diffMs / (1000 * 60 * 60)
    // Return positive hours, rounded
    return Math.max(0.5, Math.round(diffHours * 2) / 2) // Round to 0.5 hour increments
  } catch (error) {
    console.error('Error calculating duration:', error)
    return 2 // Default 2 hours
  }
}

export const mlService = {
  async predictPrice(data: Omit<PricePredictionRequest, 'class' | 'duration'>): Promise<number> {
    try {
      // Calculate duration from times
      const duration = calculateDuration(data.departure_time, data.arrival_time)
      
      console.log('ML Prediction Request:', {
        ...data,
        class: 'Economy',
        duration: duration
      })
      
      // Prepare request with class and duration
      const requestData = {
        airline: data.airline,
        source_city: data.source_city,
        departure_time: data.departure_time,
        stops: Number(data.stops),
        arrival_time: data.arrival_time,
        destination_city: data.destination_city,
        class: 'Economy',
        duration: duration,
        days_left: Number(data.days_left)
      }

      console.log('Sending POST request to /v1/ml/predict with data:', requestData)

      const response = await api.post<any>('/v1/ml/predict', requestData)
      
      console.log('ML Prediction Response:', response.data)
      
      // ML service returns predicted_price (snake_case)
      const predictedPrice = response.data.predicted_price || response.data.predictedPrice
      
      if (!predictedPrice) {
        console.error('No predicted price in response:', response.data)
        throw new Error('ML service did not return a predicted price')
      }
      
      return predictedPrice
    } catch (error: any) {
      console.error('ML Service Error:', {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status,
        url: error.config?.url,
        params: error.config?.params
      })
      
      // Provide more specific error messages
      if (error.response?.status === 404) {
        throw new Error('ML prediction service not found. Please ensure the ML service is running.')
      } else if (error.response?.status === 500) {
        throw new Error(error.response?.data?.error || 'ML service encountered an internal error')
      } else if (!error.response) {
        throw new Error('Cannot connect to ML service. Please check if the backend is running.')
      }
      
      throw new Error(error.response?.data?.error || error.message || 'Failed to predict price')
    }
  },
}
