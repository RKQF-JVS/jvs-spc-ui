/**
 * 打开链接（兼容 a 标签点击）
 */
export function openUrl(url, type, callBack) {
  let typeTemp = '_blank'
  if (type) {
    typeTemp = type
  }
  if (url) {
    let link = document.createElement('a')
    link.style.display = 'none'
    link.target = typeTemp
    link.href = url
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }
}

/**
 * 判断是否为移动端
 */
export function isMobile() {
  let flag = navigator.userAgent.match(
    /(phone|pad|pod|iPhone|iPod|ios|iPad|Android|Mobile|BlackBerry|IEMobile|MQQBrowser|JUC|Fennec|wOSBrowser|BrowserNG|WebOS|Symbian|Windows Phone)/i,
  )
  return flag
}
