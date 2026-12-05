import { Router } from 'express'
import { validateBody, validateQuery, idParam } from '../middleware/validate.js'
import * as c from '../controllers/teacherController.js'

const router = Router()

const body = {
  first_name: { type: 'string', required: true, maxLen: 100 },
  last_name: { type: 'string', required: true, maxLen: 100 },
  email: { type: 'string', required: true, maxLen: 150, email: true },
  contact_number: { type: 'string', maxLen: 30 },
}

router.get('/', validateQuery({ q: { type: 'string', maxLen: 100 } }), c.listTeachers)
router.post('/', validateBody(body), c.createTeacher)
router.get('/:id', idParam(), c.getTeacher)
router.put('/:id', idParam(), validateBody(body), c.updateTeacher)
router.delete('/:id', idParam(), c.deleteTeacher)

export default router
