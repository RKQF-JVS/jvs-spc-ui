<template>
  <div class="tab-pane-content">
    <!-- 顶部统计卡片 -->
    <div class="abnormal-stat-row">
      <div class="stat-card pending">
        <div class="icon-wrap"><el-icon><Warning /></el-icon></div>
        <div class="nums-wrap">
          <div class="label">待处理异常</div>
          <div class="val">{{ abnormalStats.pending }}</div>
        </div>
      </div>
      <div class="stat-card processing">
        <div class="icon-wrap"><el-icon><TrendCharts /></el-icon></div>
        <div class="nums-wrap">
          <div class="label">处理中</div>
          <div class="val">{{ abnormalStats.processing }}</div>
        </div>
      </div>
      <div class="stat-card closed">
        <div class="icon-wrap"><el-icon><CircleCheckFilled /></el-icon></div>
        <div class="nums-wrap">
          <div class="label">已关闭</div>
          <div class="val">{{ abnormalStats.closedRate }}</div>
        </div>
      </div>
      <div class="stat-card monthly">
        <div class="icon-wrap"><el-icon><Box /></el-icon></div>
        <div class="nums-wrap">
          <div class="label">本月新增</div>
          <div class="val">{{ abnormalStats.monthlyNew }}</div>
        </div>
      </div>
    </div>

    <!-- 下方表格 -->
    <div class="info-card spc-premium-card" style="margin-top: 16px;">
      <div class="card-header">
        <span class="spc-section-title">
           <el-icon style="margin-right: 6px; font-size: 14px; color: #606266; vertical-align: -1px;">
             <svg>
              <use xlink:href="#icon-biaotitubiao"></use>
            </svg>
          </el-icon>
          异常记录
        </span>
        <div class="header-filters">
          <el-input v-model="abnormalSearchQuery" placeholder="搜索异常编号、触发规则..." style="width: 220px;" clearable @clear="onAbnormalSearchClear" />
          <el-button type="primary" style="margin-left: 8px;" @click="onAbnormalSearchInput">搜索</el-button>
        </div>
      </div>
      <div class="card-body no-padding" v-loading="abnormalLoading">
        <el-table :data="abnormalList" border stripe header-row-class-name="custom-table-header-class">
          <el-table-column prop="code" label="异常编号" min-width="140" />
          <el-table-column prop="abnormalTime" label="异常时间" min-width="160" />
          <el-table-column label="异常等级" min-width="100" align="center">
            <template #default="{ row }">
              <span class="level-badge" :class="'is-' + (row.abnormalLevel || 'p1').toLowerCase()">
                {{ row.abnormalLevel || 'P1' }}
              </span>
            </template>
          </el-table-column>
          <el-table-column prop="abnormalValue" label="异常点" min-width="160">
            <template #default="{ row }">
              <span v-if="row.abnormalValue != null">值: {{ row.abnormalValue }}</span>
              <span v-else>-</span>
            </template>
          </el-table-column>
          <el-table-column label="规则说明" min-width="220" show-overflow-tooltip>
            <template #default="{ row }">
              {{ formatAbnormalRules(row.abnormalRules) }}
            </template>
          </el-table-column>
          <el-table-column label="状态" min-width="110" align="center">
            <template #default="{ row }">
              <span class="status-dot" :class="'is-' + (row.status || 'pending').toLowerCase()">
                {{ getAbnormalStatusText(row.status) }}
              </span>
            </template>
          </el-table-column>
          <el-table-column label="处理人" min-width="100">
            <template #default="{ row }">
              {{ row.handlerName || row.ownerId || '-' }}
            </template>
          </el-table-column>
          <el-table-column label="操作" width="160" align="center" fixed="right">
            <template #default="{ row }">
              <el-button link type="primary" class="op-link-btn" @click="emitOpenDrawer(row, 'detail')">详情</el-button>
              <el-divider direction="vertical" />
              <el-button
                link
                type="primary"
                class="op-link-btn"
                :disabled="row.status === 'CLOSED'"
                @click="emitOpenDrawer(row, 'action')"
              >
                去处理
              </el-button>
            </template>
          </el-table-column>
        </el-table>
      </div>
      <div style="padding: 16px 0; display: flex; justify-content: flex-end;">
        <el-pagination
          background
          layout="total, prev, pager, next"
          :total="abnormalTotal"
          :current-page="abnormalPage.current"
          :page-size="abnormalPage.size"
          @current-change="handleAbnormalPageChange"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, watch, onMounted } from 'vue'
