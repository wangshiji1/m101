import { Router } from 'express'
import { ReportController } from '../controllers/ReportController.js'

const router = Router()
const controller = new ReportController()

router.get('/energy', (req, res) => controller.getEnergyReport(req, res))
router.get('/operation', (req, res) => controller.getOperationReport(req, res))
router.get('/health', (req, res) => controller.getHealthReport(req, res))
router.get('/fault', (req, res) => controller.getFaultReport(req, res))

export default router
