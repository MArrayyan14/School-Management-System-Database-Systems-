import { Router } from 'express'
import { validateBody, validateQuery, idParam, pagingSchema, ACADEMIC_YEAR_RULE } from '../middleware/validate.js'
import * as c from '../controllers/enrollmentController.js'

const router = Router()

const STATUS = ['Active', 'Completed', 'Withdrawn']
const CONTACT = ['Not Required', 'Pending', 'Contacted']

router.get('/', validateQuery({
  student_id: { type: 'int', min: 1 },
  class_section_id: { type: 'int', min: 1 },
  status: { type: 'enum', values: STATUS },
  academic_year: ACADEMIC_YEAR_RULE,
  parent_contact_status: { type: 'enum', values: CONTACT },
  ...pagingSchema,
}), c.listEnrollments)

router.post('/', validateBody({
  student_id: { type: 'int', required: true, min: 1 },
  class_section_id: { type: 'int', required: true, min: 1 },
  enrollment_date: { type: 'date' },
}), c.createEnrollment)

// must be declared before '/:id'
router.post('/promote', validateBody({
  student_id: { type: 'int', required: true, min: 1 },
  new_class_section_id: { type: 'int', required: true, min: 1 },
  enrollment_date: { type: 'date' },
}), c.promoteStudent)

router.get('/:id', idParam(), c.getEnrollment)
router.patch('/:id/status', idParam(), validateBody({
  status: { type: 'enum', required: true, values: STATUS },
}), c.updateEnrollmentStatus)
router.patch('/:id/parent-contact', idParam(), validateBody({
  parent_contact_status: { type: 'enum', required: true, values: CONTACT },
  parent_contact_date: { type: 'date' },
}), c.updateParentContact)
router.delete('/:id', idParam(), c.deleteEnrollment)

export default router