import { Warning, TrendCharts, CircleCheckFilled, Box } from '@element-plus/icons-vue'
import { abnormalPageByItem, abnormalStatsByItem } from '@/api/spc'

// 定义 Props 属性
const props = defineProps<{
  itemId: string
}>()

// 定义 Emits 事件
const emit = defineEmits<{
  (e: 'open-drawer', row: any, mode: 'detail' | 'action'): void
}>()

// 异常表格数据状态
const abnormalList = ref<any[]>([])
const abnormalLoading = ref(false)
const abnormalSearchQuery = ref('')
const abnormalTotal = ref(0)
const abnormalPage = reactive({
  current: 1,
  size: 10
})

// 异常统计指标状态
const abnormalStats = reactive({
  pending: 0,
  processing: 0,
  closedRate: '0%',
  monthlyNew: 0
})

// 监听 itemId 变化，仅本地清空数据缓存，不进行即时网络请求
watch(() => props.itemId, (newVal) => {
  abnormalList.value = []
  abnormalTotal.value = 0
  abnormalPage.current = 1
  resetAbnormalStats()
})

// 业务用途：主动拉取异常列表数据和统计指标，提供给父组件按需调用
function loadAbnormalData() {
  abnormalList.value = []
  abnormalTotal.value = 0
  abnormalPage.current = 1
  resetAbnormalStats()
  loadAbnormalList()
  loadAbnormalStats()
}

// 业务用途：获取检测项特定条件的异常分页列表数据
async function loadAbnormalList() {
  if (!props.itemId) {
    abnormalList.value = []
    abnormalTotal.value = 0
    resetAbnormalStats()
    return
  }
  abnormalLoading.value = true
  try {
    const res = await abnormalPageByItem(props.itemId, {
      current: abnormalPage.current,
      size: abnormalPage.size,
      keyword: abnormalSearchQuery.value.trim() || undefined
    })
    if (res.data?.code === 0 && res.data?.data) {
      const pageData = res.data.data
      abnormalList.value = pageData.records || []
      abnormalTotal.value = pageData.total || 0
    } else {
      abnormalList.value = []
      abnormalTotal.value = 0
    }
  } catch (error) {
    console.warn('获取异常列表接口报错。', error)
    abnormalList.value = []
    abnormalTotal.value = 0
  } finally {
    abnormalLoading.value = false
  }
}

// 业务用途：获取检测项历史异常总览指标统计 (待处理、已处理比例等)
async function loadAbnormalStats() {
  if (!props.itemId) return
  try {
    const res = await abnormalStatsByItem(props.itemId)
    if (res.data?.code === 0 && res.data?.data) {
      const s = res.data.data
      abnormalStats.pending = s.pending || 0
      abnormalStats.processing = s.processing || 0
      abnormalStats.closedRate = s.closedRate || '0%'
      abnormalStats.monthlyNew = s.monthlyNew || 0
    }
  } catch (error) {
    console.warn('获取异常统计接口报错。', error)
  }
}

function handleAbnormalPageChange(page: number) {
  abnormalPage.current = page
  loadAbnormalList()
}

function resetAbnormalStats() {
  abnormalStats.pending = 0
  abnormalStats.processing = 0
  abnormalStats.closedRate = '0%'
  abnormalStats.monthlyNew = 0
}

let searchTimer: any = null
function onAbnormalSearchInput() {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(() => {
    abnormalPage.current = 1
    loadAbnormalList()
  }, 300)
}

