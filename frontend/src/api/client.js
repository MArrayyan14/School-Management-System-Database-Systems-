import axios from 'axios'

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
})

api.interceptors.response.use(
  (res) => res.data,
  (err) => Promise.reject(err.response?.data?.error ?? { message: err.message })
)