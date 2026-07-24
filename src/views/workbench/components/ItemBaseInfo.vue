<template>
  <div class="tab-pane-content">
    <!-- 基础信息卡片 -->
    <div class="info-card spc-premium-card" style="margin-top: 16px;">
      <div class="card-header">
        <span class="spc-section-title">
          <el-icon style="margin-right: 6px; font-size: 14px; color: #606266; vertical-align: -1px;">
            <svg>
              <use xlink:href="#icon-biaotitubiao"></use>
            </svg>
          </el-icon>检测项基础信息
        </span>
        <el-button type="primary" size="small" @click="emitEdit">编辑</el-button>
      </div>
      <div class="card-body" style="padding: 0 20px 20px 20px;">
        <el-descriptions :column="2" border size="default" class="spc-descriptions">
          <el-descriptions-item label="项目名称">
            {{ itemDetail.name || '-' }}
          </el-descriptions-item>
          <el-descriptions-item label="检测单位">
            {{ itemDetail.unit || (itemDetail.name && itemDetail.name.includes('硬度') ? 'HRC (洛氏硬度)' : '-') }}
          </el-descriptions-item>
          <el-descriptions-item label="数据类型">
            {{ itemDetail.dataType === 'VARIABLE_GROUPED' ? '计量型' : getOptionLabel(dataTypeOptions, itemDetail.dataType) }}
          </el-descriptions-item>
          <el-descriptions-item label="控制图类型">
            <span v-for="(sub, idx) in (dataTypeToSubCharts[itemDetail.dataType] || [])" :key="idx">
              <el-tag size="small" effect="plain" style="margin-right: 4px">{{ sub }}</el-tag>
            </span>
          </el-descriptions-item>
          <el-descriptions-item label="抽样方式">
            {{ itemDetail.samplingMethod === 'BY_TIME' && itemDetail.samplingConfig ? `每 ${itemDetail.samplingConfig} 抽样一次` : getOptionLabel(samplingMethodOptions, itemDetail.samplingMethod) }}
          </el-descriptions-item>
          <el-descriptions-item label="子组大小">
            {{ subgroupSize }}
          </el-descriptions-item>
          <el-descriptions-item label="规格">
            {{ formattedSpec }}
          </el-descriptions-item>
          <el-descriptions-item label="目标值 Target">
            {{ itemDetail.targetValue != null ? `${itemDetail.targetValue} ${itemDetail.unit || 'HRC'}` : '-' }}
          </el-descriptions-item>
          <el-descriptions-item label="CPK 目标">
            ≥ {{ itemDetail.cpkTarget || '1.33' }}
          </el-descriptions-item>
          <el-descriptions-item label="责任人">
            {{ itemDetail.owner || '-' }}
          </el-descriptions-item>
        </el-descriptions>
      </div>
    </div>

    <!-- 控制限卡片 -->
    <div class="info-card spc-premium-card" style="margin-top: 16px;">
      <div class="card-header">
        <span class="spc-section-title">
          <el-icon style="margin-right: 6px; font-size: 14px; color: #606266; vertical-align: -1px;">
             <svg>
              <use xlink:href="#icon-biaotitubiao"></use>
            </svg>
          </el-icon>
          控制限
        </span>
        <div class="header-btns">
          <el-button size="small" @click="recalculate">重新计算</el-button>
          <el-button size="small" @click="emitManualLimit">手动设置</el-button>
        </div>
      </div>
      <div class="card-body" style="padding: 0 20px 20px 20px;">
        <el-descriptions :column="2" border size="default" class="spc-descriptions">
          <template v-for="(sub, idx) in (controlLimits || [])" :key="idx">
            <el-descriptions-item v-if="sub.ucl != null" :label="`${sub.name || ('图' + (idx + 1))} UCL`">
              <span>{{ fmt(sub.ucl) }}</span>
              <span v-if="itemDetail.fixedLimitIs||false" class="limit-fixed-inline-tag">已固化</span>
            </el-descriptions-item>
            <el-descriptions-item v-if="sub.cl != null" :label="`${sub.name || ('图' + (idx + 1))} CL`">
              <span>{{ fmt(sub.cl) }}</span>
              <span v-if="itemDetail.fixedLimitIs||false" class="limit-fixed-inline-tag">已固化</span>
            </el-descriptions-item>
            <el-descriptions-item v-if="sub.lcl != null" :label="`${sub.name || ('图' + (idx + 1))} LCL`">
              <span>{{ fmt(sub.lcl) }}</span>
              <span v-if="itemDetail.fixedLimitIs||false" class="limit-fixed-inline-tag">已固化</span>
            </el-descriptions-item>
          </template>
          <el-descriptions-item v-if="chartResult?.capability?.sigma != null" label="过程标准差 σ">
            {{ fmt(chartResult.capability.sigma) }}
          </el-descriptions-item>
        </el-descriptions>
        <div v-if="!chartResult?.subCharts?.length" style="padding: 20px 0; text-align: center; color: var(--jvs-placeholder-color); font-size: 13px;">
          暂无控制限数据
        </div>
      </div>
    </div>

    <!-- 检查规则 -->
    <div class="info-card spc-premium-card" style="margin-top: 16px;">
      <div class="card-header">
        <span class="spc-section-title">
          <el-icon style="margin-right: 6px; font-size: 14px; color: #606266; vertical-align: -1px;">
             <svg>
              <use xlink:href="#icon-biaotitubiao"></use>
            </svg>
          </el-icon>
          检查规则
        </span>
      </div>
      <div class="rules-list-box">
        <div v-for="(rule, rIdx) in selectedRulesList" :key="rIdx" class="rule-item">
          {{ rIdx + 1 }}、{{ rule }}
        </div>
        <div v-if="selectedRulesList.length === 0" class="no-rules-tip">暂无启用的判异规则</div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch, onMounted } from 'vue'
