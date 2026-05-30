import { WebSocketServer, WebSocket } from 'ws'
import type { Server } from 'http'

class WebSocketManager {
  private wss: WebSocketServer | null = null
  private clients: Set<WebSocket> = new Set()

  init(server: Server): void {
    this.wss = new WebSocketServer({ server, path: '/ws' })
    this.wss.on('connection', (ws) => {
      this.clients.add(ws)
      ws.on('close', () => this.clients.delete(ws))
      ws.on('error', () => this.clients.delete(ws))
    })
  }

  broadcast(event: { type: string; data: any }): void {
    const msg = JSON.stringify(event)
    for (const client of this.clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(msg)
      }
    }
  }

  getClientCount(): number {
    return this.clients.size
  }
}

export const wsManager = new WebSocketManager()
