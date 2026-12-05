import { api } from '../api/client'

export const attendanceService = {
  roster: (params) => api.get('/attendance/roster', { params }),
  history: (params) => api.get('/attendance', { params }),
  saveBulk: (body) => api.post('/attendance/bulk', body),
  remove: (id) => api.delete(`/attendance/${id}`),
}

export const teacherService = {
  list: () => api.get('/teachers'),
}

export const schoolDayService = {
  create: (body) => api.post('/school-days', body),
}