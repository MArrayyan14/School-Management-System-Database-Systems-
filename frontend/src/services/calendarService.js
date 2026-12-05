import { api } from '../api/client'

export const calendarService = {
  years: () => api.get('/academic-years'),
  list: (params) => api.get('/school-days', { params }),
  create: (body) => api.post('/school-days', body),
  generate: (body) => api.post('/school-days/generate', body),
  update: (id, body) => api.put(`/school-days/${id}`, body),
  remove: (id) => api.delete(`/school-days/${id}`),
}