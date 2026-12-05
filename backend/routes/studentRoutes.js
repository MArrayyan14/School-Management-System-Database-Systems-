import { Router } from 'express'
import { validateBody, validateQuery, idParam, pagingSchema } from '../middleware/validate.js'
import * as c from '../controllers/studentController.js'

const router = Router()

const body = {
  registration_no: { type: 'string', required: true, maxLen: 30 },
  first_name: { type: 'string', required: true, maxLen: 100 },
  last_name: { type: 'string', required: true, maxLen: 100 },
  date_of_birth: { type: 'date' },
  gender: { type: 'enum', values: ['Male', 'Female', 'Other'] },
  admission_date: { type: 'date' },
  guardian_name: { type: 'string', required: true, maxLen: 150 },
  guardian_contact: { type: 'string', required: true, maxLen: 30 },
}

const listQuery = {
  q: { type: 'string', maxLen: 100 },
  class_section_id: { type: 'int', min: 1 },
  enrollment_status: { type: 'enum', values: ['Active', 'Completed', 'Withdrawn'] },
  sort: { type: 'enum', values: ['name', 'registration', 'recent'] },
  ...pagingSchema,
}

router.get('/', validateQuery(listQuery), c.listStudents)
router.post('/', validateBody(body), c.createStudent)
router.get('/:id', idParam(), c.getStudent)
router.put('/:id', idParam(), validateBody(body), c.updateStudent)
router.delete('/:id', idParam(), c.deleteStudent)
router.get('/:id/enrollments', idParam(), c.getStudentEnrollments)
router.get('/:id/attendance', idParam(), c.getStudentAttendance)
router.get('/:id/results', idParam(), c.getStudentResults)

export default router
