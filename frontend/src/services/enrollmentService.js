import { api } from '../api/client'

export const enrollmentService = {
  list: (params) => api.get('/enrollments', { params }),
  create: (body) => api.post('/enrollments', body),
  promote: (body) => api.post('/enrollments/promote', body),
  updateStatus: (id, status) => api.patch(`/enrollments/${id}/status`, { status }),
  updateParentContact: (id, body) => api.patch(`/enrollments/${id}/parent-contact`, body),
  remove: (id) => api.delete(`/enrollments/${id}`),
}