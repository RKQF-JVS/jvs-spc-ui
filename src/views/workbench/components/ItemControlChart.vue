<template>
  <div class="tab-pane-content chart-pane-layout">
    <!-- 顶部过滤栏 -->
    <div class="chart-filter-bar">
      <div class="left-filters">
        <span class="filter-label">显示范围</span>
        <el-select v-model="chartTimeField" placeholder="时间类型" size="small" style="width: 120px;" @change="handleGenerateChart">
          <el-option label="录入时间" value="CREATE" />
          <el-option label="检测时间" value="INSPECT" />
        </el-select>
        <el-date-picker
          v-model="chartTimeRange"
          type="datetimerange"
          range-separator="~"
          start-placeholder="开始时间"
          end-placeholder="结束时间"
          size="small"
          style="width: 320px; margin-left: 8px;"
          value-format="YYYY-MM-DD HH:mm:ss"
          @change="handleGenerateChart"
        />
      </div>
      <div class="right-handles">
        <el-tooltip content="刷新数据" placement="top">
          <el-button size="default" :icon="RefreshRight" @click="handleGenerateChart" />
        </el-tooltip>
        <el-tooltip content="控制限固化设置" placement="top">
          <el-button size="default" :icon="Setting" @click="openLimitDialog" />
        </el-tooltip>
      </div>
    </div>

    <div class="chart-two-column">
      <!-- 左侧控制图表 -->
      <div class="charts-left-column">
        <div v-if="chartResult">
          <div
            v-for="(sub, idx) in chartResult.subCharts"
            :key="idx"
            class="chart-item"
          >
            <div class="chart-header">
              <span class="spc-section-title">
                <el-icon style="margin-right: 6px; font-size: 14px; color: #606266; vertical-align: -1px;">
                   <svg>
                    <use xlink:href="#icon-biaotitubiao"></use>
                  </svg>
                </el-icon>
                {{ sub.name }}</span>
            </div>
            <div :ref="(el) => setChartRef(el, idx)" class="chart-body-echarts"></div>
          </div>
        </div>
        <el-empty v-else v-loading="chartLoading" description="暂无数据" />
      </div>

      <!-- 右侧指标状态卡片 -->
      <div class="metrics-right-column">
        <div class="metric-sidebar-card">
          <!-- 样本统计 -->
          <div class="stat-grid">
            <div class="stat-cell">
              <span class="stat-label">总组数</span>
              <span class="stat-value">{{ chartStats.total }}</span>
            </div>
            <div class="stat-cell">
              <span class="stat-label">受控样本</span>
              <span class="stat-value">{{ chartStats.normal }}</span>
            </div>
            <div class="stat-cell">
              <span class="stat-label">预警样本</span>
              <span class="stat-value" style="color: #e6a23c">{{ chartStats.warning }}</span>
            </div>
            <div class="stat-cell">
              <span class="stat-label">失控样本</span>
              <span class="stat-value" style="color: #f56c6c">{{ chartStats.abnormal }}</span>
            </div>
          </div>
          <!-- 过程参数 -->
          <div class="stat-grid" v-if="chartResult?.capability">
            <div class="stat-cell">
              <span class="stat-label">平均值 (X̄)</span>
              <span class="stat-value">{{ chartResult.capability.mean != null ? fmt(chartResult.capability.mean) : '-' }}</span>
            </div>
            <div class="stat-cell">
              <span class="stat-label">标准差 (σ)</span>
              <span class="stat-value">{{ chartResult.capability.sigma != null ? fmt(chartResult.capability.sigma) : '-' }}</span>
            </div>
            <div class="stat-cell" v-if="chartResult.capability.maxValue != null">
              <span class="stat-label">最大值</span>
              <span class="stat-value">{{ fmt(chartResult.capability.maxValue) }}</span>
            </div>
            <div class="stat-cell" v-if="chartResult.capability.minValue != null">
              <span class="stat-label">最小值</span>
              <span class="stat-value">{{ fmt(chartResult.capability.minValue) }}</span>
            </div>
            <div class="stat-cell" v-if="chartResult.capability.rangeValue != null">
              <span class="stat-label">极差 (R)</span>
              <span class="stat-value">{{ fmt(chartResult.capability.rangeValue) }}</span>
            </div>
          </div>
          <!-- 过程能力指数 -->
          <div class="stat-grid">
            <div class="stat-cell">
              <span class="stat-label">Cp</span>
              <span class="stat-value green" :class="cpLevel(chartResult?.capability?.cp)">{{ chartResult?.capability?.cp != null ? fmt(chartResult.capability.cp) : '-' }}</span>
            </div>
            <div class="stat-cell">
              <span class="stat-label">Cpk</span>
              <span class="stat-value orange" :class="cpLevel(chartResult?.capability?.cpk)">{{ chartResult?.capability?.cpk != null ? fmt(chartResult.capability.cpk) : '-' }}</span>
            </div>
            <div class="stat-cell" v-if="chartResult?.capability?.ppm != null">
              <span class="stat-label">不良率 (PPM)</span>
              <span class="stat-value">{{ chartResult.capability.ppm }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 控制限固化弹窗 -->
    <el-dialog v-model="limitDialogVisible" width="600px" :show-close="false" append-to-body modal-class="dialog-center">
      <template #header>
        <div class="custom-dialog-header">
          <div class="title-box">
            <div class="title-tag"></div>
            <div class="custom-dialog-title">控制限固化设置</div>
          </div>
          <el-icon class="close-icon" @click="limitDialogVisible = false"><Close /></el-icon>
        </div>
      </template>
      <div class="custom-dialog-body">
        <div style="padding: 10px 0;">
          <!-- 固化状态 -->
          <div class="limit-status-banner" :class="limitFixed ? 'is-fixed' : 'is-unfixed'">
            <el-icon size="20">
              <Lock v-if="limitFixed" />
              <Unlock v-else />
            </el-icon>
            <span style="margin-left: 8px;">
              {{ limitFixed ? '控制限已固化（基于当前数据锁定，新数据不改变控制限）' : '控制限未固化（随新数据自动重新计算）' }}
            </span>
          </div>

          <!-- 已固化的控制限数值表 -->
          <div v-if="limitFixed && fixedLimits.length" style="margin-top: 20px;">
            <div class="spc-section-title" style="margin-bottom: 12px;">当前固化控制限</div>
            <el-table :data="fixedLimits" border size="small" style="width: 100%" header-row-class-name="custom-table-header-class">
              <el-table-column label="子图" prop="subChartName" min-width="120" />
              <el-table-column label="CL（中心线）" min-width="130">
                <template #default="{ row }">{{ fmt(row.cl) }}</template>
              </el-table-column>
              <el-table-column label="UCL（上控制限）" min-width="140">
                <template #default="{ row }">{{ fmt(row.ucl) }}</template>
              </el-table-column>
              <el-table-column label="LCL（下控制限）" min-width="140">
                <template #default="{ row }">{{ fmt(row.lcl) }}</template>
              </el-table-column>
            </el-table>
          </div>

          <!-- 未固化时：展示当前数据计算出的控制限预览 -->
          <div v-if="!limitFixed && currentLimitsPreview.length" style="margin-top: 20px;">
            <div class="spc-section-title" style="margin-bottom: 12px;">当前控制限（基于已有数据计算）</div>
            <el-table :data="currentLimitsPreview" border size="small" style="width: 100%" header-row-class-name="custom-table-header-class">
              <el-table-column label="子图" prop="subChartName" min-width="120" />
              <el-table-column label="CL（中心线）" min-width="130">
                <template #default="{ row }">{{ fmt(row.cl) }}</template>
              </el-table-column>
              <el-table-column label="UCL（上控制限）" min-width="140">
                <template #default="{ row }">{{ fmt(row.ucl) }}</template>
              </el-table-column>
              <el-table-column label="LCL（下控制限）" min-width="140">
                <template #default="{ row }">{{ fmt(row.lcl) }}</template>
              </el-table-column>
            </el-table>
          </div>

          <!-- 未固化时的说明 -->
          <div v-if="!limitFixed" style="margin-top: 16px; padding: 12px; background: var(--jvs-background); border-radius: 6px; color: var(--jvs-placeholder-color); font-size: 13px; line-height: 1.8;">
            <div style="margin-bottom: 6px;"><span class="require">*</span> 什么是控制限固化？</div>
            将基于当前已有的检测数据计算出的控制限（UCL/CL/LCL）锁定保存。固化后，即使后续上传新的检测数据，控制限也不会再发生变化，便于长期稳定监控。
          </div>
        </div>
      </div>
      <template #footer>
        <div class="custom-dialog-footer">
          <el-button @click="limitDialogVisible = false">关闭</el-button>
          <el-button v-if="!limitFixed" type="primary" :loading="limitActionLoading" @click="handleFixLimits">固化控制限</el-button>
          <el-button v-else type="danger" :loading="limitActionLoading" @click="handleUnfixLimits">解除固化</el-button>
        </div>
      </template>
    </el-dialog>

    <!-- 手动设置控制限弹窗 -->
    <el-dialog v-model="manualLimitDialogVisible" width="650px" :show-close="false" append-to-body modal-class="dialog-center">
      <template #header>
        <div class="custom-dialog-header">
          <div class="title-box">
            <div class="title-tag"></div>
            <div class="custom-dialog-title">手动设置控制限</div>
          </div>
          <el-icon class="close-icon" @click="manualLimitDialogVisible = false"><Close /></el-icon>
        </div>
      </template>
      <div class="custom-dialog-body">
        <div style="padding: 10px 0;">
          <div style="margin-bottom: 12px; color: var(--jvs-placeholder-color); font-size: 13px;">
            手动填写各子图的控制限，保存后将作为固化值使用。
          </div>
          <el-table :data="manualLimitRows" border size="small" style="width: 100%" header-row-class-name="custom-table-header-class">
            <el-table-column label="子图" prop="subChartName" width="120" />
            <el-table-column label="UCL" min-width="150">
              <template #default="{ row }"><el-input-number v-model="row.ucl" :controls="false" :precision="3" :step="0.001" style="width: 100%" /></template>
            </el-table-column>
            <el-table-column label="CL" min-width="150">
              <template #default="{ row }"><el-input-number v-model="row.cl" :controls="false" :precision="3" :step="0.001" style="width: 100%" /></template>
            </el-table-column>
            <el-table-column label="LCL" min-width="150">
              <template #default="{ row }"><el-input-number v-model="row.lcl" :controls="false" :precision="3" :step="0.001" style="width: 100%" /></template>
            </el-table-column>
          </el-table>
        </div>
      </div>
      <template #footer>
        <div class="custom-dialog-footer">
          <el-button @click="manualLimitDialogVisible = false">取消</el-button>
          <el-button type="primary" :loading="manualLimitSaving" @click="submitManualLimits">保存并固化</el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { ElNotification, ElMessageBox } from 'element-plus'
import { RefreshRight, Setting, Lock, Unlock, Close } from '@element-plus/icons-vue'
import * as echarts from 'echarts'
import {
  generateChart,
  fixLimits, unfixLimits, manualFixLimits, getLimitStatus
} from '@/api/spc'

// 定义 Props 属性
const props = defineProps<{
  itemId: string
  fixedLimitIs:boolean
  subgroupSize: number
  dataType: string
}>()

// 定义 Emits 事件
const emit = defineEmits<{
  (e: 'limit-changed'): void
}>()

// 过滤状态
const chartTimeRange = ref<[string, string] | null>(null)
const chartTimeField = ref<string>('CREATE')

// 图表加载与结果
const chartResult = ref<any>(null)
const chartLoading = ref(false)

// 固化控制限状态
const limitDialogVisible = ref(false)
const fixedLimits = ref<any[]>([])
const limitFixed = ref<boolean>(props.fixedLimitIs || false)
const limitActionLoading = ref(false)

// 当前数据计算出的控制限预览（未固化时展示，供用户确认后再固化）
const currentLimitsPreview = computed(() => {
  const subs = chartResult.value?.subCharts
  if (!subs || !subs.length) return []
  return subs.map((sub: any) => ({
    subChartName: sub.name || '-',
    cl: sub.cl,
    ucl: sub.ucl,
    lcl: sub.lcl
  }))
})

// 手动控制限状态
const manualLimitDialogVisible = ref(false)
const manualLimitRows = ref<any[]>([])
const manualLimitSaving = ref(false)

// ECharts 实例与元素绑定容器
const chartRefs = ref<HTMLElement[]>([])
const chartInstances = ref<echarts.ECharts[]>([])

function setChartRef(el: any, idx: number) {
  if (el) {
    chartRefs.value[idx] = el
  }
}

// 监听 itemId 的变化仅做数据和过滤重置，不进行即时网络请求
watch(() => props.itemId, (newVal) => {
  chartResult.value = null
  chartTimeRange.value = null
  fixedLimits.value = []
})

// 监听 props.fixedLimitIs 变化以实时同步本地固化状态
watch(() => props.fixedLimitIs, (newVal) => {
  limitFixed.value = newVal || false
}, { immediate: true })

// 业务用途：主动拉取控制图相关的所有数据与状态并执行生成，提供给父组件按需调用
function loadChartData() {
  chartTimeRange.value = null
  limitFixed.value = props.fixedLimitIs || false // 同步最新的固化状态
  loadLimitStatus()
  handleGenerateChart()
}

// 业务用途：拉取控制限固化状态数据
async function loadLimitStatus() {
  if (!props.itemId) return
  try {
    const res = await getLimitStatus(props.itemId)
    if (res.data?.code === 0) {
      const data = res.data.data || []
      fixedLimits.value = data || []
    }
  } catch {
    fixedLimits.value = []
  }
}

// 业务用途：请求接口并获取控制图表的数据源
async function handleGenerateChart() {
  if (!props.itemId) return
  chartLoading.value = true
  try {
    const params: any = {}
    if (chartTimeRange.value && chartTimeRange.value.length === 2) {
      params.startTime = chartTimeRange.value[0]
      params.endTime = chartTimeRange.value[1]
      params.timeField = chartTimeField.value
    }
    const res = await generateChart(props.itemId, params)
    if (res.data?.code === 0 && res.data?.data) {
      chartResult.value = res.data.data
    } else {
      chartResult.value = null
    }
  } catch (error) {
    console.warn('生成控制图接口报错。', error)
    chartResult.value = null
  } finally {
    chartLoading.value = false
  }
}

// 业务用途：执行控制限固化动作并提示
async function handleFixLimits() {
  if (!props.itemId) return
  try {
    await ElMessageBox.confirm(
      '将基于当前数据计算控制限并固化，固化后即使上传新数据控制限也不会变化。是否继续？',
      '固化控制限',
      { confirmButtonText: '确定', cancelButtonText: '取消', type: 'warning' }
    )
  } catch {
    return
  }
  limitActionLoading.value = true
  try {
    const res = await fixLimits(props.itemId)
    if (res.data?.code === 0) {
      ElNotification({ title: '提示', message: '固化控制限成功', type: 'success', position: 'bottom-right' })
      await loadLimitStatus()
      await handleGenerateChart()
      limitFixed.value = true
      emit('limit-changed')
    }
  } finally {
    limitActionLoading.value = false
  }
}

// 业务用途：执行解除控制限固化动作
async function handleUnfixLimits() {
  if (!props.itemId) return
  try {
    await ElMessageBox.confirm(
      '解除固化后，控制限将恢复为自动计算模式。是否继续？',
      '解除固化',
      { confirmButtonText: '确定', cancelButtonText: '取消', type: 'warning' }
    )
  } catch {
    return
  }
  limitActionLoading.value = true
  try {
    const res = await unfixLimits(props.itemId)
    if (res.data?.code === 0) {
      ElNotification({ title: '提示', message: '已解除固化', type: 'success', position: 'bottom-right' })
      limitFixed.value = false
      await loadLimitStatus()
      await handleGenerateChart()
      emit('limit-changed')
    }
  } finally {
    limitActionLoading.value = false
  }
}

// 业务用途：对外暴露的重新计算方法，提供给基础信息卡片调用
async function handleRecalculate() {
  if (!props.itemId) return
  if (limitFixed.value) {
    try {
      await ElMessageBox.confirm(
        '当前控制限已固化，重新计算将先解除固化并恢复为自动计算模式。是否继续？',
        '重新计算',
        { confirmButtonText: '确定', cancelButtonText: '取消', type: 'warning' }
      )
    } catch {
      return
    }
    try {
      await unfixLimits(props.itemId)
      await loadLimitStatus()
      emit('limit-changed')
    } catch (e) {
      console.warn('解除固化失败', e)
    }
  }
  await handleGenerateChart()
  ElNotification({ title: '提示', message: '已重新计算', type: 'success', position: 'bottom-right' })
}

function openLimitDialog() {
  limitDialogVisible.value = true
  loadLimitStatus()
}

function openManualLimitDialog(itemDetail: any) {
  if (!props.itemId) return
  const subs = chartResult.value?.subCharts || []
  if (subs.length === 0) {
    let controLimits = itemDetail.value.controlLimits;
    if(controLimits==null){
      ElNotification({ title: '提示', message: '暂无控制图数据，无法设置控制限', type: 'warning', position: 'bottom-right' })
    }
    manualLimitRows.value = []
    controLimits.forEach((item:any) => {
      manualLimitRows.value.push({
        subChartName: item.subChartName,
        ucl: item.ucl,
        cl: item.cl,
        lcl: item.lcl
      })
    })
    manualLimitDialogVisible.value = true
    return
  }
  manualLimitRows.value = subs.map((sub: any) => ({
    subChartName: sub.name || '',
    ucl: sub.ucl != null ? Number(sub.ucl) : undefined,
    cl: sub.cl != null ? Number(sub.cl) : undefined,
    lcl: sub.lcl != null ? Number(sub.lcl) : undefined
  }))
  manualLimitDialogVisible.value = true
}

// 业务用途：提交手动调整的控制限数值并执行固化
async function submitManualLimits() {
  if (!props.itemId) return
  for (const row of manualLimitRows.value) {
    if (row.ucl == null || row.cl == null || row.lcl == null) {
      ElNotification({ title: '提示', message: '请填写完整的 UCL / CL / LCL 值', type: 'warning', position: 'bottom-right' })
      return
    }
    if (Number(row.lcl) > Number(row.cl) || Number(row.cl) > Number(row.ucl)) {
      ElNotification({ title: '提示', message: '需满足 LCL ≤ CL ≤ UCL', type: 'warning', position: 'bottom-right' })
      return
    }
  }
  manualLimitSaving.value = true
  try {
    const res = await manualFixLimits(props.itemId, manualLimitRows.value)
    if (res.data?.code === 0) {
      ElNotification({ title: '提示', message: '手动设置并固化成功', type: 'success', position: 'bottom-right' })
      manualLimitDialogVisible.value = false
      await loadLimitStatus()
      await handleGenerateChart()
      emit('limit-changed')
    } else {
      ElNotification({ title: '提示', message: res.data?.msg || '保存失败', type: 'error', position: 'bottom-right' })
    }
  } catch (e: any) {
    ElNotification({ title: '提示', message: e?.message || '保存失败', type: 'error', position: 'bottom-right' })
  } finally {
    manualLimitSaving.value = false
  }
}

// 业务用途：违例规则列表数据格式化
function formatViolatedRules(rules: any[]): string {
  if (!rules || !rules.length) return '超出控制限'
  return rules.map((r: any) => r.ruleDescription || r.ruleCode).join('; ')
}

// 业务用途：数值统一的小数点后 3 位精度格式化
function fmt(val: any): string {
  if (val == null || val === '') return '-'
  const num = Number(val)
  return isNaN(num) ? String(val) : num.toFixed(3)
}

function cpLevel(val: any): string {
  if (val == null) return ''
  const num = Number(val)
  if (isNaN(num)) return ''
  if (num >= 1.33) return 'green-text'
  if (num >= 1.0) return 'orange-text'
  return 'red-text'
}

// 将 subCharts 扁平化为表格所需的一维数组（合并主图与副图的值）
const detailTableData = computed(() => {
  const subs = chartResult.value?.subCharts
  if (!subs || !subs[0]?.dataPoints) return []
  const main = subs[0].dataPoints
  const sub = subs[1]?.dataPoints || []
  return main.map((p: any, i: number) => ({
    index: p.index ?? i + 1,
    value: p.value,
    rangeValue: sub[i]?.value,
    abnormal: !!p.abnormal,
    violatedRules: p.violatedRules,
  }))
})

// 样本统计（受控/预警/失控/受控率）
const chartStats = computed(() => {
  const data = detailTableData.value
  if (!data || data.length === 0) {
    return { total: 0, normal: 0, warning: 0, abnormal: 0, normalRate: '-' }
  }
  const total = data.length
  const abnormal = data.filter((d: any) => d.abnormal).length
  const subs = chartResult.value?.subCharts
  const mainSub = subs && subs[0]
  let warning = 0
  if (mainSub && mainSub.cl != null && mainSub.ucl != null) {
    const sigma = (Number(mainSub.ucl) - Number(mainSub.cl)) / 3
    const upper2Sigma = Number(mainSub.cl) + 2 * sigma
    const lower2Sigma = Number(mainSub.cl) - 2 * sigma
    data.forEach((d: any) => {
      if (d.abnormal || d.value == null) return
      const val = Number(d.value)
      if ((val > upper2Sigma && val <= Number(mainSub.ucl)) ||
          (val < lower2Sigma && val >= Number(mainSub.lcl))) {
        warning++
      }
    })
  }
  const normal = total - abnormal - warning
  const rate = ((normal / total) * 100).toFixed(1) + '%'
  return { total, normal, warning, abnormal, normalRate: rate }
})

let resizeObserver: ResizeObserver | null = null

// 业务用途：渲染 echarts 主图和副图
function initCharts() {
  resizeObserver?.disconnect()
  chartInstances.value.forEach(inst => inst && inst.dispose())
  chartInstances.value = []

  if (!chartResult.value || !chartResult.value.subCharts) return

  chartResult.value.subCharts.forEach((sub: any, idx: number) => {
    const el = chartRefs.value[idx]
    if (!el) return

    if (window.ResizeObserver && resizeObserver) {
      resizeObserver.observe(el)
    }

    const myChart = echarts.init(el)
    chartInstances.value[idx] = myChart

    const hasSigma = sub.cl != null && sub.ucl != null
    const sigmaVal = hasSigma ? (Number(sub.ucl) - Number(sub.cl)) / 3 : null
    const upper2Sigma = (hasSigma && sigmaVal != null) ? Number(sub.cl) + 2 * sigmaVal : null
    const lower2Sigma = (hasSigma && sigmaVal != null) ? Number(sub.cl) - 2 * sigmaVal : null

    const categories: string[] = []
    const seriesData: any[] = []

    if (sub.dataPoints && sub.dataPoints.length) {
      sub.dataPoints.forEach((p: any) => {
        categories.push(`#${p.index}`)
        if (p.abnormal) {
          seriesData.push({
            value: p.value,
            symbolSize: 8,
            itemStyle: { color: '#f56c6c', borderColor: 'rgba(245, 108, 108, 0.3)', borderWidth: 6 },
            tooltip: {
              formatter: `样本: #${p.index}<br/>测定值: <b>${p.value}</b><br/><span style="color:#f56c6c">● 触发规则: ${formatViolatedRules(p.violatedRules)}</span>`
            }
          })
        } else if (upper2Sigma != null && lower2Sigma != null && p.value != null) {
          const val = Number(p.value)
          const inUpperWarning = val > upper2Sigma && val <= Number(sub.ucl)
          const inLowerWarning = val < lower2Sigma && val >= Number(sub.lcl)
          if (inUpperWarning || inLowerWarning) {
            seriesData.push({
              value: p.value,
              symbolSize: 6,
              itemStyle: { color: '#e6a23c', borderColor: 'rgba(230, 162, 60, 0.25)', borderWidth: 4 },
              tooltip: {
                formatter: `样本: #${p.index}<br/>测定值: <b>${p.value}</b><br/><span style="color:#e6a23c">● 预警：数据接近控制限（A区）</span>`
              }
            })
          } else {
            seriesData.push({ value: p.value, symbolSize: 5, itemStyle: { color: '#1e6fff' } })
          }
        } else {
          seriesData.push({ value: p.value, symbolSize: 5, itemStyle: { color: '#1e6fff' } })
        }
      })
    }

    const markLines: any[] = []
    if (sub.cl != null) {
      markLines.push({
        yAxis: sub.cl,
        name: 'CL',
        lineStyle: { color: '#2f54eb', type: 'solid', width: 1.5 },
        label: { formatter: `CL: ${fmt(sub.cl)}`, position: 'end' }
      })
    }
    if (sub.ucl != null) {
      markLines.push({
        yAxis: sub.ucl,
        name: 'UCL',
        lineStyle: { color: '#fa8c16', type: 'dashed', width: 1 },
        label: { formatter: `UCL: ${fmt(sub.ucl)}`, position: 'end' }
      })
    }
    if (sub.lcl != null) {
      markLines.push({
        yAxis: sub.lcl,
        name: 'LCL',
        lineStyle: { color: '#fa8c16', type: 'dashed', width: 1 },
        label: { formatter: `LCL: ${fmt(sub.lcl)}`, position: 'end' }
      })
    }
    if (upper2Sigma != null) {
      markLines.push({
        yAxis: upper2Sigma,
        name: '+2σ',
        lineStyle: { color: '#e6a23c', type: 'dotted', width: 1, opacity: 0.6 },
        label: { formatter: `+2σ`, position: 'end', color: '#e6a23c', fontSize: 10 }
      })
    }
    if (lower2Sigma != null) {
      markLines.push({
        yAxis: lower2Sigma,
        name: '-2σ',
        lineStyle: { color: '#e6a23c', type: 'dotted', width: 1, opacity: 0.6 },
        label: { formatter: `-2σ`, position: 'end', color: '#e6a23c', fontSize: 10 }
      })
    }
    if (sub.usl != null) {
      markLines.push({
        yAxis: sub.usl,
        name: 'USL',
        lineStyle: { color: '#f5222d', type: 'dotted', width: 1.2 },
        label: { formatter: `USL: ${fmt(sub.usl)}`, position: 'end' }
      })
    }
    if (sub.lsl != null) {
      markLines.push({
        yAxis: sub.lsl,
        name: 'LSL',
        lineStyle: { color: '#f5222d', type: 'dotted', width: 1.2 },
        label: { formatter: `LSL: ${fmt(sub.lsl)}`, position: 'end' }
      })
    }

    const values = seriesData.map(d => typeof d === 'object' ? d.value : d)
    if (sub.ucl != null) values.push(sub.ucl)
    if (sub.lcl != null) values.push(sub.lcl)
    if (sub.usl != null) values.push(sub.usl)
    if (sub.lsl != null) values.push(sub.lsl)
    const validVals = values.filter(v => v != null && !isNaN(Number(v)))
    let minVal = validVals.length ? Math.min(...validVals) : 0
    let maxVal = validVals.length ? Math.max(...validVals) : 100
    const margin = (maxVal - minVal) * 0.15 || 5
    minVal = minVal - margin
    maxVal = maxVal + margin

    const option = {
      grid: { top: 40, bottom: 24, left: 45, right: 80, containLabel: false },
      tooltip: {
        trigger: 'item',
        backgroundColor: 'rgba(54, 59, 76, 0.95)',
        borderColor: '#363b4c',
        textStyle: { color: '#ffffff', fontSize: 12 }
      },
      xAxis: {
        type: 'category',
        data: categories,
        boundaryGap: true,
        axisLine: { lineStyle: { color: '#248bcc' } },
        axisLabel: { color: '#6f7588', fontSize: 10 }
      },
      yAxis: {
        type: 'value',
        min: minVal,
        max: maxVal,
        axisLine: { show: true, lineStyle: { color: '#d7d8db' } },
        splitLine: { lineStyle: { color: '#eeeff0' } },
        axisLabel: { color: '#6f7588', fontSize: 10 }
      },
      series: [
        {
          name: sub.name,
          type: 'line',
          data: seriesData,
          smooth: false,
          showSymbol: true,
          lineStyle: { color: '#1e6fff', width: 1.5 },
          markLine: { symbol: ['none', 'none'], data: markLines }
        }
      ]
    }

    myChart.setOption(option)
  })
}

// 监听数据改变重绘
watch(() => chartResult.value, () => {
  nextTick(() => {
    initCharts()
  })
}, { deep: true })

const handleResize = () => {
  chartInstances.value.forEach(inst => inst && inst.resize())
}

// 对外暴露主动刷新图表和打开弹窗的方法
defineExpose({
  loadChartData,
  handleGenerateChart,
  openManualLimitDialog,
  loadLimitStatus,
  limitFixed,
  fixedLimits,
  handleRecalculate
})

onMounted(() => {
  window.addEventListener('resize', handleResize)
  if (window.ResizeObserver) {
    resizeObserver = new ResizeObserver(() => {
      handleResize()
    })
  }
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', handleResize)
  resizeObserver?.disconnect()
  resizeObserver = null
  chartInstances.value.forEach(inst => inst && inst.dispose())
})
</script>

<style lang="scss" scoped>
/* 控制限固化状态横幅 */
.limit-status-banner {
  display: flex;
  align-items: center;
  padding: 14px 16px;
  border-radius: 6px;
  font-size: 13px;
  line-height: 1.5;
}
.limit-status-banner.is-fixed {
  background: rgba(103, 194, 58, 0.1);
  color: #67c23a;
}
.limit-status-banner.is-unfixed {
  background: rgba(30, 111, 255, 0.08);
  color: var(--jvs-primary-color);
}

.chart-pane-layout { display: flex; flex-direction: column; gap: 16px; }

.chart-filter-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-radius: 6px;
  padding: 10px 16px;

  .left-filters {
    display: flex;
    align-items: center;
    .filter-label { font-size: 13px; color: var(--jvs-placeholder-color); margin-right: 8px; }
  }
  .right-handles { display: flex; align-items: center; gap: 8px; }
}

.chart-two-column { display: flex; gap: 16px; width: 100%; }
.charts-left-column { flex: 1; min-width: 0; border-right: 1px solid var(--jvs-border-color);}

.chart-item {
  padding: 16px 20px;
  background: #fff;
  margin-bottom: 16px;
  .chart-header { margin-bottom: 8px; }
}

.chart-body-echarts {
  width: 100%;
  height: 280px;
  margin-top: 10px;
}

.metrics-right-column { width: 220px; flex-shrink: 0; }

.metric-sidebar-card {
  background: #fff;
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;

  .stat-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px 8px;
  }

  .stat-cell {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    padding: 8px 4px;

    .stat-label {
      font-size: 14px;
      color: #737375;
      line-height: 1.2;
      white-space: nowrap;
    }

    .stat-value {
      font-size: 12px;
      font-weight: 700;
      color: var(--jvs-text-color);
      line-height: 1.2;

      &.green { color: #67c23a; }
      &.red { color: #f56c6c; }
      &.primary { color: var(--jvs-primary-color); }
      &.orange { color: #e6a23c; }
    }
  }
}
</style>
