import express, {
  type Request,
  type Response,
  type NextFunction,
} from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import areaRoutes from './routes/areas.js'
import lampRoutes from './routes/lamps.js'
import controlRoutes from './routes/control.js'
import strategyRoutes from './routes/strategies.js'
import faultRoutes from './routes/faults.js'
import reportRoutes from './routes/reports.js'
import dashboardRoutes from './routes/dashboard.js'
import workOrderRoutes from './routes/workorders.js'

dotenv.config()

const app: express.Application = express()

app.use(cors())
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true, limit: '10mb' }))

app.use('/api/areas', areaRoutes)
app.use('/api/lamps', lampRoutes)
app.use('/api/control', controlRoutes)
app.use('/api/strategies', strategyRoutes)
app.use('/api/faults', faultRoutes)
app.use('/api/reports', reportRoutes)
app.use('/api/dashboard', dashboardRoutes)
app.use('/api/workorders', workOrderRoutes)

app.use(
  '/api/health',
  (req: Request, res: Response, next: NextFunction): void => {
    res.status(200).json({
      success: true,
      message: 'ok',
    })
  },
)

app.use((error: Error, req: Request, res: Response, next: NextFunction) => {
  res.status(500).json({
    success: false,
    error: 'Server internal error',
  })
})

app.use((req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    error: 'API not found',
  })
})

export default app
