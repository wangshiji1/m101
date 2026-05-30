import { Router } from 'express'
import { WorkOrderController } from '../controllers/WorkOrderController.js'

const router = Router()
const controller = new WorkOrderController()

router.get('/', (req, res) => controller.list(req, res))
router.post('/', (req, res) => controller.create(req, res))
router.post('/batch', (req, res) => controller.batchCreate(req, res))
router.patch('/:id', (req, res) => controller.update(req, res))

export default router
