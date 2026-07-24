<template>
  <div class="page-container">
    <div class="dashboard-page" v-loading="loading">
      <!-- 统计卡片 -->
      <div class="stat-cards">
        <div class="stat-card" v-for="(item, index) in statCards" :key="index">
          <div class="stat-icon" :style="{ background: item.bg }">
            <el-icon :size="24" :color="item.color">
              <component :is="item.icon" />
            </el-icon>
          </div>
          <div class="stat-info">
            <div class="stat-value">{{ item.value }}</div>
            <div class="stat-label">{{ item.label }}</div>
          </div>
        </div>
      </div>

      <!-- 下方区域 -->
      <div class="chart-row">
        <!-- 运行状态分布 -->
        <div class="chart-block">
          <div class="block-title">检测项运行状态</div>
          <div class="runtime-status-box" v-if="runtimeStatusCounts.normal + runtimeStatusCounts.warning + runtimeStatusCounts.abnormal > 0">
            <div class="status-bar-track">
              <div class="status-segment is-normal" :style="{ flex: runtimeStatusCounts.normal }">
                <span>{{ runtimeStatusCounts.normal }}</span>
              </div>
              <div class="status-segment is-warning" :style="{ flex: runtimeStatusCounts.warning }">
                <span v-if="runtimeStatusCounts.warning > 0">{{ runtimeStatusCounts.warning }}</span>
              </div>
              <div class="status-segment is-abnormal" :style="{ flex: runtimeStatusCounts.abnormal }">
                <span v-if="runtimeStatusCounts.abnormal > 0">{{ runtimeStatusCounts.abnormal }}</span>
              </div>
            </div>
            <div class="status-legend">
              <div class="legend-item">
                <span class="legend-dot is-normal"></span>
                <span class="legend-label">正常</span>
                <span class="legend-count">{{ runtimeStatusCounts.normal }}</span>
              </div>
              <div class="legend-item">
                <span class="legend-dot is-warning"></span>
                <span class="legend-label">预警</span>
                <span class="legend-count">{{ runtimeStatusCounts.warning }}</span>
              </div>
              <div class="legend-item">
                <span class="legend-dot is-abnormal"></span>
                <span class="legend-label">异常</span>
                <span class="legend-count">{{ runtimeStatusCounts.abnormal }}</span>
              </div>
            </div>
          </div>
          <el-empty v-else description="暂无数据" :image-size="80" />
        </div>

        <!-- 异常统计 -->
        <div class="chart-block">
          <div class="block-title">异常统计概览</div>
          <div class="abnormal-stats" v-if="abnormalStatsData.length > 0">
            <div class="stat-row" v-for="item in abnormalStatsData" :key="item.key">
              <span class="stat-row-label">{{ item.label }}</span>
              <span class="stat-row-value" :class="item.valueClass">{{ item.value }}</span>
            </div>
          </div>
          <el-empty v-else description="暂无数据" :image-size="80" />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { dashboardOverview, getProductTree } from '@/api/spc'
import { chartTypeOptions } from '@/const/spc'

const loading = ref(false)
const overviewData = ref<any>({})

// 运行状态统计（从产品树提取）
const runtimeStatusCounts = ref({ normal: 0, warning: 0, abnormal: 0 })

// 统计卡片
const statCards = computed(() => {
  const d = overviewData.value
  const abnormalTotal = d.abnormalStats?.total || d.abnormalStats?.totalCount || 0
  const rs = runtimeStatusCounts.value
  return [
    { label: '产品总数', value: d.productCount ?? 0, icon: 'Box', color: '#1e6fff', bg: 'rgba(30,111,255,0.1)' },
    { label: '检测项总数', value: d.itemCount ?? 0, icon: 'DocumentChecked', color: '#36b452', bg: 'rgba(54,180,82,0.1)' },
    { label: '预警中', value: rs.warning, icon: 'WarningFilled', color: '#e6a23c', bg: 'rgba(230,162,60,0.1)' },
    { label: '异常总数', value: abnormalTotal, icon: 'WarningFilled', color: '#ff194c', bg: 'rgba(255,25,76,0.1)' },
  ]
})

// 控制图类型分布数据
const chartDistData = computed(() => {
  const dist = overviewData.value.dataTypeDistribution || overviewData.value.chartTypeDistribution || {}
  const maxVal = Math.max(...Object.values(dist).map(Number), 1)
  return Object.entries(dist).map(([key, count]) => {
    const opt = chartTypeOptions.find((o) => o.value === key)
    return {
      name: key,
      label: opt?.label || key,
      count: Number(count),
      percent: Math.round((Number(count) / maxVal) * 100),
    }
  })
})

// 异常统计数据
const abnormalStatsData = computed(() => {
  const stats = overviewData.value.abnormalStats || {}
  const labelMap: Record<string, string> = {
    total: '异常总数',
    totalCount: '异常总数',
    pending: '待确认',
    processing: '处理中',
    closed: '已关闭',
    validCount: '有效异常',
    invalidCount: '无效异常',
  }
  return Object.entries(stats).map(([key, val]) => {
    let valueClass = ''
    if (key === 'pending' || key === 'invalidCount') valueClass = 'danger'
    if (key === 'processing') valueClass = 'warning'
    if (key === 'closed' || key === 'validCount') valueClass = 'success'
    return {
      key,
      label: labelMap[key] || key,
      value: val,
      valueClass,
    }
  })
})

