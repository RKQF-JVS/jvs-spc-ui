/**
 * SPC 业务枚举与常量（与后端 enums 对齐）
 */

// 数据类型
export const dataTypeOptions = [
  { value: 'VARIABLE_GROUPED', label: '分组计量型' },
  { value: 'VARIABLE_SINGLE', label: '单值计量型' },
  { value: 'ATTRIBUTE_P', label: '不良率型' },
  { value: 'ATTRIBUTE_C', label: '缺陷数型' },
]

// 控制图类型（保留枚举，用于看板分布统计等场景）
export const chartTypeOptions = [
  { value: 'XBAR_R', label: '均值-极差控制图' },
  { value: 'XBAR_S', label: '均值-标准差控制图' },
  { value: 'I_MR', label: '单值-移动极差控制图' },
  { value: 'P_CHART', label: '不良率控制图' },
  { value: 'C_CHART', label: '缺陷数控制图' },
]

// 数据类型 → 控制图类型 映射（控制图类型由数据类型派生，无需用户选择）
export const dataTypeToChartType: Record<string, string> = {
  VARIABLE_GROUPED: 'XBAR_R',
  VARIABLE_SINGLE: 'I_MR',
  ATTRIBUTE_P: 'P_CHART',
  ATTRIBUTE_C: 'C_CHART',
}

// 数据类型 → 包含的子图列表（与后端 Calculator 产出的 SubChart 一致）
export const dataTypeToSubCharts: Record<string, string[]> = {
  VARIABLE_GROUPED: ['Xbar图', 'R图', 'S图'],
  VARIABLE_SINGLE: ['I图', 'MR图'],
  ATTRIBUTE_P: ['P图'],
  ATTRIBUTE_C: ['C图'],
}

// 抽样方式
export const samplingMethodOptions = [
  { value: 'BY_TIME', label: '按时间' },
  { value: 'BY_BATCH', label: '按批次' },
  { value: 'BY_SEQUENCE', label: '按导入顺序' },
  { value: 'BY_OUTPUT', label: '按产量' },
]

// 超出数据舍弃策略
export const overflowStrategyOptions = [
  { value: 'HEAD', label: '取头部，舍弃尾部' },
  { value: 'TAIL', label: '取尾部，舍弃头部' },
]

// 检测项目状态
export const inspectionStatusOptions = [
  { value: 'ENABLED', label: '启用' },
  { value: 'DISABLED', label: '停用' },
]

// 检测项运行状态（与后端 InspectionStatusEnum 对齐）
export const runtimeStatusOptions = [
  { value: 'NORMAL', label: '正常' },
  { value: 'WARNING', label: '预警' },
  { value: 'ABNORMAL', label: '异常' },
]

// 运行状态标签颜色映射
export const runtimeStatusTagType: Record<string, string> = {
  NORMAL: 'success',
  WARNING: 'warning',
  ABNORMAL: 'danger',
}

// 异常工单状态
export const abnormalStatusOptions = [
  { value: 'PENDING', label: '待确认' },
  { value: 'PROCESSING', label: '处理中' },
  { value: 'CLOSED', label: '已关闭' },
]

// 数据源类型
export const dataSourceTypeOptions = [
  { value: 'EXCEL_IMPORT', label: 'Excel导入' },
  { value: 'MQTT_STREAM', label: 'MQTT数据流' },
  { value: 'OPC_UA', label: 'OPC UA' },
  { value: 'MANUAL', label: '手动录入' },
]

// 判异规则（8条）
export const abnormalRuleOptions = [
  { value: 'RULE_1', label: '1点落在控制限外' },
  { value: 'RULE_2', label: '连续9点落在中心线同一侧' },
  { value: 'RULE_3', label: '连续6点递增或递减' },
  { value: 'RULE_4', label: '连续14点交替上下' },
  { value: 'RULE_5', label: '连续3点中有2点落在A区外' },
  { value: 'RULE_6', label: '连续5点中有4点落在B区外' },
  { value: 'RULE_7', label: '连续15点落在C区（中心区）' },
  { value: 'RULE_8', label: '连续8点落在C区外' },
]

// 树形节点类型
export const treeNodeTypeOptions = [
  { value: 'PRODUCT', label: '产品' },
  { value: 'PROCESS', label: '工序' },
  { value: 'ITEM', label: '检测项目' },
]

// 状态标签颜色映射
export const statusTagType = {
  ENABLED: 'success',
  DISABLED: 'info',
  PENDING: 'danger',
  PROCESSING: 'warning',
  CLOSED: 'info',
}

// 根据枚举值获取标签文案
export function getOptionLabel(options:any, value:any) {
  const item = options.find((o:any) => o.value === value)
  return item ? item.label : value || '-'
}
