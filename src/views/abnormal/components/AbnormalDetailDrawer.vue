<template>
  <el-drawer
    v-model="drawerVisible"
    size="880px"
    :destroy-on-close="true"
    :show-close="false"
    class="high-fidelity-drawer"
    append-to-body
    @closed="handleClosed"
  >
    <!-- 头部自定义结构 -->
    <template #header>
      <div class="drawer-header-custom">
        <div class="drawer-title-row">
          <span class="title-text">异常详情-{{ curRecord?.code }}</span>
          <span class="status-tag" :class="'is-' + (curRecord?.status || 'pending').toLowerCase()">
            ● {{ getStatusText(curRecord?.status) }}
          </span>
        </div>
        <div class="drawer-header-ops">
          <el-icon class="close-icon" @click="drawerVisible = false"><Close /></el-icon>
        </div>
      </div>
    </template>

    <!-- 抽屉主体 -->
    <div v-loading="drawerLoading" class="drawer-body-container">
      <!-- 步骤条 -->
      <div class="steps-wrapper">
        <el-steps :active="activeStep" align-center finish-status="success">
          <el-step title="异常触发" :description="curRecord?.abnormalTime || '-'" />
          <el-step title="异常确认" description="判断是否有效" />
          <el-step title="异常定位" description="确认异常位置" />
          <el-step title="异常处理" description="分析并处理" />
          <el-step title="复检关闭" description="复检合格后关闭" />
        </el-steps>
      </div>

      <!-- 页签切换 -->
      <el-tabs v-model="activeTab" class="drawer-tabs">
        <!-- 标签一：异常详情 -->
        <el-tab-pane label="异常详情" name="detail">
          <div class="pane-content-scroll">
            <!-- Descriptions 网格 -->
            <div class="detail-section">
              <div class="section-sub-title">■ 基础信息</div>
              <el-descriptions :column="2" border class="custom-descriptions">
                <el-descriptions-item label="异常编号">{{ curRecord?.code }}</el-descriptions-item>
                <el-descriptions-item label="异常时间">{{ curRecord?.abnormalTime }}</el-descriptions-item>
                <el-descriptions-item label="异常等级">
                  <span class="level-badge" :class="'is-' + (curRecord?.abnormalLevel || 'p1').toLowerCase()">
                    {{ curRecord?.abnormalLevel || 'P1' }}
                  </span>
                </el-descriptions-item>
                <el-descriptions-item label="产品名称">{{ curRecord?.productName || curItemDetail?.productName || '-' }}</el-descriptions-item>
                <el-descriptions-item label="工序">{{ curRecord?.processName || curItemDetail?.processName || '-' }}</el-descriptions-item>
                <el-descriptions-item label="检查项目">{{ curRecord?.inspectionItemName || curItemDetail?.name || '-' }}</el-descriptions-item>
                <el-descriptions-item label="控制图">{{ getOptionLabel(chartTypeOptions, curRecord?.dataType) }}</el-descriptions-item>
                <el-descriptions-item label="中心线 (CL)">{{ curRecord?.cl != null ? curRecord.cl : '-' }}</el-descriptions-item>
              </el-descriptions>
            </div>

            <div class="detail-section">
              <div class="section-sub-title">■ 异常点信息</div>
              <el-descriptions :column="2" border class="custom-descriptions">
                <el-descriptions-item label="检测值">
                  <span class="text-danger font-bold">{{ curRecord?.abnormalValue != null ? curRecord.abnormalValue : '-' }}</span>
                </el-descriptions-item>
                <el-descriptions-item label="目标值">{{ curItemDetail?.targetValue != null ? curItemDetail.targetValue : '-' }}</el-descriptions-item>
                <el-descriptions-item label="偏离量">
                  <span class="text-danger">{{ getDeviationText() }}</span>
                </el-descriptions-item>
                <el-descriptions-item label="采样方式">自动采集</el-descriptions-item>
              </el-descriptions>
            </div>

            <div class="detail-section">
              <div class="section-sub-title">■ 控制线信息</div>
              <el-descriptions :column="2" border class="custom-descriptions">
                <el-descriptions-item label="上规格限 USL">{{ curItemDetail?.usl != null ? curItemDetail.usl : '-' }}</el-descriptions-item>
                <el-descriptions-item label="下规格限 LSL">{{ curItemDetail?.lsl != null ? curItemDetail.lsl : '-' }}</el-descriptions-item>
                <el-descriptions-item label="上控制限 UCL">
                  <span class="text-warning">{{ curRecord?.ucl != null ? curRecord.ucl : '-' }}</span>
                </el-descriptions-item>
                <el-descriptions-item label="下控制限 LCL">{{ curRecord?.lcl != null ? curRecord.lcl : '-' }}</el-descriptions-item>
              </el-descriptions>
            </div>

            <div class="detail-section">
              <div class="section-sub-title">■ 触发规则</div>
              <el-descriptions :column="1" border class="custom-descriptions">
                <el-descriptions-item label="触发规则">
                  <el-tag v-for="r in (curRecord?.abnormalRules || [])" :key="r.ruleCode" type="danger" size="small" style="margin-right: 6px;">
                    {{ r.ruleCode }}: {{ r.ruleDescription }}
                  </el-tag>
                  <span v-if="!curRecord?.abnormalRules?.length">-</span>
                </el-descriptions-item>
              </el-descriptions>
            </div>

            <!-- 关联控制图 -->
            <div class="detail-section">
              <div class="section-sub-title" style="display:flex; justify-content:space-between; align-items:center;">
                <span>■ 关联控制图</span>
                <span class="sub-chart-info" style="font-size:12px; color:#86909c;">{{ curChartTypeLabel }}</span>
              </div>
              <div class="chart-container-wrapper">
                <div ref="chartRef" class="detail-echart"></div>
                <el-empty v-if="!chartDataAvailable" description="暂无关联控制图数据" :image-size="80" style="padding: 20px 0;" />
              </div>
            </div>

            <!-- 前后数据 -->
            <div class="detail-section">
              <div class="section-sub-title">■ 前后数据</div>
              <el-table :data="nearbyPoints" border size="small" class="nearby-table">
                <el-table-column prop="index" label="序号" width="80" align="center" />
                <el-table-column prop="time" label="采样时间" min-width="150" />
                <el-table-column prop="value" label="测量值" align="right">
                  <template #default="{ row }">
                    <span :class="{ 'text-danger font-bold': row.abnormal }">{{ row.value }}</span>
                  </template>
                </el-table-column>
                <el-table-column prop="relativeCl" label="相对CL" align="right" />
                <el-table-column prop="relativeSigma" label="相对σ" align="center" />
                <el-table-column prop="hitRule" label="是否命中" min-width="120" show-overflow-tooltip>
                  <template #default="{ row }">
                    <span v-if="row.abnormal" class="text-danger">{{ formatRules(row.violatedRules) }}</span>
                    <span v-else>--</span>
                  </template>
                </el-table-column>
              </el-table>
            </div>

            <!-- 原始数据 -->
            <div class="detail-section" style="margin-bottom: 40px;">
              <div class="section-sub-title">■ 原始数据</div>
              <el-table :data="rawGroupData" border size="small" class="nearby-table">
                <el-table-column prop="index" label="测点" width="100" align="center" />
                <el-table-column v-for="col in rawGroupCols" :key="col" :prop="'v' + col" :label="String(col)" align="right" />
                <el-table-column prop="avg" label="均值 X" align="right" />
                <el-table-column prop="range" label="极差 R" align="right" />
              </el-table>
            </div>
          </div>
        </el-tab-pane>

        <!-- 标签二：异常确认 -->
        <el-tab-pane label="异常确认" name="confirm">
          <div class="pane-content-scroll">
            <!-- PENDING 状态下展示表单 -->
            <el-form
              v-if="curRecord?.status === 'PENDING'"
              ref="confirmFormRef"
              :model="confirmForm"
              :rules="confirmRules"
              label-position="top"
              style="padding: 12px 4px;"
            >
              <el-form-item label="是否有效异常" prop="validAbnormal">
                <el-radio-group v-model="confirmForm.validAbnormal">
                  <el-radio :value="true">是（进入处理）</el-radio>
                  <el-radio :value="false">否（无效异常，直接关闭）</el-radio>
                </el-radio-group>
              </el-form-item>
              <el-row v-if="confirmForm.validAbnormal" :gutter="16">
                <el-col :span="12">
                  <el-form-item label="处理人" prop="handlerName" required>
                    <el-input
                      v-model="confirmForm.handlerName"
                      placeholder="请选择处理人"
                      readonly
                      @click="openUserSelector('confirm')"
                    >
                      <template #append>
                        <el-button @click="openUserSelector('confirm')">选择</el-button>
                      </template>
                    </el-input>
                  </el-form-item>
                </el-col>
                <el-col :span="12">
                  <el-form-item label="计划完成时间" prop="planFinishTime" required>
                    <el-date-picker
                      v-model="confirmForm.planFinishTime"
                      type="datetime"
                      placeholder="请选择日期时间"
                      value-format="YYYY-MM-DD HH:mm:ss"
                      style="width: 100%"
                    />
                  </el-form-item>
                </el-col>
              </el-row>
              <el-form-item label="确认说明" prop="confirmDesc" required>
                <el-input
                  v-model="confirmForm.confirmDesc"
                  type="textarea"
                  :rows="4"
                  placeholder="测量值已超出规格上限，且伴随持续异常趋势，判定为有效异常，需立即处理。"
                />
              </el-form-item>
              <div class="form-submit-row">
                <el-button @click="drawerVisible = false">取消</el-button>
                <el-button type="primary" :loading="confirmLoading" @click="submitConfirm">提交确认</el-button>
              </div>
            </el-form>

            <!-- 非 PENDING 状态只读展示 -->
            <div v-else class="read-only-pane">
              <el-descriptions :column="2" border class="custom-descriptions">
                <el-descriptions-item label="是否有效异常" :span="2">
                  <el-tag :type="curRecord?.validAbnormal ? 'success' : 'info'">
                    {{ curRecord?.validAbnormal ? '是（有效异常）' : '否（无效异常）' }}
                  </el-tag>
                </el-descriptions-item>
                <el-descriptions-item label="确认时间">{{ curRecord?.confirmTime || '-' }}</el-descriptions-item>
                <el-descriptions-item label="处理人">{{ curRecord?.handlerName || '-' }}</el-descriptions-item>
                <el-descriptions-item label="计划完成时间">{{ curRecord?.planFinishTime || '-' }}</el-descriptions-item>
                <el-descriptions-item label="确认说明" :span="2">{{ curRecord?.confirmDesc || '-' }}</el-descriptions-item>
              </el-descriptions>
            </div>
          </div>
        </el-tab-pane>

        <!-- 标签三：异常定位 -->
        <el-tab-pane label="异常定位" name="analysis">
          <div class="pane-content-scroll">
            <!-- ANALYSIS 状态展示编辑表单 -->
            <el-form
              v-if="curRecord?.status === 'ANALYSIS'"
              ref="analysisFormRef"
              :model="analysisForm"
              :rules="analysisRules"
              label-position="top"
              style="padding: 12px 4px;"
            >
              <el-form-item label="异常等级" prop="abnormalLevel">
                <el-select v-model="analysisForm.abnormalLevel" placeholder="请选择异常等级" style="width: 200px">
                  <el-option v-for="lvl in ['p1','p2','p3','p4','p5']" :key="lvl" :label="lvl.toUpperCase()" :value="lvl" />
                </el-select>
              </el-form-item>
              <el-form-item label="是否采取临时措施" prop="takenTempMeasure">
                <el-radio-group v-model="analysisForm.takenTempMeasure">
                  <el-radio :value="true">是</el-radio>
                  <el-radio :value="false">否</el-radio>
                </el-radio-group>
              </el-form-item>
              <el-form-item v-if="analysisForm.takenTempMeasure" prop="tempMeasure" label="临时措施" required>
                <el-input
                  v-model="analysisForm.tempMeasure"
                  type="textarea"
                  :rows="3"
                  placeholder="请输入临时隔离、复测、限额调整等应急处置方案"
                />
              </el-form-item>
              <el-form-item label="根本原因" prop="rootCause" required>
                <el-select v-model="analysisForm.rootCause" placeholder="请选择根本原因大类" style="width: 100%">
                  <el-option label="设备故障" value="设备故障" />
                  <el-option label="操作不当" value="操作不当" />
                  <el-option label="材料异常" value="材料异常" />
                  <el-option label="工艺参数偏差" value="工艺参数偏差" />
                  <el-option label="环境因素" value="环境因素" />
                  <el-option label="其它" value="其它" />
                </el-select>
              </el-form-item>
              <el-form-item label="根本原因分析" prop="rootCauseAnalysis">
                <el-input
                  v-model="analysisForm.rootCauseAnalysis"
                  type="textarea"
                  :rows="3"
                  placeholder="请输入对人、机、料、法、环等层面的深入根因追溯分析"
                />
              </el-form-item>
              <el-form-item label="是否影响生产" prop="affectProduction" required>
                <el-radio-group v-model="analysisForm.affectProduction">
                  <el-radio :value="true">是</el-radio>
                  <el-radio :value="false">否</el-radio>
                </el-radio-group>
              </el-form-item>
              <el-row v-if="analysisForm.affectProduction" :gutter="12" class="align-items-end">
                <el-col :span="8">
                  <el-form-item label="影响范围" prop="affectScope">
                    <el-select v-model="analysisForm.affectScope" placeholder="请选择影响范围" style="width: 100%">
                      <el-option label="单批次" value="单批次" />
                      <el-option label="跨批次" value="跨批次" />
                      <el-option label="连续生产时段" value="连续生产时段" />
                    </el-select>
                  </el-form-item>
                </el-col>
                <el-col :span="8">
                  <el-form-item label="影响产品数" prop="affectProductCount">
                    <el-input-number v-model="analysisForm.affectProductCount" :min="0" placeholder="请输入数量" style="width: 100%" />
                  </el-form-item>
                </el-col>
                <el-col :span="8">
                  <el-form-item label="影响时间段" prop="affectTimeRange">
                    <el-date-picker
                      v-model="analysisAffectTimeRange"
                      type="datetimerange"
                      range-separator="-"
                      start-placeholder="开始"
                      end-placeholder="结束"
                      value-format="YYYY-MM-DD HH:mm:ss"
                      style="width: 100%"
                    />
                  </el-form-item>
                </el-col>
              </el-row>
              <div class="form-submit-row" style="margin-top: 32px;">
                <el-button @click="drawerVisible = false">关闭</el-button>
                <el-button type="primary" :loading="analysisLoading" @click="submitAnalysis">提交定位</el-button>
              </div>
            </el-form>

            <!-- 非ANALYSIS状态展示只读 -->
            <div v-else class="read-only-pane">
              <el-descriptions :column="2" border class="custom-descriptions">
                <el-descriptions-item label="异常等级">
                  <span class="level-badge" :class="'is-' + (curRecord?.abnormalLevel || 'p1').toLowerCase()">
                    {{ (curRecord?.abnormalLevel || 'P1').toUpperCase() }}
                  </span>
                </el-descriptions-item>
                <el-descriptions-item label="是否采取临时措施">
                  <el-tag :type="curRecord?.takenTempMeasure ? 'warning' : 'info'">
                    {{ curRecord?.takenTempMeasure ? '是' : '否' }}
                  </el-tag>
                </el-descriptions-item>
                <el-descriptions-item label="临时措施" :span="2">{{ curRecord?.tempMeasure || '未采取临时措施' }}</el-descriptions-item>
                <el-descriptions-item label="根本原因">{{ curRecord?.rootCause?.rootCause || '-' }}</el-descriptions-item>
                <el-descriptions-item label="根本原因分析" :span="2">{{ curRecord?.rootCause?.analysis || '-' }}</el-descriptions-item>
                <el-descriptions-item label="是否影响生产">
                  <el-tag :type="curRecord?.affectProduction ? 'danger' : 'success'">
                    {{ curRecord?.affectProduction ? '是' : '否' }}
                  </el-tag>
                </el-descriptions-item>
                <el-descriptions-item label="影响范围" v-if="curRecord?.affectProduction">
                  {{ getRecordAffectScopeText() }}
                </el-descriptions-item>
              </el-descriptions>
            </div>
          </div>
        </el-tab-pane>

        <!-- 标签四：异常处理 -->
        <el-tab-pane label="异常处理" name="handle">
          <div class="pane-content-scroll">
            <!-- 处理记录列表 -->
            <div class="reinspect-timeline-section">
              <div class="timeline-title-row">
                <span class="timeline-title-text">■ 处理记录</span>
              </div>
              <div v-if="handleRecords.length" class="custom-timeline">
                <div
                  v-for="(rec, index) in handleRecords"
                  :key="index"
                  class="timeline-node"
                >
                  <div class="node-dot" :class="'is-success'"></div>
                  <div class="node-line" v-if="index < handleRecords.length - 1"></div>
                  <div class="node-content-box">
                    <div class="node-header">
                      <span class="node-badge" :class="'is-success'">
                        第 {{ handleRecords.length - index }} 次处理 · {{ rec.result || '处理完成' }}
                      </span>
                    </div>
                    <div class="node-info-row">
                      <span class="node-label">处理人：</span>{{ rec.createBy || '-' }}
                    </div>
                    <div class="node-info-row">
                      <span class="node-label">提交时间：</span>{{ rec.createTime || '-' }}
                    </div>
                    <div class="node-info-row">
                      <span class="node-label">处理时间：</span>{{ rec.handleTime || '-' }}
                    </div>
                    <div class="node-info-row">
                      <span class="node-label">处理措施：</span>{{ rec.handleMeasure || '-' }}
                    </div>
                    <div v-if="rec.attachments && rec.attachments.length" class="node-attachments">
                      <el-link
                        v-for="(att, ai) in rec.attachments"
                        :key="ai"
                        type="primary"
                        :underline="false"
                        :href="'/jvs-public' + att"
                        target="_blank"
                        style="margin-right: 12px;"
                      >
                        <el-icon><Paperclip /></el-icon>
                        附件{{ ai + 1 }}
                      </el-link>
                    </div>
                  </div>
                </div>
              </div>
              <el-empty v-else description="暂无处理记录" :image-size="60" style="padding: 10px 0;" />
            </div>

            <div v-if="curRecord?.status === 'PROCESSING'" class="form-submit-row" style="margin-top: 32px;">
              <el-button @click="drawerVisible = false">取消</el-button>
              <el-button type="primary" @click="openHandleDialog">
                提交处理
              </el-button>
              <el-button type="success" :loading="closeLoading" @click="confirmCloseAbnormal">
                关闭工单
              </el-button>
            </div>
          </div>
        </el-tab-pane>
      </el-tabs>
    </div>

    <!-- 新增处理记录弹窗 -->
    <el-dialog v-model="handleDialogVisible" title="处理记录" width="560px" append-to-body>
      <el-form ref="handleDialogFormRef" :model="handleDialogForm" :rules="handleDialogRules" label-position="top">
        <el-form-item label="处理措施" prop="handleMeasure" required>
          <el-input
            v-model="handleDialogForm.handleMeasure"
            type="textarea"
            :rows="4"
            placeholder="请输入处理措施、改善方案等"
          />
        </el-form-item>
        <el-form-item label="处理时间">
          <el-date-picker
            v-model="handleDialogForm.handleTime"
            type="datetime"
            style="width: 100%;"
            value-format="YYYY-MM-DD HH:mm:ss"
          />
        </el-form-item>
        <el-form-item label="附件">
          <el-upload
            v-model:file-list="handleDialogForm.attachments"
            :http-request="handleFileUpload"
            :on-remove="handleFileRemove"
            :before-upload="beforeFileUpload"
            multiple
          >
            <el-button type="primary" :icon="Paperclip" :loading="uploading">点击上传</el-button>
            <template #tip>
              <div style="font-size: 12px; color: #999;">支持图片、文档等，单文件不超过20MB</div>
            </template>
          </el-upload>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="handleDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="handleLoading" @click="submitHandleDialog">确认提交</el-button>
      </template>
    </el-dialog>

    <!-- 人员选择器 -->
    <UserSelector
      ref="userSelectorRef"
      :isRadio="true"
      :userEnable="true"
      dialogTitle="选择处理人"
      @submit="onUserSelectSubmit"
    />
  </el-drawer>
