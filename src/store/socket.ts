import { defineStore } from 'pinia'
import { getStore, setStore } from '@/util/store'
import Socket from '@/util/socket'
import eventBus from '@/util/eventBus'

let wsUrl = ''
let messageUrl = ''
const WS = window.location.protocol == 'http:' ? 'ws' : 'wss'
if (import.meta.env.DEV) {
  messageUrl = `${WS}://10.0.0.200:10000`
  wsUrl = `${WS}://10.0.0.200:10000/im/`
} else {
  messageUrl = `${WS}://` + location.host
  wsUrl = `${WS}://` + location.host + '/im/'
}

export const useSocketStore = defineStore('socket', {
  state: () => ({
    $socket: null as Socket | null,
    socketMsg: {
      timeStamp: 0,
      type: '',
      data: {} as any,
      command: null as any,
    },
    $msgSocket: null as Socket | null,
    insideStatistic: getStore({ name: 'insideStatistic' }) || 0,
    messageSocketMsg: getStore({ name: 'remainingCount' }) || { remainingCount: 0 },
  }),
  getters: {},
  actions: {
    INIT(docId: string, callBack?: Function) {
      if (this.$socket) {
        if (!this.$socket._websocket || this.$socket._websocket.readyState === 3) {
          this.$socket = null
        }
      }
      if (this.$socket !== null) return
      const token = getStore({ name: 'access_token' })
      const userInfo = getStore({ name: 'userInfo' })
      if (!token) return
      const socketToken = 'Bearer ' + token
      this.$socket = new Socket(
        `${wsUrl}?logType=${encodeURI('default')}&value=${socketToken}`,
        token,
        true,
      )
      this.$socket.init()
      this.$socket.addMethods([
        (e: MessageEvent) => {
          if (e.type === 'close') {
            this.socketMsg = {
              timeStamp: e.timeStamp,
              type: e.type as any,
              data: 'socket已断开连接',
            }
            this.$socket = null
            return
          }
          try {
            const parseData = e.data ? JSON.parse(e.data) : JSON.parse(e as any)
            this.socketMsg = {
              timeStamp: e.timeStamp,
              type: parseData.type || e.type,
              data: parseData.data,
              command: parseData.command,
            }
            if (parseData.command === 'COMMAND_LOGIN_RESP') {
              callBack && callBack()
            }
            if (parseData.data?.cmd == 21) {
              try {
                const newData = JSON.parse(parseData.data?.content) || {}
                if (parseData.data.businessType === 'insideStatistic') {
                  this.insideStatistic = Number(newData.unreadCount)
                  eventBus.$emit('updateRemainingCount', this.insideStatistic)
                  setStore({ name: 'insideStatistic', content: Number(newData.unreadCount) })
                }
              } catch (err) {
                // 忽略解析错误
              }
            }
          } catch (error) {
            console.error(error)
          }
        },
      ])
    },

    MESSAGE_INIT(userId: string) {
      // 已禁用：站内信未读数通过主 socket cmd==21 推送
      return
    },

    SEND_MESSAGE(data: any) {
      if (this.$socket?._websocket && this.$socket?._websocket?.readyState == 1) {
        this.$socket.send(data)
      }
    },

    CLOSE() {
      if (this.$socket) {
        this.$socket.wsClose()
        this.$socket = null
      }
    },

    MESSAGE_CLOSE() {
      if (this.$msgSocket) {
        this.$msgSocket.wsClose()
        this.$msgSocket = null
      }
    },

    setMessageData(data: any) {
      this.messageSocketMsg = data
      setStore({ name: 'remainingCount', content: data })
    },
  },
})

export default useSocketStore
