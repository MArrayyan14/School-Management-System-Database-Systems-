import { api } from '../api/client'

export const assessmentService = {
  list: (params) => api.get('/assessments', { params }),
  create: (body) => api.post('/assessments', body),
  update: (id, body) => api.put(`/assessments/${id}`, body),
  remove: (id) => api.delete(`/assessments/${id}`),
  markSheet: (id) => api.get(`/assessments/${id}/results`),
}

export const resultService = {
  list: (params) => api.get('/results', { params }),
  saveBulk: (body) => api.post('/results/bulk', body),
  remove: (id) => api.delete(`/results/${id}`),
}

export const subjectService = {
  list: () => api.get('/subjects'),
}