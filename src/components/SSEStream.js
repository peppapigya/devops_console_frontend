/**
 * SSEStream.js - SSE 长连接工具类
 * 封装 EventSource 的连接、事件分发、重连、关闭逻辑
 */

export class SSEStream {
  constructor(url, token) {
    this.url = url
    this.token = token
    this.handlers = {}  // type -> [callback]
    this.es = null
    this.closed = false
    this._reconnectTimer = null
    this._reconnectCount = 0
    this._maxReconnect = 3
    this.lastEventId = 0
  }

  /**
   * 开始监听
   */
  connect() {
    if (this.closed) return
    // 将 token 附加到 URL query 参数（SSE 不支持自定义 header）
    const params = new URLSearchParams()
    if (this.token) params.set('token', this.token)
    if (this.lastEventId > 0) params.set('since_id', String(this.lastEventId))
    const query = params.toString()
    const url = query ? `${this.url}?${query}` : this.url
    this.es = new EventSource(url)

    this.es.onmessage = (e) => {
      try {
        if (e.lastEventId) {
          const parsed = Number(e.lastEventId)
          if (!Number.isNaN(parsed) && parsed > this.lastEventId) {
            this.lastEventId = parsed
          }
        }
        const event = JSON.parse(e.data)
        this._dispatch(event.type, event)
        // 关闭标志
        if (event.type === 'done' || event.type === 'error') {
          this.close()
        }
      } catch (err) {
        // 忽略非 JSON 的心跳行
      }
    }

    this.es.onerror = () => {
      if (!this.closed && this._reconnectCount < this._maxReconnect) {
        this._reconnectCount++
        this._reconnectTimer = setTimeout(() => {
          this.es?.close()
          this.connect()
        }, 2000 * this._reconnectCount)
      } else {
        this._dispatch('error', { type: 'error', payload: { message: 'SSE 连接断开' } })
        this.close()
      }
    }

    // 监听服务器端 close 自定义事件
    this.es.addEventListener('close', () => {
      this.close()
    })
  }

  /**
   * 注册事件监听器
   * @param {string} type - 事件类型（thinking|plan|action_start|action_output|action_result|wait_confirm|session_update|done|error）
   * @param {Function} handler - 回调函数，接收完整的 SSEEvent 对象
   */
  on(type, handler) {
    if (!this.handlers[type]) {
      this.handlers[type] = []
    }
    this.handlers[type].push(handler)
    return this // 支持链式调用
  }

  /**
   * 移除事件监听器
   */
  off(type, handler) {
    if (this.handlers[type]) {
      this.handlers[type] = this.handlers[type].filter(h => h !== handler)
    }
    return this
  }

  /**
   * 关闭连接并清理资源
   */
  close() {
    this.closed = true
    if (this._reconnectTimer) {
      clearTimeout(this._reconnectTimer)
    }
    if (this.es) {
      this.es.close()
      this.es = null
    }
  }

  _dispatch(type, event) {
    const handlers = this.handlers[type] || []
    const wildcardHandlers = this.handlers['*'] || []
    ;[...handlers, ...wildcardHandlers].forEach(h => {
      try { h(event) } catch (err) { console.error('SSE handler error:', err) }
    })
  }
}

/**
 * 创建并自动连接 SSE 流
 * @param {string} sessionId
 * @param {string} baseURL - 后端地址（可从 vite.config 代理或 env 获取）
 * @param {string} token - JWT token
 */
export function createSSEStream(sessionId, token) {
  const stream = new SSEStream(`/api/v1/mcp/session/${sessionId}/stream`, token)
  stream.connect()
  return stream
}
