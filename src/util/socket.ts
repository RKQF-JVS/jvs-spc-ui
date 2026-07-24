/**
 * WebSocket 封装类（对齐 jvs-rules-ui）
 * 支持心跳保活、手动重连、消息回调
 */
export default class Socket {
  _websocket: WebSocket | null = null
  _methods: Function[] = []
  _timer: any = null

  constructor(url: string, token?: string, isToken?: boolean) {
    if (this._websocket) {
      this._websocket.close()
      this._websocket = null
    }
    if (!url && isToken && !token) return
    this._websocket = new WebSocket(url)
    this._methods = []
  }

  async init() {
    if (!this._websocket) return
    this._websocket.onopen = () => {
      this._sendBeat()
    }
    this._websocket.onmessage = (event: MessageEvent) => {
      this._websocketOnMessage(event)
    }
    this._websocket.onerror = () => {
      this._websocket?.close()
      this._websocket = null
    }
    this._websocket.onclose = () => {
      // 可在此处实现自动重连
    }
  }

  _websocketOnMessage(event: MessageEvent) {
    this._call(event)
  }

  addMethods(fns: Function[]) {
    this._methods = fns
  }

  reconnect() {
    if (this._timer) {
      clearInterval(this._timer)
      this._timer = null
    }
    if (this._websocket) {
      this._websocket.close()
      this._websocket = null
    }
    this.init()
  }

  async wsClose() {
    if (this._websocket) {
      this._websocket.close()
      this._websocket = null
    }
  }

  send(data: any) {
    if (this._websocket) {
      this._websocket.send(JSON.stringify(data))
    }
  }

  close() {
    if (this._timer) {
      clearInterval(this._timer)
      this._timer = null
    }
  }

  _call(...args: any[]) {
    for (let i = 0, l = this._methods.length; i < l; i++) {
      const fn = this._methods[i]
      if (typeof fn !== 'function') continue
      fn.apply(null, args)
    }
  }

  _sendBeat() {
    this._timer = setInterval(() => {
      const data = { cmd: 13, hbbyte: '1' }
      if (this._websocket && this._websocket.readyState == 1) {
        this._websocket.send(JSON.stringify(data))
      }
    }, 30 * 1000)
  }
}
