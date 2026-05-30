import { Router } from 'express'
import { DashboardController } from '../controllers/DashboardController.js'

const router = Router()
const controller = new DashboardController()

router.get('/overview', (req, res) => controller.getOverview(req, res))

export default router
