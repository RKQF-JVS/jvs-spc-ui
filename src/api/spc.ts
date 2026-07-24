import request from './request'

/* ============ 产品管理 ============ */

/** 产品-工序-检测项目树形目录 */
export const getProductTree = () => {
  return request({ url: '/jvs-spc/product/tree', method: 'get' })
}

/** 新增产品 */
export const productAdd = (data) => {
  return request({ url: '/jvs-spc/product', method: 'post', data })
}

/** 修改产品 */
export const productUpdate = (data) => {
  return request({ url: '/jvs-spc/product', method: 'put', data })
}

/** 删除产品 */
export const productDelete = (id) => {
  return request({ url: `/jvs-spc/product/${id}`, method: 'delete' })
}

/* ============ 工序管理 ============ */

/** 根据产品ID查询工序列表 */
export const processList = (productId) => {
  return request({ url: `/jvs-spc/process/list/${productId}`, method: 'get' })
}

/** 新增工序 */
export const processAdd = (data) => {
  return request({ url: '/jvs-spc/process', method: 'post', data })
}

/** 修改工序 */
export const processUpdate = (data) => {
  return request({ url: '/jvs-spc/process', method: 'put', data })
}

/** 删除工序 */
export const processDelete = (id) => {
  return request({ url: `/jvs-spc/process/${id}`, method: 'delete' })
}

/* ============ 检测项目管理 ============ */

/** 根据工序ID查询检测项目列表 */
export const inspectionItemList = (processId) => {
  return request({ url: `/jvs-spc/inspection/item/list/${processId}`, method: 'get' })
}

/** 检测项目详情 */
export const inspectionItemDetail = (id) => {
  return request({ url: `/jvs-spc/inspection/item/${id}`, method: 'get' })
}

/** 新增检测项目 */
export const inspectionItemAdd = (data) => {
  return request({ url: '/jvs-spc/inspection/item', method: 'post', data })
}

/** 修改检测项目 */
export const inspectionItemUpdate = (data) => {
  return request({ url: '/jvs-spc/inspection/item', method: 'put', data })
}

/** 单独保存权限配置 */
export const inspectionItemSavePermission = (data: { itemId: string; roleType: boolean; role: any[] }) => {
  return request({ url: '/jvs-spc/inspection/item/permission', method: 'put', data })
}

/** 单独保存消息通知配置 */
export const inspectionItemSaveMessageConfig = (data: { itemId: string; configs: any[] }) => {
  return request({ url: '/jvs-spc/inspection/item/message-config', method: 'put', data })
}

/** 删除检测项目 */
export const inspectionItemDelete = (id) => {
  return request({ url: `/jvs-spc/inspection/item/${id}`, method: 'delete' })
}

/* ============ 控制图与异常检测 ============ */

/** 生成控制图（含异常标记，支持时间范围筛选） */
export const generateChart = (inspectionItemId:string, params?: { startTime?: string; endTime?: string; timeField?: string }) => {
  return request({ url: `/jvs-spc/chart/generate/${inspectionItemId}`, method: 'get', params })
}

/** 固化控制限（基于当前数据计算并保存） */
export const fixLimits = (inspectionItemId:string) => {
  return request({ url: `/jvs-spc/chart/limit/fix/${inspectionItemId}`, method: 'post' })
}

/** 解除固化控制限 */
export const unfixLimits = (inspectionItemId:string) => {
  return request({ url: `/jvs-spc/chart/limit/unfix/${inspectionItemId}`, method: 'post' })
}

/** 手动固化控制限（用户指定UCL/CL/LCL） */
export const manualFixLimits = (inspectionItemId:string, limits) => {
  return request({ url: `/jvs-spc/chart/limit/manual-fix/${inspectionItemId}`, method: 'post', data: limits })
}

/** 查询固化状态与固化值 */
export const getLimitStatus = (inspectionItemId:string) => {
  return request({ url: `/jvs-spc/chart/limit/status/${inspectionItemId}`, method: 'get' })
}

export const recalculateLimit = (inspectionItemId:string) => {
  return request({ url: `/jvs-spc/chart/recalculate/limit/${inspectionItemId}`, method: 'post' })
}
/* ============ 异常处理中心 ============ */

