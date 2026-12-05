import { Router } from 'express'
import { validateBody, validateQuery, idParam, pagingSchema } from '../middleware/validate.js'
import * as c from '../controllers/resultController.js'

const router = Router()

router.get('/', validateQuery({
  assessment_id: { type: 'int', min: 1 },
  student_id: { type: 'int', min: 1 },
  class_section_id: { type: 'int', min: 1 },
  subject_id: { type: 'int', min: 1 },
  ...pagingSchema,
}), c.listResults)

// Create OR update (upsert) a single result via the save_academic_result procedure
router.post('/', validateBody({
  enrollment_id: { type: 'int', required: true, min: 1 },
  assessment_id: { type: 'int', required: true, min: 1 },
  obtained_marks: { type: 'number', required: true, min: 0, max: 999999 },
  remarks: { type: 'string', maxLen: 1000 },
}), c.saveResult)

// Save a whole mark sheet atomically
router.post('/bulk', validateBody({
  assessment_id: { type: 'int', required: true, min: 1 },
  results: {
    type: 'array', required: true,
    items: {
      enrollment_id: { type: 'int', required: true, min: 1 },
      obtained_marks: { type: 'number', required: true, min: 0, max: 999999 },
      remarks: { type: 'string', maxLen: 1000 },
    },
  },
}), c.saveResultsBulk)

router.delete('/:id', idParam(), c.deleteResult)

export default router
