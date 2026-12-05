import { Router } from 'express'
import { validateBody, validateQuery, idParam } from '../middleware/validate.js'
import * as c from '../controllers/subjectController.js'

const router = Router()

const body = {
  subject_code: { type: 'string', required: true, maxLen: 30 },
  subject_name: { type: 'string', required: true, maxLen: 100 },
}

router.get('/', validateQuery({ q: { type: 'string', maxLen: 100 } }), c.listSubjects)
router.post('/', validateBody(body), c.createSubject)
router.get('/:id', idParam(), c.getSubject)
router.put('/:id', idParam(), validateBody(body), c.updateSubject)
router.delete('/:id', idParam(), c.deleteSubject)

export default router
