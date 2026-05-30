import { Router } from 'express'
import { AreaController } from '../controllers/AreaController.js'

const router = Router()
const controller = new AreaController()

router.get('/', (req, res) => controller.getAreaTree(req, res))

export default router
