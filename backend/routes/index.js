import { Router } from 'express'
import { validateQuery, ACADEMIC_YEAR_RULE } from '../middleware/validate.js'
import { getDashboard } from '../controllers/dashboardController.js'
import { academicYears } from '../controllers/schoolDayController.js'

import studentRoutes from './studentRoutes.js'
import classSectionRoutes from './classSectionRoutes.js'
import teacherRoutes from './teacherRoutes.js'
import subjectRoutes from './subjectRoutes.js'
import enrollmentRoutes from './enrollmentRoutes.js'
import assessmentRoutes from './assessmentRoutes.js'
import resultRoutes from './resultRoutes.js'
import attendanceRoutes from './attendanceRoutes.js'
import schoolDayRoutes from './schoolDayRoutes.js'
import reportRoutes from './reportRoutes.js'

const router = Router()

router.get('/dashboard', validateQuery({ academic_year: ACADEMIC_YEAR_RULE }), getDashboard)
router.get('/academic-years', academicYears)

router.use('/students', studentRoutes)
router.use('/class-sections', classSectionRoutes)
router.use('/teachers', teacherRoutes)
router.use('/subjects', subjectRoutes)
router.use('/enrollments', enrollmentRoutes)
router.use('/assessments', assessmentRoutes)
router.use('/results', resultRoutes)
router.use('/attendance', attendanceRoutes)
router.use('/school-days', schoolDayRoutes)
router.use('/reports', reportRoutes)

export default router