/** 异常列表分页查询 */
export const abnormalPage = (params) => {
  return request({ url: '/jvs-spc/abnormal/page', method: 'get', params })
}

/** 根据检测项ID分页查询异常列表 */
export const abnormalPageByItem = (inspectionItemId, params) => {
  return request({ url: `/jvs-spc/abnormal/pageByItem/${inspectionItemId}`, method: 'get', params })
}

/** 根据检测项ID查询异常统计 */
export const abnormalStatsByItem = (inspectionItemId) => {
  return request({ url: `/jvs-spc/abnormal/statsByItem/${inspectionItemId}`, method: 'get' })
}

/** 异常详情 */
export const abnormalDetail = (id) => {
  return request({ url: `/jvs-spc/abnormal/detail/${id}`, method: 'get' })
}

/** 异常确认 */
export const abnormalConfirm = (data) => {
  return request({ url: '/jvs-spc/abnormal/confirm', method: 'post', data })
}

/** 异常定位 */
export const abnormalAnalysis = (data) => {
  return request({ url: '/jvs-spc/abnormal/analysis', method: 'post', data })
}

/** 查询处理记录 */
export const abnormalListHandle = (abnormalRecordId) => {
  return request({ url: `/jvs-spc/abnormal/list/handle/${abnormalRecordId}`, method: 'get' })
}

/** 异常处理 */
export const abnormalHandle = (data) => {
  return request({ url: '/jvs-spc/abnormal/handle', method: 'post', data })
}

/** 关闭异常工单 */
export const abnormalClose = (abnormalRecordId) => {
  return request({ url: `/jvs-spc/abnormal/close/${abnormalRecordId}`, method: 'post' })
}

/** 看板-指标卡片 */
export const abnormalDashboardStats = () => {
  return request({ url: '/jvs-spc/abnormal/dashboard/stats', method: 'get' })
}

/** 看板-我的待处理列表 */
export const abnormalMyPending = () => {
  return request({ url: '/jvs-spc/abnormal/dashboard/myPending', method: 'get' })
}

/** 看板-异常趋势(近7天) */
export const abnormalTrend = () => {
  return request({ url: '/jvs-spc/abnormal/dashboard/trend', method: 'get' })
}

/** 看板-等级分布 */
export const abnormalLevelDistribution = () => {
  return request({ url: '/jvs-spc/abnormal/dashboard/levelDistribution', method: 'get' })
}

/** 看板-触发规则分布 */
export const abnormalRuleDistribution = () => {
  return request({ url: '/jvs-spc/abnormal/dashboard/ruleDistribution', method: 'get' })
}

/** 文件上传到MinIO */
export const uploadFile = (file, path = '/spc/abnormal/') => {
  const formData = new FormData()
  formData.append('file', file)
  formData.append('path', path)
  return request({
    url: '/jvs-system/upload',
    method: 'post',
    data: formData
  })
}

/* ============ 数据导入 ============ */

/** 导入Excel数据 */
export const importExcel = (inspectionItemId, file) => {
  const formData = new FormData()
  formData.append('file', file)
  return request({
    url: `/jvs-spc/data/import/excel/${inspectionItemId}`,
    method: 'post',
    data: formData,
    // 不手动设置 Content-Type，由 axios 自动生成带 boundary 的 multipart 头
  })
}

/** 查询检测项的导入历史 */
export const getImportHistory = (inspectionItemId) => {
  return request({ url: `/jvs-spc/data/import/history/list/${inspectionItemId}`, method: 'get' })
}

/** 下载导入的历史文件 */
export const downloadImportFile = (id) => {
  return request({
    url: `/jvs-spc/data/import/history/download/${id}`,
    method: 'get',
    responseType: 'blob'
  })
}

/* ============ 看板 ============ */

/** 总览看板 */
export const dashboardOverview = () => {
  return request({ url: '/jvs-spc/dashboard/overview', method: 'get' })
}

/** 下载Excel模板（按图表类型，返回文件流） */
export function downloadTemplate(type: string) {
  return request({
    url: `/jvs-spc/dashboard/template/${encodeURIComponent(type)}`,
    method: 'get',
    responseType: 'blob',
  })
}
