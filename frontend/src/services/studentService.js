import { api } from '../api/client'

export const studentService = {
  list: (params) => api.get('/students', { params }),
  create: (body) => api.post('/students', body),
  update: (id, body) => api.put(`/students/${id}`, body),
  remove: (id) => api.delete(`/students/${id}`),
}

export const classSectionService = {
  list: () => api.get('/class-sections'),
}