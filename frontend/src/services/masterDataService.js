import { api } from '../api/client'

const crud = (path) => ({
  list: (params) => api.get(path, { params }),
  create: (body) => api.post(path, body),
  update: (id, body) => api.put(`${path}/${id}`, body),
  remove: (id) => api.delete(`${path}/${id}`),
})

export const subjectApi = crud('/subjects')
export const teacherApi = crud('/teachers')
export const sectionApi = crud('/class-sections')