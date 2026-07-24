'use strict'

let watermark = {}

let setWatermark = (str, str1) => {
  let id = '1.23452384164.123412415'

  if (document.getElementById(id) !== null) {
    document.body.removeChild(document.getElementById(id))
  }

  let can = document.createElement('canvas')
  can.width = 400
  can.height = 200

  let cans = can.getContext('2d')
  cans.rotate((-15 * Math.PI) / 180)
  cans.font = '14px Vedana'
  cans.fillStyle = '#666'
  cans.textAlign = 'left'
  cans.textBaseline = 'Middle'
  cans.globalAlpha = 0.1
  cans.fillText(str, can.width / 3, can.height / 2)
  if (str1) {
    cans.fillText(str1, can.width / 3, can.height / 2.5)
  }

  let div = document.createElement('div')
  div.id = id
  div.style.pointerEvents = 'none'
  div.style.top = '60px'
  div.style.left = '0'
  div.style.position = 'fixed'
  div.style.zIndex = '100000'
  div.style.width = document.documentElement.clientWidth + 'px'
  div.style.height = document.documentElement.clientHeight - 60 + 'px'
  div.style.background = 'url(' + can.toDataURL('image/png') + ') left top repeat'
  document.body.appendChild(div)
  return id
}

// 该方法只允许调用一次
watermark.set = (str, str1) => {
  setWatermark(str, str1)
  window.onresize = () => {
    setWatermark(str, str1)
  }
}

watermark.clear = () => {
  let id = '1.23452384164.123412415'
  if (document.getElementById(id) !== null) {
    document.body.removeChild(document.getElementById(id))
  }
}

export default watermark
