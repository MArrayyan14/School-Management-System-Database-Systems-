import { Router } from 'express'
import { validateBody, validateQuery, idParam, ACADEMIC_YEAR_RULE } from '../middleware/validate.js'
import * as c from '../controllers/assessmentController.js'

const router = Router()

const body = {
  class_section_id: { type: 'int', required: true, min: 1 },
  subject_id: { type: 'int', required: true, min: 1 },
  teacher_id: { type: 'int', required: true, min: 1 },
  assessment_name: { type: 'string', required: true, maxLen: 150 },
  assessment_type: { type: 'string', required: true, maxLen: 50 }, // e.g. Quiz, Midterm, Final, Assignment
  assessment_date: { type: 'date', required: true },
  total_marks: { type: 'number', required: true, exclusiveMin: 0, max: 999999 },
}

router.get('/', validateQuery({
  class_section_id: { type: 'int', min: 1 },
  subject_id: { type: 'int', min: 1 },
  teacher_id: { type: 'int', min: 1 },
  academic_year: ACADEMIC_YEAR_RULE,
  assessment_type: { type: 'string', maxLen: 50 },
}), c.listAssessments)
router.post('/', validateBody(body), c.createAssessment)
router.get('/:id', idParam(), c.getAssessment)
router.put('/:id', idParam(), validateBody(body), c.updateAssessment)
router.delete('/:id', idParam(), c.deleteAssessment)
router.get('/:id/results', idParam(), c.getMarkSheet)

export default router
