import { Base64 } from 'js-base64'

// OAuth2 客户端配置（SPC 应用）
export const scope = 'server'
export const client_id = 'spc'
export const client_secret = 'spc'
export const grant_type = 'password'

// 存储 key 派生（基于 client_id）
let baseKey = Base64.encode(client_id)
let passwordKey = Base64.encode('jvs')

export const enCodeKey =
  baseKey.length == 16
    ? baseKey
    : baseKey.length > 16
      ? baseKey.slice(0, 16)
      : get16LenString(baseKey)

export const enCodePasswordKey =
  passwordKey.length == 16
    ? passwordKey
    : passwordKey.length > 16
      ? passwordKey.slice(0, 16)
      : get16LenString(passwordKey)

// 解密 key（基于 'jvs'）
let baseDecode = Base64.encode('jvs')
export const deCodeKey =
  baseDecode.length == 16
    ? baseDecode
    : baseDecode.length > 16
      ? baseDecode.slice(0, 16)
      : get16LenString(baseDecode)

/**
 * 字符串补齐到 16 位
 */
function get16LenString(str) {
  let len = 16 - str.length
  for (let i = 0; i < len; i++) {
    str += '0'
  }
  return str
}
