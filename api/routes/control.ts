import { Router } from 'express'
import { ControlController } from '../controllers/ControlController.js'

const router = Router()
const controller = new ControlController()

router.post('/execute', async (req, res, next) => {
  try {
    await controller.executeCommand(req, res)
  } catch (err) {
    next(err)
  }
})
router.post('/', async (req, res, next) => {
  try {
    await controller.executeCommand(req, res)
  } catch (err) {
    next(err)
  }
})
router.get('/logs', (req, res) => controller.getControlLogs(req, res))

export default router
