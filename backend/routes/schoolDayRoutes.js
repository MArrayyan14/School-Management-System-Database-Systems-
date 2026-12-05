import { Router } from 'express'
import { validateBody, validateQuery, idParam, ACADEMIC_YEAR_RULE } from '../middleware/validate.js'
import * as c from '../controllers/schoolDayController.js'

const router = Router()

router.get('/', validateQuery({
  academic_year: ACADEMIC_YEAR_RULE,
  from: { type: 'date' },
  to: { type: 'date' },
  is_instructional: { type: 'boolean' },
}), c.listDays)

router.post('/', validateBody({
  academic_year: { ...ACADEMIC_YEAR_RULE, required: true },
  school_date: { type: 'date', required: true },
  is_instructional: { type: 'boolean' },
  description: { type: 'string', maxLen: 150 },
}), c.createDay)

// Weekdays = instructional, weekends / holidays = not. Existing dates are skipped.
router.post('/generate', validateBody({
  academic_year: { ...ACADEMIC_YEAR_RULE, required: true },
  start_date: { type: 'date', required: true },
  end_date: { type: 'date', required: true },
  holidays: { type: 'dateArray' },
}), c.generateDays)

router.put('/:id', idParam(), validateBody({
  is_instructional: { type: 'boolean', required: true },
  description: { type: 'string', maxLen: 150 },
}), c.updateDay)
router.delete('/:id', idParam(), c.deleteDay)

export default router
