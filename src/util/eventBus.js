class EventBus {
  constructor() {
    this.event = Object.create(null)
  }
  $on(name, fn) {
    if (!this.event[name]) {
      this.event[name] = []
    }
    this.event[name].push(fn)
  }
  $emit(name, ...args) {
    this.event[name] &&
      this.event[name].forEach((fn) => {
        fn(...args)
      })
  }
  $once(name, fn) {
    const cb = (...args) => {
      fn.apply(this, args)
      this.$off(name, fn)
    }
    this.$on(name, cb)
  }
  $off(name, offcb) {
    if (this.event[name]) {
      let index = this.event[name].findIndex((fn) => {
        return offcb === fn
      })
      this.event[name].splice(index, 1)
      if (!this.event[name].length) {
        delete this.event[name]
      }
    }
  }
}
export default new EventBus()
