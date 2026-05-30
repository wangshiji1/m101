import { Router } from 'express'
import { FaultController } from '../controllers/FaultController.js'

const router = Router()
const controller = new FaultController()

router.get('/stats', (req, res) => controller.getFaultStats(req, res))
router.get('/', (req, res) => controller.listFaults(req, res))
router.patch('/:id', (req, res) => controller.updateFault(req, res))

export default router
