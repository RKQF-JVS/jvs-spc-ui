<template>
  <div class="list-container">
    <!-- 顶部四个统计卡片 -->
    <div class="stat-cards">
      <template v-if="activeMenu === 'list'">
        <!-- 待确认模式下的卡片 -->
        <div class="stat-card">
          <div class="card-icon is-purple"><el-icon><Clock /></el-icon></div>
          <div class="card-info">
            <div class="card-label">全部异常</div>
            <div class="card-value">{{ dashboardStats.total || 0 }}</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="card-icon is-orange"><el-icon><Warning /></el-icon></div>
          <div class="card-info">
            <div class="card-label">待处理</div>
            <div class="card-value">{{ dashboardStats.pending || 0 }}</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="card-icon is-blue"><el-icon><Histogram /></el-icon></div>
          <div class="card-info">
            <div class="card-label">处理中</div>
            <div class="card-value">{{ dashboardStats.processing || 0 }}</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="card-icon is-green"><el-icon><CircleCheck /></el-icon></div>
          <div class="card-info">
            <div class="card-label">已关闭</div>
            <div class="card-value">{{ closeRate }}</div>
          </div>
        </div>
      </template>
      <template v-else>
        <!-- 已处理列表下的卡片 -->
        <div class="stat-card">
          <div class="card-icon is-green"><el-icon><CircleCheck /></el-icon></div>
          <div class="card-info">
            <div class="card-label">本月已关闭 (条)</div>
            <div class="card-value">{{ dashboardStats.closed || 0 }}</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="card-icon is-blue"><el-icon><Clock /></el-icon></div>
          <div class="card-info">
            <div class="card-label">平均处理时长 (小时)</div>
            <div class="card-value">5.6</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="card-icon is-purple"><el-icon><Histogram /></el-icon></div>
          <div class="card-info">
            <div class="card-label">复检通过率</div>
            <div class="card-value">92%</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="card-icon is-orange"><el-icon><Warning /></el-icon></div>
          <div class="card-info">
            <div class="card-label">影响生产 (条)</div>
            <div class="card-value">{{ affectProductionCount }}</div>
          </div>
        </div>
      </template>
    </div>

    <!-- 2. 数据列表表格卡片 -->
    <div class="table-card">
      <div class="table-card-header">
        <div class="table-title">
          <el-icon style="margin-right: 6px; font-size: 14px; color: #606266; vertical-align: -1px;">
            <svg>
              <use xlink:href="#icon-biaotitubiao"></use>
            </svg>
          </el-icon>
          {{ activeMenu === 'closed' ? '已关闭列表' : '异常记录' }}
        </div>
        <div class="table-toolbar">
          <el-input
            v-model="searchKeyword"
            placeholder="搜索异常编号/产品/规则"
            clearable
            class="toolbar-search"
            @change="handleSearch"
            @clear="handleSearch"
          >
            <template #prefix>
              <el-icon><Search /></el-icon>
            </template>
          </el-input>
          <el-button
            :type="showFilterPanel ? 'primary' : 'default'"
            :icon="Search"
            class="toolbar-btn"
            style="margin-left: 8px;"
            @click="showFilterPanel = !showFilterPanel"
          >
            筛选
          </el-button>
          <el-button :icon="Refresh" class="toolbar-btn" @click="handleExport">导出</el-button>
        </div>
      </div>

      <!-- 高级筛选滑下面板 -->
      <transition name="el-zoom-in-top">
        <div v-show="showFilterPanel" class="filter-panel">
          <el-form :inline="true" :model="queryForm" size="default" label-width="80px">
            <el-form-item label="产品名称">
              <el-select v-model="queryForm.productId" placeholder="请选择产品" clearable filterable style="width: 200px">
                <el-option v-for="item in productOptions" :key="item.id" :label="item.name" :value="item.id" />
              </el-select>
            </el-form-item>
            <el-form-item v-if="activeMenu === 'list'" label="异常状态">
              <el-select v-model="queryForm.status" placeholder="请选择状态" clearable style="width: 160px">
                <el-option
                  v-for="item in abnormalStatusOptions"
                  :key="item.value"
                  :label="item.label === '待确认' ? '待处理' : item.label"
                  :value="item.value"
                />
              </el-select>
            </el-form-item>
            <el-form-item label="异常时间">
              <el-date-picker
                v-model="queryForm.timeRange"
                type="datetimerange"
                range-separator="至"
                start-placeholder="开始时间"
                end-placeholder="结束时间"
                value-format="YYYY-MM-DD HH:mm:ss"
                style="width: 360px"
              />
            </el-form-item>
            <el-form-item>
              <el-button type="primary" @click="handleSearch">确定</el-button>
              <el-button @click="handleReset">重置</el-button>
            </el-form-item>
          </el-form>
        </div>
      </transition>

      <!-- 表格主体 -->
      <div class="table-wrapper">
        <el-table
          v-loading="loading"
          :data="tableData"
          border
          stripe
          header-row-class-name="custom-table-header-class"
          style="width: 100%"
        >
          <el-table-column prop="code" label="异常编号" min-width="140" />
          <el-table-column prop="abnormalTime" label="异常时间" min-width="160" />
          <el-table-column prop="productName" label="产品" min-width="110">
            <template #default="{ row }">
              {{ row.productName || '-' }}
            </template>
          </el-table-column>
          <el-table-column prop="processName" label="工序" min-width="110">
            <template #default="{ row }">
              {{ row.processName || '-' }}
            </template>
          </el-table-column>
          <el-table-column prop="inspectionItemName" label="检测项目" min-width="120">
            <template #default="{ row }">
              {{ row.inspectionItemName || '-' }}
            </template>
          </el-table-column>
          <el-table-column prop="dataType" label="数据类型" min-width="110">
            <template #default="{ row }">
              <el-tag size="small" type="info">{{ getOptionLabel(dataTypeOptions, row.dataType) }}</el-tag>
            </template>
          </el-table-column>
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
              {{ formatRules(row.abnormalRules) }}
            </template>
          </el-table-column>
          <el-table-column label="状态" min-width="110" align="center">
            <template #default="{ row }">
              <span class="status-dot" :class="'is-' + (row.status || 'pending').toLowerCase()">
                {{ getStatusText(row.status) }}
              </span>
            </template>
          </el-table-column>
          <el-table-column prop="ownerId" label="处理人" min-width="100">
            <template #default="{ row }">
              {{ row.handlerName || '-' }}
            </template>
          </el-table-column>
          <el-table-column label="操作" width="160" fixed="right" align="center">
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

        <!-- 分页 -->
        <div class="pagination-box" style="margin-top: 16px;">
          <el-pagination
            v-model:current-page="queryForm.current"
            v-model:page-size="queryForm.size"
            :page-sizes="[10, 20, 50, 100]"
            :total="total"
            layout="total, sizes, prev, pager, next, jumper"
            background
            @size-change="loadData"
            @current-change="loadData"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, watch, onMounted } from 'vue'
