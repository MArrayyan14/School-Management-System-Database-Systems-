import { Router } from 'express'
import { validateQuery, pagingSchema, ACADEMIC_YEAR_RULE } from '../middleware/validate.js'
import * as c from '../controllers/reportController.js'

const router = Router()

const section = {
  academic_year: ACADEMIC_YEAR_RULE,
  grade: { type: 'string', maxLen: 50 },
  section_name: { type: 'string', maxLen: 20 },
}

router.get('/attendance-summary', validateQuery({
  ...section,
  registration_no: { type: 'string', maxLen: 30 },
  enrollment_status: { type: 'enum', values: ['Active', 'Completed', 'Withdrawn'] },
}), c.attendanceSummary)
router.get('/section-attendance', validateQuery({ academic_year: ACADEMIC_YEAR_RULE }), c.sectionAttendance)
router.get('/low-attendance', validateQuery(section), c.lowAttendance)
router.get('/missing-attendance', validateQuery({
  grade: section.grade,
  section_name: section.section_name,
  from: { type: 'date' },
  to: { type: 'date' },
  ...pagingSchema,
}), c.missingAttendance)
router.get('/academic-history', validateQuery({
  registration_no: { type: 'string', maxLen: 30 },
  academic_year: ACADEMIC_YEAR_RULE,
}), c.academicHistory)
router.get('/assessment-performance', validateQuery({
  academic_year: ACADEMIC_YEAR_RULE,
  class_section_id: { type: 'int', min: 1 },
}), c.assessmentPerformance)

export default router