/** 从产品树提取检测项运行状态统计 */
function extractRuntimeStatus(tree: any[]) {
  const counts = { normal: 0, warning: 0, abnormal: 0 }
  const walk = (nodes: any[]) => {
    nodes.forEach((node) => {
      if (node.type === 'ITEM' && node.runtimeStatus) {
        const status = node.runtimeStatus
        if (status === 'WARNING') counts.warning++
        else if (status === 'ABNORMAL') counts.abnormal++
        else counts.normal++
      }
      if (node.children && node.children.length) walk(node.children)
    })
  }
  walk(tree)
  return counts
}

/** 加载总览数据 */
async function loadData() {
  loading.value = true
  try {
    const [overviewRes, treeRes] = await Promise.all([dashboardOverview(), getProductTree()])
    if (overviewRes.data?.code === 0) {
      overviewData.value = overviewRes.data.data || {}
    }
    if (treeRes.data?.code === 0) {
      runtimeStatusCounts.value = extractRuntimeStatus(treeRes.data.data || [])
    }
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  loadData()
})
</script>

<style lang="scss" scoped>
.page-container {
  height: 100%;
  padding: 16px;
  box-sizing: border-box;
  overflow: auto;
}
.dashboard-page {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.stat-cards {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
}
.stat-card {
  background: #fff;
  border-radius: 8px;
  padding: 24px;
  display: flex;
  align-items: center;
  gap: 16px;
  box-shadow: 0 1px 4px rgba(54, 59, 76, 0.06);
  border: 1px solid var(--jvs-border-color);
  .stat-icon {
    width: 56px;
    height: 56px;
    border-radius: 12px;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }
  .stat-info {
    .stat-value {
      font-size: 28px;
      @include SourceHanSansCN-Bold;
      color: var(--jvs-text-color);
      line-height: 1.2;
    }
    .stat-label {
      font-size: 13px;
      color: #6f7588;
      margin-top: 4px;
    }
  }
}
.chart-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}
.chart-block {
  background: #fff;
  border-radius: 8px;
  padding: 20px;
  border: 1px solid var(--jvs-border-color);
  box-shadow: 0 1px 4px rgba(54, 59, 76, 0.06);
  min-height: 320px;
  .block-title {
    font-size: 16px;
    @include SourceHanSansCN-Bold;
    color: var(--jvs-text-color);
    margin-bottom: 20px;
    padding-bottom: 12px;
    border-bottom: 1px solid var(--jvs-border-color);
  }
}
.bar-chart {
  display: flex;
  flex-direction: column;
  gap: 16px;
  .bar-item {
    .bar-label {
      font-size: 13px;
      color: var(--jvs-text-color);
      margin-bottom: 6px;
    }
    .bar-track {
      height: 24px;
      background: #f5f6f7;
      border-radius: 4px;
      overflow: hidden;
      .bar-fill {
        height: 100%;
        background: linear-gradient(90deg, #1e6fff 0%, #4d8bff 100%);
        border-radius: 4px;
        display: flex;
        align-items: center;
        justify-content: flex-end;
        padding-right: 8px;
        min-width: 32px;
        transition: width 0.6s ease;
        .bar-count {
          font-size: 12px;
          color: #fff;
          @include SourceHanSansCN-Bold;
        }
      }
    }
  }
}
.abnormal-stats {
  display: flex;
  flex-direction: column;
  gap: 12px;
  .stat-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 12px 16px;
    background: #f5f6f7;
    border-radius: 6px;
    .stat-row-label {
      font-size: 14px;
      color: var(--jvs-text-color);
    }
    .stat-row-value {
      font-size: 18px;
      @include SourceHanSansCN-Bold;
      color: var(--jvs-text-color);
      &.danger {
        color: #ff194c;
      }
      &.warning {
        color: #ff9800;
      }
      &.success {
        color: #36b452;
      }
    }
  }
}

/* 运行状态分布 */
.runtime-status-box {
  display: flex;
  flex-direction: column;
  gap: 20px;

  .status-bar-track {
    display: flex;
    height: 32px;
    border-radius: 6px;
    overflow: hidden;
    gap: 2px;

    .status-segment {
      display: flex;
      align-items: center;
      justify-content: center;
      color: #fff;
      font-size: 13px;
      font-weight: 600;
      min-width: 0;
      transition: flex 0.5s ease;

      &.is-normal { background: #36b452; }
      &.is-warning { background: #e6a23c; }
      &.is-abnormal { background: #f56c6c; }
    }
  }

  .status-legend {
    display: flex;
    justify-content: space-around;

    .legend-item {
      display: flex;
      align-items: center;
      gap: 8px;

      .legend-dot {
        width: 10px;
        height: 10px;
        border-radius: 50%;

        &.is-normal { background: #36b452; }
        &.is-warning { background: #e6a23c; }
        &.is-abnormal { background: #f56c6c; }
      }

      .legend-label {
        font-size: 14px;
        color: var(--jvs-text-color);
      }

      .legend-count {
        font-size: 18px;
        font-weight: 700;
        color: var(--jvs-text-color);
      }
    }
  }
}
</style>