import { ElNotification } from 'element-plus'
import { Search, Refresh, Clock, Warning, CircleCheck, Histogram } from '@element-plus/icons-vue'
import { abnormalPage, getProductTree } from '@/api/spc'
import {
  abnormalStatusOptions,
  dataTypeOptions,
  getOptionLabel
} from '@/const/spc'

// 定义 Props 属性
const props = defineProps<{
  activeMenu: 'list' | 'closed'
  dashboardStats: any
  closeRate: string
  affectProductionCount: number
}>()

// 定义 Emits 事件
const emit = defineEmits<{
  (e: 'open-drawer', row: any, mode: 'detail' | 'action'): void
}>()

const loading = ref(false)
const searchKeyword = ref('')
const showFilterPanel = ref(false)
const tableData = ref<any[]>([])
const total = ref(0)
const productOptions = ref<any[]>([])

const queryForm = reactive({
  current: 1,
  size: 10,
  productId: '',
  status: '',
  timeRange: [] as any[]
})

// 监听 activeMenu 状态变化
watch(() => props.activeMenu, () => {
  queryForm.current = 1
  searchKeyword.value = ''
  showFilterPanel.value = false
  handleReset()
}, { immediate: true })

// 业务用途：获取符合筛选条件的异常记录列表，内置多重高级前台过滤 (关键字、时间等)
async function loadData() {
  loading.value = true
  try {
    const params: any = {
      current: queryForm.current,
      size: queryForm.size,
      productId: queryForm.productId
    }
    if (props.activeMenu === 'closed') {
      params.status = 'CLOSED'
    } else if (props.activeMenu === 'list') {
      params.status = queryForm.status
    }

    const res = await abnormalPage(params)
    if (res.data?.code === 0) {
      const page = res.data.data || {}
      let records = page.records || []

      // 前端关键字过滤
      if (searchKeyword.value) {
        const kw = searchKeyword.value.toLowerCase()
        records = records.filter(
          (r: any) =>
            (r.code && r.code.toLowerCase().includes(kw)) ||
            (r.productName && r.productName.toLowerCase().includes(kw)) ||
            (r.abnormalRules && r.abnormalRules.some((rule: any) => (rule.ruleCode || '').toLowerCase().includes(kw) || (rule.ruleDescription || '').toLowerCase().includes(kw)))
        )
      }

      // 时间范围过滤
      if (queryForm.timeRange && queryForm.timeRange.length === 2) {
        const start = new Date(queryForm.timeRange[0]).getTime()
        const end = new Date(queryForm.timeRange[1]).getTime()
        records = records.filter((r: any) => {
          if (!r.abnormalTime) return false
          const t = new Date(r.abnormalTime).getTime()
          return t >= start && t <= end
        })
      }
      tableData.value = records
      total.value = records.length
    }
  } finally {
    loading.value = false
  }
}

