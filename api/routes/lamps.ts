import { Router } from 'express'
import { LampController } from '../controllers/LampController.js'

const router = Router()
const controller = new LampController()

router.get('/', (req, res) => controller.queryLamps(req, res))
router.get('/:id', (req, res) => controller.getLampDetail(req, res))
router.get('/:id/realtime', (req, res) => controller.getRealtimeData(req, res))

export default router