function onAbnormalSearchClear() {
  abnormalPage.current = 1
  loadAbnormalList()
}

// 业务用途：异常违例 Nelson 规则的可读性映射
function formatAbnormalRules(rules: any): string {
  if (!rules) return '-'
  if (Array.isArray(rules)) {
    if (rules.length === 0) return '-'
    return rules.map((r: any) => {
      if (typeof r === 'object' && r !== null) {
        return r.ruleDescription || r.ruleCode || JSON.stringify(r)
      }
      return String(r)
    }).join('; ')
  }
  if (typeof rules === 'string') {
    try {
      const parsed = JSON.parse(rules)
      if (Array.isArray(parsed)) {
        return formatAbnormalRules(parsed)
      }
    } catch {
      //
    }
    return rules.trim() || '-'
  }
  return String(rules)
}

// 业务用途：状态代码对可读中文字的翻译转换
function getAbnormalStatusText(status: string) {
  if (status === 'PENDING') return '待处理'
  if (status === 'ANALYSIS') return '定位中'
  if (status === 'PROCESSING') return '处理中'
  if (status === 'CLOSED') return '已关闭'
  return status || '-'
}

function emitOpenDrawer(row: any, mode: 'detail' | 'action') {
  emit('open-drawer', row, mode)
}

// 暴露出数据加载及列表刷新方法
defineExpose({
  loadAbnormalData,
  loadAbnormalList,
  loadAbnormalStats
})

onMounted(() => {
  // 挂载时不做自动请求，完全交由父组件在 Tab 激活时按需加载
})
</script>

<style lang="scss" scoped>
.spc-premium-card {
  border-radius: 6px;
  overflow: hidden;
  background: #fff;

  .card-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 12px 20px;
    background: var(--jvs-background);

    .header-filters { display: flex; align-items: center; }
  }

  .card-body { padding: 20px; }
}

.info-card {
  background: #fff;
  border-radius: 6px;
  overflow: hidden;

  .card-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 12px 20px;
    background: #ffffff;

    .card-title {
      font-size: 14px;
      font-family: SourceHanSansCN-Bold !important;
      color: var(--jvs-text-color);
    }
  }
}

.abnormal-stat-row {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
}

.stat-card {
  background: #fff;
  border: 1px solid var(--jvs-border-color);
  border-radius: 6px;
  padding: 16px;
  display: flex;
  align-items: center;
  gap: 14px;

  .icon-wrap {
    width: 40px;
    height: 40px;
    border-radius: 6px;
    display: flex;
    align-items: center;
    justify-content: center;
    color: #fff;
  }

  &.pending .icon-wrap { background-color: #f56c6c; }
  &.processing .icon-wrap { background-color: #e6a23c; }
  &.closed .icon-wrap { background-color: #67c23a; }
  &.monthly .icon-wrap { background-color: var(--jvs-primary-color); }

  .nums-wrap {
    display: flex;
    flex-direction: column;
    gap: 4px;
    .label { font-size: 12px; color: var(--jvs-placeholder-color); }
    .val { font-size: 20px; font-weight: 700; color: var(--jvs-text-color); }
  }
}

.level-badge {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 11px;
  font-weight: 700;
  text-align: center;
  color: #fff;

  &.is-p1 { background-color: #ff194c; }
  &.is-p2 { background-color: #fa8c16; }
  &.is-p3 { background-color: #fadb14; color: var(--jvs-text-color); }
  &.is-p4 { background-color: #52c41a; }
  &.is-p5 { background-color: #1890ff; }
}

.status-dot {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;

  &::before {
    content: '';
    width: 6px;
    height: 6px;
    border-radius: 50%;
    display: inline-block;
  }

  &.is-pending::before { background-color: #f56c6c; }
  &.is-analysis::before { background-color: #fa8c16; }
  &.is-processing::before { background-color: #1e6fff; }
  &.is-closed::before { background-color: #52c41a; }
}

.op-link-btn {
  font-weight: 500;
}
</style>
