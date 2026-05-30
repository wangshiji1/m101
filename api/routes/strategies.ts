import { Router } from 'express'
import { StrategyController } from '../controllers/StrategyController.js'

const router = Router()
const controller = new StrategyController()

router.get('/', (req, res) => controller.listStrategies(req, res))
router.post('/', (req, res) => controller.createStrategy(req, res))
router.put('/:id', (req, res) => controller.updateStrategy(req, res))
router.delete('/:id', (req, res) => controller.deleteStrategy(req, res))
router.patch('/:id/toggle', (req, res) => controller.toggleStrategy(req, res))
router.get('/:id/logs', (req, res) => controller.getStrategyLogs(req, res))

export default router
