import { validatenull } from '@/util/validate'
import website from '@/const/website'
import * as CryptoJS from 'crypto-js'
import { enCodeKey } from '@/const/webEncryDecryConst'

const keyName = website.key + '-'

/**
 * 存储 localStorage（带 AES 加密）
 */
export const setStore = (params = {}) => {
  let { name, content, type, reqEnc } = params
  name = keyName + name
  let obj = {
    dataType: typeof content,
    content: content,
    type: type,
    datetime: new Date().getTime(),
  }
  if (typeof content == 'string' || typeof content == 'object') {
    let bool = true
    if (typeof content == 'string' && !content) {
      bool = false
    }
    if (typeof content == 'object') {
      obj.content = JSON.stringify(obj.content)
    }
    if (bool && !reqEnc) {
      obj = encryption({
        data: obj,
        key: enCodeKey,
        param: ['content'],
      })
    }
  }
  localStorage.setItem(name, JSON.stringify(obj))
}

/**
 * 获取 localStorage（带 AES 解密）
 */
export const getStore = (params = {}) => {
  let { name, debug, type, reqEnc } = params
  name = keyName + name
  let obj = {},
    content
  obj = localStorage.getItem(name)
  if (validatenull(obj)) {
    if (type) {
      return
    } else {
      obj = localStorage.getItem(name)
    }
  } else {
    try {
      obj = JSON.parse(obj)
    } catch {
      return obj
    }
    if (debug) {
      return obj
    }
    try {
      if (obj.dataType == 'string' || obj.dataType == 'object') {
        if (!reqEnc) {
          obj = decryption({
            data: obj,
            key: enCodeKey,
            param: ['content'],
          })
        }
        if (obj.dataType == 'object') {
          obj.content = JSON.parse(obj.content)
        }
      }
    } catch (error) {
      removeItemAll('lib', 'allType', 'iconList', 'isMobile')
    }
    if (obj.dataType == 'string') {
      content = obj.content
    } else if (obj.dataType == 'number') {
      content = Number(obj.content)
    } else if (obj.dataType == 'boolean') {
      content = eval(obj.content)
    } else if (obj.dataType == 'object') {
      content = obj.content
    }
    return content
  }
}

/**
 * 删除 localStorage
 */
export const removeStore = (params = {}) => {
  let { name, type } = params
  name = keyName + name
  sessionStorage.removeItem(name)
  localStorage.removeItem(name)
}

/**
 * 全部移除 localStorage 和 sessionStorage（保留指定项）
 */
export const removeItemAll = (data, callback?) => {
  let localStorageObj = JSON.parse(JSON.stringify(localStorage))
  let sessionStorageObj = JSON.parse(JSON.stringify(sessionStorage))
  for (let key in localStorageObj) {
    if (data.indexOf(key.replace(keyName, '')) == -1) {
      localStorage.removeItem(key)
    }
  }
  for (let key in sessionStorageObj) {
    if (data.indexOf(key.replace(keyName, '')) == -1) {
      sessionStorage.removeItem(key)
    }
  }
  if (callback && typeof callback == 'function') {
    callback()
  }
}

/**
 * 加密处理
 */
export const encryption = (params) => {
  let { data, type, param, key } = params
  const result = JSON.parse(JSON.stringify(data))
  if (type === 'Base64') {
    param.forEach((ele) => {
      result[ele] = btoa(result[ele])
    })
  } else {
    param.forEach((ele) => {
      var data = result[ele]
      key = CryptoJS.enc.Utf8.parse(key)
      var iv = key
      var encrypted = CryptoJS.AES.encrypt(data, key, {
        iv: iv,
        mode: CryptoJS.mode.CBC,
        padding: CryptoJS.pad.Pkcs7,
      })
      result[ele] = encrypted.ciphertext.toString()
    })
  }
  return result
}

/**
 * 解密处理
 */
export const decryption = (params) => {
  let { data, type, param, key } = params
  const result = JSON.parse(JSON.stringify(data))
  if (type === 'Base64') {
    param.forEach((ele) => {
      result[ele] = btoa(result[ele])
    })
  } else {
    param.forEach((ele) => {
      var data = CryptoJS.enc.Base64.stringify(CryptoJS.enc.Hex.parse(result[ele]))
      key = CryptoJS.enc.Utf8.parse(key)
      var iv = key
      let decrypted = CryptoJS.AES.decrypt(data, key, {
        iv: iv,
        mode: CryptoJS.mode.CBC,
        padding: CryptoJS.pad.Pkcs7,
      })
      result[ele] = decrypted.toString(CryptoJS.enc.Utf8)
    })
  }
  return result
}

/**
 * 存储 sessionStorage
 */
export const setSessionStore = (params = {}) => {
  let { name, content, type } = params
  sessionStorage.setItem(name, JSON.stringify(content))
}

/**
 * 获取 sessionStorage
 */
export const getSessionStore = (params = {}) => {
  let { name, content, type } = params
  return JSON.parse(sessionStorage.getItem(name))
}

/**
 * 删除 sessionStorage
 */
export const delSessionStore = (params = {}) => {
  let { name, content, type } = params
  sessionStorage.removeItem(name)
}
