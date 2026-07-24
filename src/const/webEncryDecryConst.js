import { Base64 } from 'js-base64'

const client_id = `${navigator.userAgent}`
let baseKey = Base64.encode(client_id)
export const enCodeKey =
  baseKey.length == 16
    ? baseKey
    : baseKey.length > 16
      ? baseKey.slice(0, 16)
      : get16LenString(baseKey)

function get16LenString(str) {
  let len = 16 - str.length
  for (let i = 0; i < len; i++) {
    str += '0'
  }
  return str
}
