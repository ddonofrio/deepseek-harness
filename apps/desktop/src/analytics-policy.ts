/** Desktop collection-policy stream over the authenticated Gateway; no renderer receives the Host cookie. */
import { randomUUID } from 'node:crypto'
import WebSocket from 'ws'
import { parseRemoteStreamServerMessage, REMOTE_STREAM_MUX_PATH } from '@deepseek-ai/dsh-api-gateway/stream-protocol'

/**
 * Follow the Host's product-analytics collection policy until disposed. The stream reconnects after a second; a
 * disconnected or failed stream publishes `false`, so no event is reported while the policy is unknown.
 * @param origin - Host Web origin.
 * @param cookie - Host authentication Cookie header for the WebSocket.
 * @param onEnabledChanged - collection-policy recipient.
 * @returns stream disposer, which publishes `false`.
 */
export function watchAnalyticsPolicy(origin: string, cookie: string, onEnabledChanged: (enabled: boolean) => void): () => void {
  let closed = false
  let socket: WebSocket | undefined
  let retry: ReturnType<typeof setTimeout> | undefined
  const connect = (): void => {
    const streamId = randomUUID()
    const url = new URL(REMOTE_STREAM_MUX_PATH, origin)
    url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:'
    socket = new WebSocket(url, { headers: { cookie, origin }, maxPayload: 65_536 })
    socket.on('open', () => {
      socket?.send(JSON.stringify({ type: 'open', streamId, endpoint: 'productAnalytics/watchPolicy', payload: { args: {} } }))
    })
    socket.on('message', (data) => {
      try {
        const bytes = Array.isArray(data) ? Buffer.concat(data) : Buffer.isBuffer(data) ? data : Buffer.from(data)
        const frame = parseRemoteStreamServerMessage(bytes.toString('utf8'))
        if (frame.streamId !== streamId) throw new Error('desktop analytics: unexpected stream')
        if (frame.type === 'item' && typeof frame.value === 'boolean') onEnabledChanged(frame.value)
        else {
          onEnabledChanged(false)
          socket?.close()
        }
      } catch {
        onEnabledChanged(false)
        socket?.close()
      }
    })
    socket.on('error', () => { socket?.close() })
    socket.on('close', () => {
      if (closed) return
      onEnabledChanged(false)
      retry = setTimeout(connect, 1000)
    })
  }
  connect()
  return () => { closed = true; onEnabledChanged(false); clearTimeout(retry); socket?.close() }
}