</template>

<script setup lang="ts">
import { ref, reactive, watch, nextTick, onMounted, onBeforeUnmount } from 'vue'
import { ElNotification, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'
import { Close, Warning, Clock, CircleCheck, Histogram, Paperclip } from '@element-plus/icons-vue'
import * as echarts from 'echarts'
import {
  abnormalConfirm,
  abnormalAnalysis,
  abnormalHandle,
  abnormalClose,
  abnormalDetail,
  abnormalListHandle,
  inspectionItemDetail,
  generateChart,
  uploadFile
} from '@/api/spc'
import { chartTypeOptions, getOptionLabel } from '@/const/spc'
import UserSelector from '@/components/UserSelector.vue'

// 定义 Props
const props = defineProps<{
  recordId: string
}>()

// 定义 Emits
const emit = defineEmits<{
  (e: 'action-success'): void
}>()

// 控制抽屉双向绑定
const drawerVisible = defineModel<boolean>('visible', { required: true })

let resizeObserver: ResizeObserver | null = null

const drawerLoading = ref(false)
const activeTab = ref('detail')
const activeStep = ref(0)

const curRecord = ref<any>(null)
const curItemDetail = ref<any>(null)

// ECharts 元素
const chartRef = ref<HTMLElement | null>(null)
let chartInstance: echarts.ECharts | null = null
const chartDataAvailable = ref(false)
const curChartTypeLabel = ref('近25组数据')

// 异常点附近的前后点与子组原始数据
const nearbyPoints = ref<any[]>([])
const rawGroupData = ref<any[]>([])
const rawGroupCols = ref<number[]>([1, 2, 3, 4, 5])

// 监听展示变化与记录改变
watch([drawerVisible, () => props.recordId], ([visible, recId]) => {
  if (visible && recId) {
    openDrawer(recId)
  }
})

// 业务用途：关闭抽屉时的各种本地表单重置和资源销毁
function handleClosed() {
  curRecord.value = null
  curItemDetail.value = null
  nearbyPoints.value = []
  rawGroupData.value = []
  handleRecords.value = []
  chartInstance?.dispose()
  chartInstance = null
}

function getStatusText(status: string) {
  if (status === 'PENDING') return '待处理'
  if (status === 'ANALYSIS') return '定位中'
  if (status === 'PROCESSING') return '处理中'
  if (status === 'CLOSED') return '已关闭'
  return status || '-'
}

// 业务用途：异常偏离量计算展示逻辑
function getDeviationText() {
  if (!curRecord.value) return '-'
  const val = Number(curRecord.value.abnormalValue)
  const cl = Number(curRecord.value.cl)
  if (isNaN(val) || isNaN(cl)) return '-'
  const diff = val - cl
  const percent = cl ? ((diff / cl) * 100).toFixed(2) : '0'
  const sign = diff >= 0 ? '+' : ''
  const unit = curItemDetail.value?.unit || ''
  return `${sign}${diff.toFixed(2)} ${unit} (${sign}${percent}%)`
}

function getRecordAffectScopeText() {
  if (!curRecord.value?.affectScope) return '-'
  const s = curRecord.value.affectScope.scope || ''
  const c = curRecord.value.affectScope.count
  const st = curRecord.value.affectScope.start || ''
  const et = curRecord.value.affectScope.end || ''
  let text = s
  if (c != null) text += `, 影响产品数: ${c}件`
  if (st && et) text += `, 影响时段: ${st} ~ ${et}`
  return text
}

// 格式化 Nelson 判异违例描述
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

/* ================= 人员选择器 ================= */
const userSelectorRef = ref()
const userSelectTarget = ref<'confirm'>('confirm')

function openUserSelector(target: 'confirm') {
  userSelectTarget.value = target
  const existing = confirmForm.handlerId ? [{ id: confirmForm.handlerId, name: confirmForm.handlerName }] : []
  userSelectorRef.value?.openDialog(existing)
}

function onUserSelectSubmit(selected: any[]) {
  if (selected.length > 0) {
    const user = selected[0]
    if (userSelectTarget.value === 'confirm') {
      confirmForm.handlerId = user.id
      confirmForm.handlerName = user.name
    }
  }
}

/* ================= 1. 异常确认 ================= */
const confirmFormRef = ref<FormInstance>()
const confirmLoading = ref(false)
const confirmForm = reactive({
  validAbnormal: true,
  handlerId: '',
  handlerName: '',
  planFinishTime: '',
  confirmDesc: ''
})
const confirmRules: FormRules = {
  confirmDesc: [{ required: true, message: '请输入确认说明', trigger: 'blur' }],
  handlerName: [{ required: true, message: '请选择处理人', trigger: 'change' }],
  planFinishTime: [{ required: true, message: '请选择计划完成时间', trigger: 'change' }]
}

async function submitConfirm() {
  if (!confirmFormRef.value) return
  await confirmFormRef.value.validate(async (valid) => {
    if (!valid) return
    confirmLoading.value = true
    try {
      const res = await abnormalConfirm({
        abnormalRecordId: props.recordId,
        validAbnormal: confirmForm.validAbnormal,
        handlerId: confirmForm.handlerId,
        handlerName: confirmForm.handlerName,
        planFinishTime: confirmForm.planFinishTime,
        confirmDesc: confirmForm.confirmDesc
      })
      if (res.data?.code === 0) {
        ElNotification({ title: '提示', message: '确认成功', type: 'success', position: 'bottom-right' })
        emit('action-success')
      }
    } finally {
      confirmLoading.value = false
    }
  })
}

/* ================= 2. 异常定位 ================= */
const analysisFormRef = ref<FormInstance>()
const analysisLoading = ref(false)
const analysisAffectTimeRange = ref<string[]>([])
const analysisForm = reactive({
  abnormalLevel: '',
  takenTempMeasure: false,
  tempMeasure: '',
  rootCause: '',
  rootCauseAnalysis: '',
  affectProduction: false,
  affectScope: '',
  affectProductCount: undefined as number | undefined
})
const analysisRules: FormRules = {
  rootCause: [{ required: true, message: '请选择根本原因', trigger: 'change' }],
  affectProduction: [{ required: true, message: '请选择是否影响生产', trigger: 'change' }]
}

async function submitAnalysis() {
  if (!analysisFormRef.value) return
  await analysisFormRef.value.validate(async (valid) => {
    if (!valid) return
    analysisLoading.value = true
    try {
      const postData: any = {
        abnormalRecordId: props.recordId,
        abnormalLevel: analysisForm.abnormalLevel || undefined,
        takenTempMeasure: analysisForm.takenTempMeasure,
        tempMeasure: analysisForm.takenTempMeasure ? analysisForm.tempMeasure : '',
        rootCause: analysisForm.rootCause,
        rootCauseAnalysis: analysisForm.rootCauseAnalysis,
        affectProduction: analysisForm.affectProduction,
        affectScope: analysisForm.affectProduction ? analysisForm.affectScope : '',
        affectProductCount: analysisForm.affectProduction ? analysisForm.affectProductCount : null
      }
      if (analysisForm.affectProduction && analysisAffectTimeRange.value && analysisAffectTimeRange.value.length === 2) {
        postData.affectStartTime = analysisAffectTimeRange.value[0]
        postData.affectEndTime = analysisAffectTimeRange.value[1]
      }
      const res = await abnormalAnalysis(postData)
      if (res.data?.code === 0) {
        ElNotification({ title: '提示', message: '定位提交成功', type: 'success', position: 'bottom-right' })
        emit('action-success')
      }
    } finally {
      analysisLoading.value = false
    }
  })
}

/* ================= 3. 异常处理 ================= */
const handleRecords = ref<any[]>([])
const handleDialogVisible = ref(false)
const handleDialogFormRef = ref<FormInstance>()
const handleLoading = ref(false)
const closeLoading = ref(false)
const handleDialogForm = reactive({
  handleMeasure: '',
  handleTime: '',
  attachments: [] as any[]
})
const handleDialogRules: FormRules = {
  handleMeasure: [{ required: true, message: '请输入处理措施', trigger: 'blur' }]
}

// 附件上传状态
const uploading = ref(false)

function beforeFileUpload(file: File) {
  const isLt20M = file.size / 1024 / 1024 < 20
  if (!isLt20M) {
    ElNotification({ title: '警告', message: '上传文件大小不能超过 20MB', type: 'warning' })
  }
  return isLt20M
}

async function handleFileUpload(options: any) {
  uploading.value = true
  try {
    const res = await uploadFile(options.file)
    if (res.data?.code === 0) {
      const fileName = res.data.data?.fileName || res.data.data
      const fileItem = handleDialogForm.attachments.find(f => f.uid === options.file.uid)
      if (fileItem) {
        fileItem.name = options.file.name
        fileItem.url = fileName
      } else {
        handleDialogForm.attachments.push({ name: options.file.name, url: fileName, uid: options.file.uid })
      }
      ElNotification({ title: '提示', message: '上传成功', type: 'success', position: 'bottom-right' })
    }
  } catch (e) {
    ElNotification({ title: '错误', message: '上传失败', type: 'error', position: 'bottom-right' })
  } finally {
    uploading.value = false
  }
}

function handleFileRemove(file: any) {
  const idx = handleDialogForm.attachments.findIndex(f => f.uid === file.uid || f.url === file.url)
  if (idx > -1) {
    handleDialogForm.attachments.splice(idx, 1)
  }
}

function openHandleDialog() {
  handleDialogForm.handleTime = ''
  handleDialogForm.handleMeasure = ''
  handleDialogForm.attachments = []
  handleDialogVisible.value = true
}

async function submitHandleDialog() {
  if (!handleDialogFormRef.value) return
  await handleDialogFormRef.value.validate(async (valid) => {
    if (!valid) return
    handleLoading.value = true
    try {
      const res = await abnormalHandle({
        abnormalRecordId: props.recordId,
        handleMeasure: handleDialogForm.handleMeasure,
        handleTime: handleDialogForm.handleTime,
        attachments: handleDialogForm.attachments.map(f => f.url).filter(Boolean)
      })
      if (res.data?.code === 0) {
        ElNotification({ title: '提示', message: '处理提交成功', type: 'success', position: 'bottom-right' })
        handleDialogVisible.value = false
        const handleRes = await abnormalListHandle(props.recordId)
        if (handleRes.data.code === 0) {
          handleRecords.value = handleRes.data.data || []
        }
      }
    } finally {
      handleLoading.value = false
    }
  })
}

/* ================= 4. 关闭工单 ================= */
async function confirmCloseAbnormal() {
  ElMessageBox.confirm('确认该异常已处理完成并关闭工单？', '关闭确认', {
    confirmButtonText: '确认关闭',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(async () => {
    closeLoading.value = true
    try {
      const res = await abnormalClose(props.recordId)
      if (res.data?.code === 0) {
        ElNotification({ title: '提示', message: '工单关闭成功', type: 'success', position: 'bottom-right' })
        emit('action-success')
      }
    } finally {
      closeLoading.value = false
    }
  }).catch(() => {})
}

/* ================= 核心数据异步加载 ================= */
async function openDrawer(recId: string) {
  drawerLoading.value = true
  activeTab.value = 'detail'
  curItemDetail.value = null
  nearbyPoints.value = []
  rawGroupData.value = []
  handleRecords.value = []

  // 重置确认表单
  confirmForm.validAbnormal = true
  confirmForm.handlerId = ''
  confirmForm.handlerName = ''
  confirmForm.planFinishTime = ''
  confirmForm.confirmDesc = ''

  try {
    const res = await abnormalDetail(recId)
    if (res.data.code === 0) {
      const detail = res.data.data || {}
      curRecord.value = detail

      if (detail.status === 'PENDING') activeStep.value = 1
      else if (detail.status === 'ANALYSIS') activeStep.value = 2
      else if (detail.status === 'PROCESSING') activeStep.value = 3
      else if (detail.status === 'CLOSED') activeStep.value = 4
      else activeStep.value = 0

      // 填充定位表单
      analysisForm.abnormalLevel = detail.abnormalLevel || ''
      analysisForm.takenTempMeasure = detail.takenTempMeasure || false
      analysisForm.tempMeasure = detail.tempMeasure || ''
      analysisForm.rootCause = detail.rootCause?.rootCause || ''
      analysisForm.rootCauseAnalysis = detail.rootCause?.analysis || ''
      analysisForm.affectProduction = detail.affectProduction || false
      analysisForm.affectScope = detail.affectScope?.scope || ''
      analysisForm.affectProductCount = detail.affectScope?.count || undefined
      if (detail.affectScope?.start && detail.affectScope?.end) {
        analysisAffectTimeRange.value = [detail.affectScope.start, detail.affectScope.end]
      } else {
        analysisAffectTimeRange.value = []
      }
    }

    const handleRes = await abnormalListHandle(recId)
    if (handleRes.data.code === 0) {
      handleRecords.value = handleRes.data.data || []
    }

    if (curRecord.value?.inspectionItemId) {
      const itemRes = await inspectionItemDetail(curRecord.value.inspectionItemId)
      if (itemRes.data.code === 0) {
        curItemDetail.value = itemRes.data.data?.item || itemRes.data.data
      }
      await fetchChartAndPlot(curRecord.value)
    }
  } catch (err) {
    console.error(err)
  } finally {
    drawerLoading.value = false
  }
}

async function fetchChartAndPlot(row: any) {
  chartDataAvailable.value = false
  try {
    const chartRes = await generateChart(row.inspectionItemId)
    if (chartRes.data?.code === 0 && chartRes.data?.data) {
      const chartResult = chartRes.data.data
      if (chartResult.subCharts && chartResult.subCharts.length) {
        chartDataAvailable.value = true
        const sub = chartResult.subCharts[0]
        curChartTypeLabel.value = `${sub.chartType || 'X-R'}图 · 近25组数据`

        if (sub.dataPoints && sub.dataPoints.length) {
          const index = sub.dataPoints.findIndex((p: any) => p.abnormal && Math.abs(p.value - row.abnormalValue) < 0.0001)
          const targetIdx = index !== -1 ? index : sub.dataPoints.length - 1
          const start = Math.max(0, targetIdx - 2)
          const end = Math.min(sub.dataPoints.length - 1, targetIdx + 2)

          const list: any[] = []
          for (let i = start; i <= end; i++) {
            const p = sub.dataPoints[i]
            const diff = sub.cl != null ? p.value - sub.cl : 0
            const sigma = sub.ucl != null && sub.cl != null ? (sub.ucl - sub.cl) / 3 : 1
            const relativeSigma = sigma ? (diff / sigma).toFixed(2) + 'σ' : '-'

            list.push({
              index: p.index,
              time: p.timeField || row.abnormalTime || '-',
              value: p.value,
              relativeCl: diff >= 0 ? '+' + diff.toFixed(3) : diff.toFixed(3),
              relativeSigma,
              abnormal: p.abnormal,
              violatedRules: p.violatedRules
            })
          }
          nearbyPoints.value = list

          const groupList: any[] = []
          const colsCount = sub.dataPoints[targetIdx]?.sampleValues?.length || 5
          rawGroupCols.value = Array.from({ length: colsCount }, (_, i) => i + 1)

          const mainPt = sub.dataPoints[targetIdx]
          if (mainPt) {
            const rowObj: any = { index: '#' + mainPt.index }
            if (mainPt.sampleValues) {
              mainPt.sampleValues.forEach((v: number, idx: number) => {
                rowObj['v' + (idx + 1)] = v
              })
            }
            rowObj.avg = mainPt.value != null ? mainPt.value.toFixed(3) : '-'
            rowObj.range = mainPt.rangeValue != null ? mainPt.rangeValue.toFixed(3) : '-'
            groupList.push(rowObj)
          }
          rawGroupData.value = groupList
        }

        nextTick(() => {
          if (chartRef.value) {
            resizeObserver?.disconnect()
            chartInstance = echarts.init(chartRef.value)
            renderChart(sub, row.abnormalValue)
            if (window.ResizeObserver) {
              resizeObserver?.observe(chartRef.value)
            }
          }
        })
      }
    }
  } catch (err) {
    console.error(err)
  }
}

function renderChart(sub: any, highlightVal: number) {
  if (!chartInstance) return

  const categories: string[] = []
  const seriesData: any[] = []

  if (sub.dataPoints && sub.dataPoints.length) {
    sub.dataPoints.forEach((p: any) => {
      categories.push(`#${p.index}`)
      const isCurAbnormal = p.abnormal && Math.abs(p.value - highlightVal) < 0.0001
      if (p.abnormal) {
        seriesData.push({
          value: p.value,
          symbolSize: isCurAbnormal ? 10 : 7,
          itemStyle: {
            color: '#f56c6c',
            borderColor: isCurAbnormal ? 'rgba(245, 108, 108, 0.4)' : 'rgba(245, 108, 108, 0.2)',
            borderWidth: isCurAbnormal ? 8 : 4
          }
        })
      } else {
        seriesData.push({ value: p.value, symbolSize: 4, itemStyle: { color: '#1e6fff' } })
      }
    })
  }

  const markLines: any[] = []
  const colors = { usl: '#f5222d', ucl: '#fa8c16', cl: '#2f54eb', lcl: '#fa8c16', lsl: '#f5222d' }

  if (sub.cl != null) markLines.push({ yAxis: sub.cl, lineStyle: { color: colors.cl, type: 'solid', width: 1.5 }, label: { formatter: `CL: ${sub.cl.toFixed(3)}` } })
  if (sub.ucl != null) markLines.push({ yAxis: sub.ucl, lineStyle: { color: colors.ucl, type: 'dashed' }, label: { formatter: `UCL: ${sub.ucl.toFixed(3)}` } })
  if (sub.lcl != null) markLines.push({ yAxis: sub.lcl, lineStyle: { color: colors.lcl, type: 'dashed' }, label: { formatter: `LCL: ${sub.lcl.toFixed(3)}` } })
  if (sub.usl != null) markLines.push({ yAxis: sub.usl, lineStyle: { color: colors.usl, type: 'dotted' }, label: { formatter: `USL: ${sub.usl.toFixed(3)}` } })
  if (sub.lsl != null) markLines.push({ yAxis: sub.lsl, lineStyle: { color: colors.lsl, type: 'dotted' }, label: { formatter: `LSL: ${sub.lsl.toFixed(3)}` } })

  const option: echarts.EChartsOption = {
    grid: { left: '8%', right: '12%', top: '15%', bottom: '15%' },
    tooltip: { trigger: 'axis' },
    xAxis: { type: 'category', data: categories, boundaryGap: false, axisLine: { lineStyle: { color: '#e5e6eb' } }, axisLabel: { color: '#86909c' } },
    yAxis: { type: 'value', scale: true, axisLine: { show: false }, splitLine: { lineStyle: { color: '#f2f3f5' } } },
    series: [
      {
        name: '测量值',
        type: 'line',
        data: seriesData,
        lineStyle: { color: '#1e6fff', width: 2 },
        markLine: { symbol: ['none', 'none'], silent: true, data: markLines }
      }
    ]
  }
  chartInstance.setOption(option)
}

function handleResize() {
  chartInstance?.resize()
}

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
  chartInstance?.dispose()
})
</script>

<style lang="scss" scoped>
.high-fidelity-drawer {
  .drawer-header-custom {
    display: flex;
    justify-content: space-between;
    align-items: center;
    width: 100%;
    padding-bottom: 4px;

    .drawer-title-row {
      display: flex;
      align-items: center;
      gap: 12px;

      .title-text { font-size: 17px; font-weight: 600; color: #1d2129; }
      .status-tag {
        font-size: 13px;
        font-weight: 500;
        display: inline-flex;
        align-items: center;

        &.is-pending { color: #ae7e00; }
        &.is-processing { color: #1e6fff; }
        &.is-closed { color: #52c41a; }
      }
    }

    .close-icon {
      font-size: 18px;
      cursor: pointer;
      color: #86909c;
      transition: color 0.2s;
      &:hover { color: #1d2129; }
    }
  }
}

.drawer-body-container {
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: 0 16px;

  .steps-wrapper {
    background-color: #f7f8fa;
    padding: 20px 0;
    border-radius: 6px;
    margin-bottom: 20px;
    border: 1px solid #e5e6eb;
  }

  .drawer-tabs {
    flex: 1;
    display: flex;
    flex-direction: column;
    overflow: hidden;

    :deep(.el-tabs__content) { flex: 1; overflow: hidden; }
    :deep(.el-tab-pane) { height: 100%; }
  }
}

.pane-content-scroll {
  height: 100%;
  overflow-y: auto;
  padding-right: 6px;
}

.detail-section {
  margin-bottom: 24px;
  .section-sub-title { font-size: 14px; font-weight: 600; color: #1d2129; margin-bottom: 12px; padding-left: 2px; }
}

.custom-descriptions {
  :deep(.el-descriptions__table) { border-radius: 4px; overflow: hidden; }
  :deep(.el-descriptions__label) { background-color: #f7f8fa !important; color: #4e5969; font-weight: 500; width: 150px; }
  :deep(.el-descriptions__content) { color: #1d2129; }
}

.chart-container-wrapper { background-color: #fff; border: 1px solid #e5e6eb; border-radius: 4px; padding: 12px; }
.detail-echart { width: 100%; height: 310px; }

.nearby-table {
  border-radius: 4px;
  overflow: hidden;
  :deep(.el-table__row.text-danger) { background-color: #ffeef0 !important; }
}

.font-bold { font-weight: 600; }
.text-danger { color: #f53f3f !important; }
.text-warning { color: #fa8c16 !important; }

.form-submit-row {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  padding: 16px 0;
  border-top: 1px solid #f2f3f5;
  background-color: #fff;
}

.read-only-pane { padding: 12px 4px; }

.reinspect-timeline-section {
  margin-top: 24px;
  background-color: #f7f8fa;
  border-radius: 6px;
  padding: 16px 20px;
  border: 1px solid #e5e6eb;

  .timeline-title-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 16px;
    .timeline-title-text { font-size: 14px; font-weight: 600; color: #1d2129; }
  }
}

.custom-timeline {
  display: flex;
  flex-direction: column;
  padding-left: 10px;

  .timeline-node {
    display: flex;
    position: relative;
    padding-bottom: 20px;
    &:last-child { padding-bottom: 0; }

    .node-dot {
      width: 10px;
      height: 10px;
      border-radius: 50%;
      position: absolute;
      left: -5px;
      top: 6px;
      background-color: #67c23a;
    }
    .node-line {
      width: 2px;
      position: absolute;
      left: -1px;
      top: 16px;
      bottom: 0;
      background-color: #e5e6eb;
    }
    .node-content-box {
      margin-left: 16px;
      font-size: 13px;
      display: flex;
      flex-direction: column;
      gap: 6px;

      .node-header { margin-bottom: 4px; }
      .node-badge {
        display: inline-block;
        padding: 1px 8px;
        background-color: #e8f4ec;
        color: #2e7d32;
        border-radius: 4px;
        font-weight: 500;
      }
      .node-info-row { color: #4e5969; .node-label { color: #86909c; } }
      .node-attachments { margin-top: 4px; }
    }
  }
}
</style>
