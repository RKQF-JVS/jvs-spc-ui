import request from './request'

/**
 * 获取用户资源标识（权限）
 */
export function getUserPermission() {
  return request({
    url: `/jvs-system/index/permission`,
    method: 'get',
  })
}

/**
 * 获取系统信息（名称/Logo/图标）
 */
export function getSystemInfo() {
  return request({
    url: `/jvs-system/index/base`,
    method: 'get',
  })
}

/**
 * 切换租户
 * @param tenantId 租户ID
 */
export const changeTenant = (tenantId) => {
  return request({
    url: `/jvs-system/index/refresh?tenantId=${tenantId}`,
    headers: {
      isToken: false,
    },
    method: 'get',
  })
}
