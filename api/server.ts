import app from './app.js'
import { initDatabase } from './database.js'
import { wsManager } from './websocket.js'
import { SimulatorService } from './services/SimulatorService.js'

const PORT = process.env.PORT || 3001

initDatabase()

const server = app.listen(PORT, () => {
  console.log(`Server ready on port ${PORT}`)
})

wsManager.init(server)

const simulator = new SimulatorService()
simulator.start()

process.on('SIGTERM', () => {
  console.log('SIGTERM signal received')
  simulator.stop()
  server.close(() => {
    console.log('Server closed')
    process.exit(0)
  })
})

process.on('SIGINT', () => {
  console.log('SIGINT signal received')
  simulator.stop()
  server.close(() => {
    console.log('Server closed')
    process.exit(0)
  })
})

export default app