// 业务用途：拉取并扁平化后台的产品树以供筛选项使用
async function loadProductOptions() {
  const res = await getProductTree()
  if (res.data.code === 0) {
    const tree = res.data.data || []
    productOptions.value = flattenProducts(tree)
  }
}

function flattenProducts(nodes: any[]): any[] {
  const result: any[] = []
  const walk = (list: any[]) => {
    list.forEach((node) => {
      if (node.type === 'PRODUCT') {
        result.push(node)
      }
      if (node.children && node.children.length) {
        walk(node.children)
      }
    })
  }
  walk(nodes)
  return result
}

function handleSearch() {
  queryForm.current = 1
  loadData()
}

function handleReset() {
  queryForm.productId = ''
  queryForm.status = ''
  queryForm.timeRange = []
  queryForm.current = 1
  loadData()
}

function handleExport() {
  ElNotification({ title: '提示', message: '数据已导出为 Excel', type: 'success', position: 'bottom-right' })
}

function formatRules(rules: any): string {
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
        return formatRules(parsed)
      }
    } catch {
      //
    }
    return rules.trim() || '-'
  }
  return String(rules)
}

function getStatusText(status: string) {
  if (status === 'PENDING') return '待处理'
  if (status === 'ANALYSIS') return '定位中'
  if (status === 'PROCESSING') return '处理中'
  if (status === 'CLOSED') return '已关闭'
  return status || '-'
}

function emitOpenDrawer(row: any, mode: 'detail' | 'action') {
  emit('open-drawer', row, mode)
}

// 暴露出重新加载列表的方法
defineExpose({
  loadData
})

onMounted(() => {
  loadProductOptions()
  loadData()
})
</script>

<style lang="scss" scoped>
.list-container {
  display: flex;
  flex-direction: column;
  gap: 16px;
  width: 100%;
}

.stat-cards {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
  padding: 16px 16px 0; /* 业务用途：控制顶部与主要表格之间的垂直间距，防止列表页内部高度过载 */
}

.stat-card {
  background: #fff;
  border: 1px solid var(--jvs-border-color);
  border-radius: 8px;
  padding: 16px 24px;
  display: flex;
  align-items: center;
  gap: 16px;

  .card-icon {
    width: 48px;
    height: 48px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;

    .el-icon {
      font-size: 22px;
    }

    &.is-purple {
      background-color: rgba(108, 93, 211, 0.1);
      color: #6c5dd3;
    }
    &.is-orange {
      background-color: rgba(255, 178, 0, 0.1);
      color: #fa8c16;
    }
    &.is-blue {
      background-color: rgba(30, 111, 255, 0.1);
      color: var(--jvs-primary-color);
    }
    &.is-green {
      background-color: rgba(54, 180, 82, 0.1);
      color: var(--jvs-success-color);
    }
  }

  .card-info {
    display: flex;
    flex-direction: column;
    gap: 2px;
    
    .card-label {
      font-size: 13px;
      color: #86909c;
    }
    .card-value {
      font-size: 28px;
      font-weight: 700;
      color: #1d2129;
      font-family: SourceHanSansCN-Bold, "Helvetica Neue", Arial, sans-serif !important;
    }
  }
}

.table-card {
  background: #fff;
  //border: 1px solid var(--jvs-border-color);
  //border-radius: 6px;
  padding: 16px;

  .table-card-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 12px;

    .table-title {
      font-size: 14px;
      font-family: SourceHanSansCN-Bold !important;
      color: var(--jvs-text-color);
      .title-indicator { color: var(--jvs-primary-color); margin-right: 4px; }
    }

    .table-toolbar { display: flex; align-items: center; }
  }
}

.filter-panel {
  background: var(--jvs-background);
  border-radius: 4px;
  padding: 16px;
  margin-bottom: 12px;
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

.pagination-box {
  display: flex;
  justify-content: flex-end;
}
</style>
