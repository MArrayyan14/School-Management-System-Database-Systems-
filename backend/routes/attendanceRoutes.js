import { Router } from 'express'
import { validateBody, validateQuery, idParam, pagingSchema } from '../middleware/validate.js'
import * as c from '../controllers/attendanceController.js'

const router = Router()

const STATUS = ['Present', 'Absent', 'Late']

router.get('/roster', validateQuery({
  class_section_id: { type: 'int', required: true, min: 1 },
  date: { type: 'date', required: true },
}), c.getRoster)

router.get('/', validateQuery({
  enrollment_id: { type: 'int', min: 1 },
  class_section_id: { type: 'int', min: 1 },
  from: { type: 'date' },
  to: { type: 'date' },
  status: { type: 'enum', values: STATUS },
  ...pagingSchema,
}), c.listAttendance)

router.post('/', validateBody({
  enrollment_id: { type: 'int', required: true, min: 1 },
  attendance_date: { type: 'date', required: true },
  status: { type: 'enum', required: true, values: STATUS },
  marked_by_teacher_id: { type: 'int', required: true, min: 1 },
  remarks: { type: 'string', maxLen: 1000 },
}), c.recordAttendance)

router.post('/bulk', validateBody({
  class_section_id: { type: 'int', required: true, min: 1 },
  attendance_date: { type: 'date', required: true },
  marked_by_teacher_id: { type: 'int', required: true, min: 1 },
  records: {
    type: 'array', required: true,
    items: {
      enrollment_id: { type: 'int', required: true, min: 1 },
      status: { type: 'enum', required: true, values: STATUS },
      remarks: { type: 'string', maxLen: 1000 },
    },
  },
}), c.recordAttendanceBulk)

router.put('/:id', idParam(), validateBody({
  status: { type: 'enum', required: true, values: STATUS },
  marked_by_teacher_id: { type: 'int', required: true, min: 1 },
  remarks: { type: 'string', maxLen: 1000 },
}), c.updateAttendance)
router.delete('/:id', idParam(), c.deleteAttendance)

export default router