import { dataTypeOptions, dataTypeToSubCharts, samplingMethodOptions, getOptionLabel } from '@/const/spc'
import {getLimitStatus,recalculateLimit} from '@/api/spc'

// 定义 Props 属性
const props = defineProps<{
  itemDetail: any
  chartResult: any
  selectedRulesList: string[]
  subgroupSize: number
  formattedSpec: string
}>()

interface ControlLimit {
  name: string
  ucl: number
  cl: number
  lcl: number
}
const controlLimits = ref<ControlLimit[]>([])

watch(() => props.itemDetail.id, (val) => {
  controlLimits.value = []
  let limitFixed = props.itemDetail.fixedLimitIs||false

  if(limitFixed){
    getLimitStatus(props.itemDetail.id).then(res => {
      res.data.data.forEach(item => {
        controlLimits.value.push({
          name: item.subChartName,
          ucl: item.ucl,
          cl: item.cl,
          lcl: item.lcl
        })
      })
    })

  }else{
    (props.itemDetail?.controlLimits??[]).forEach(item => {
      controlLimits.value.push({
        name: item.subChartName,
        ucl: item.ucl,
        cl: item.cl,
        lcl: item.lcl
      })
    })
  }
})


// 定义 Emits 事件
const emit = defineEmits<{
  (e: 'edit-item'): void
  (e: 'recalculate'): void
  (e: 'manual-limit'): void
}>()

// 业务用途：数值统一的小数点后 3 位精度格式化
function fmt(val: any): string {
  if (val == null || val === '') return '-'
  const num = Number(val)
  return isNaN(num) ? String(val) : num.toFixed(3)
}

function emitEdit() {
  emit('edit-item')
}

function recalculate() {
  recalculateLimit(props.itemDetail.id).then(res => {
    controlLimits.value = []
    res.data.data.forEach(item => {
      controlLimits.value.push({
        name: item.subChartName,
        ucl: item.ucl,
        cl: item.cl,
        lcl: item.lcl
      })
    })
  })
}

function emitManualLimit() {
  emit('manual-limit')
}
</script>

<style lang="scss" scoped>
/* 已固化行内标注小标签 */
.limit-fixed-inline-tag {
  display: inline-block;
  margin-left: 8px;
  padding: 1px 7px;
  background: rgba(103, 194, 58, 0.1);
  color: #67c23a;
  border-radius: 9px;
  font-size: 11px;
  line-height: 16px;
  vertical-align: 1px;
}

/* 卡片 */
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

    .header-btns { display: flex; gap: 8px; }
  }

  .card-body { padding: 20px; }
}

/* 基础信息卡片 */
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

/* 检查规则 */
.rules-list-box {
  padding: 16px 20px;
  display: flex;
  flex-direction: column;
  gap: 8px;

  .rule-item {
    font-size: 13px;
    color: #555;
    background: var(--jvs-background);
    padding: 10px 14px;
    border-radius: 4px;
    border: 1px solid var(--jvs-border-color);
  }

  .no-rules-tip { text-align: center; color: var(--jvs-placeholder-color); padding: 12px; }
}
</style>
