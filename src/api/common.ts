import request from './request'
import { client_id } from '@/const/const'

/**
 * 获取当前用户信息的 token
 */
export const getToken = () => {
  return request({
    url: `/jvs-system/login/token`,
    method: 'get',
  })
}

/**
 * 获取登录域配置（含 SSO loginUrl）
 */
export const getLoginDomain = () => {
  return request({
    url: `/jvs-system/login/domain`,
    method: 'get',
  })
}

/**
 * 获取用户信息
 */
export const getUserInfo = () => {
  return request({
    url: `/jvs-system/index/user/info`,
    method: 'get',
  })
}

/**
 * 获取租户信息
 */
export const getTenantInfo = () => {
  return request({
    url: `/jvs-system/index/this/tenant`,
    method: 'get',
  })
}

/**
 * 获取租户列表
 */
export const getTenants = () => {
  return request({
    url: `/jvs-system/index/tenants`,
    method: 'get',
  })
}

/**
 * 用户退出登录
 */
export const handleLogOut = () => {
  return request({
    url: `/jvs-system/login/logout`,
    method: 'get',
  })
}

/**
 * 获取服务资源（导航）
 */
export const getDynamicResource = (): Promise<object> => {
  return request({
    url: `/jvs-system/navigation`,
    method: 'get',
    params: {
      client_id: client_id,
    },
  })
}

/**
 * 获取所有用户（根据id批量查询）
 */
export function getSelectedUsers(data: any) {
  return request({
    url: `/jvs-system/user/all`,
    method: 'post',
    data: data,
  })
}

/**
 * 根据类型返回树数据（角色/部门/岗位/群组）
 */
export function getUserTreeType(data: any) {
  return request({
    url: `/jvs-system/user/selected`,
    method: 'post',
    data: data,
  })
}

/**
 * 分页查询用户列表
 */
export function getUserListPage(params: any) {
  return request({
    url: `/jvs-system/user/selected/page`,
    method: 'post',
    data: params,
  })
}

/**
 * 服务资源排序（快捷导航排序）
 */
export const sortNavigation = (data: any) => {
  return request({
    url: `/jvs-system/navigation`,
    method: 'post',
    data: data,
  })
}

/**
 * 分页获取站内消息
 */
export function getInsideMessagePage(params: any) {
  return request({
    url: `/jvs-system/message/center/page/my/inside`,
    method: 'get',
    params: params,
  })
}

/**
 * 已读所有消息
 */
export function insideReadAll() {
  return request({
    url: `/jvs-system/message/center/inside/read/all`,
    method: 'post',
  })
}

/**
 * 删除所有消息
 */
export function delAll() {
  return request({
    url: `/jvs-system/message/center/inside/del/all`,
    method: 'delete',
    data: {},
  })
}

/**
 * 已读当前消息
 */
export function insideReadThis(insideId: string) {
  return request({
    url: `/jvs-system/message/center/inside/read/${insideId}`,
    method: 'post',
  })
}

/**
 * 获取未读消息数
 */
export const getUnreadMessageCount = () => {
  return request({
    url: `/jvs-system/message/center/user/unread/inside/count`,
    method: 'get',
  })
}
