import { api } from '../api/client'

// kind is 'teachers' or 'department-heads'
export const staffService = (kind) => ({
  list: (params) => api.get(`/accounts/${kind}`, { params }),
  create: (body) => api.post(`/accounts/${kind}`, body),
  update: (id, body) => api.put(`/accounts/${kind}/${id}`, body),
  credentials: (id) => api.post(`/accounts/${kind}/${id}/credentials`),
  setActive: (id, isActive) => api.patch(`/accounts/${kind}/${id}/active`, { is_active: isActive }),
  remove: (id) => api.delete(`/accounts/${kind}/${id}`),
})
