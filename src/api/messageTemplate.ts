import request from '@/api/request'

/** 分页查询消息模板 */
export const getMessageTemplatePage = (params: { current?: number; size?: number; name?: string; type?: string }) => {
  return request({ url: '/jvs-spc/message/template/page', method: 'get', params })
}

/** 查询全部消息模板（简要列表） */
export const getMessageTemplateList = () => {
  return request({ url: '/jvs-spc/message/template/list', method: 'get' })
}

/** 查询消息模板详情 */
export const getMessageTemplateDetail = (id: string) => {
  return request({ url: `/jvs-spc/message/template/details/${id}`, method: 'get' })
}

/** 新增消息模板 */
export const createMessageTemplate = (data: any) => {
  return request({ url: '/jvs-spc/message/template/save', method: 'post', data })
}

/** 修改消息模板 */
export const editMessageTemplate = (data: any) => {
  return request({ url: '/jvs-spc/message/template/edit', method: 'put', data })
}

/** 删除消息模板 */
export const deleteMessageTemplate = (id: string) => {
  return request({ url: `/jvs-spc/message/template/del/${id}`, method: 'put' })
}

/** 获取阿里云短信模板列表（从 jvs-system 平台配置拉取） */
export const getSmsTemplateList = (isNew = false) => {
  return request({
    url: '/jvs-system/platform/config/sms/message',
    method: 'get',
    params: { new: isNew, pageIndex: 1, pageSize: 500 },
  })
}

/** 获取微信公众号模板列表（从 jvs-system 平台配置拉取） */
export const getWxmpTemplateList = (isNew = false) => {
  return request({
    url: '/jvs-system/platform/config/wxmp/message',
    method: 'get',
    params: { new: isNew },
  })
}
