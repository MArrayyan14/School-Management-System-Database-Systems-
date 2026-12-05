import { Router } from 'express'
import { validateBody, validateQuery, idParam, ACADEMIC_YEAR_RULE } from '../middleware/validate.js'
import * as c from '../controllers/classSectionController.js'

const router = Router()

const body = {
  grade: { type: 'string', required: true, maxLen: 50 },
  section_name: { type: 'string', required: true, maxLen: 20 },
  academic_year: { ...ACADEMIC_YEAR_RULE, required: true },
  capacity: { type: 'int', required: true, min: 1 },
  attendance_threshold: { type: 'number', min: 0, max: 100 },
}

router.get('/', validateQuery({
  academic_year: ACADEMIC_YEAR_RULE,
  grade: { type: 'string', maxLen: 50 },
}), c.listSections)
router.post('/', validateBody(body), c.createSection)
router.get('/:id', idParam(), c.getSection)
router.put('/:id', idParam(), validateBody(body), c.updateSection)
router.delete('/:id', idParam(), c.deleteSection)
router.get('/:id/students', idParam(), validateQuery({
  status: { type: 'enum', values: ['Active', 'Completed', 'Withdrawn', 'All'] },
}), c.getSectionStudents)

export default router
