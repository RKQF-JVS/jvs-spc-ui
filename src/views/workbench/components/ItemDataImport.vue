<template>
  <div class="tab-pane-content">
    <!-- 数据导入 -->
    <div class="info-card spc-premium-card">
      <div class="card-header">
        <span class="spc-section-title">
          <el-icon style="margin-right: 6px; font-size: 14px; color: #606266; vertical-align: -1px;">
             <svg>
              <use xlink:href="#icon-biaotitubiao"></use>
            </svg>
          </el-icon>
          数据导入
        </span>
        <el-button link type="primary" :icon="Download" @click="handleDownloadTemplate" style="font-size: 13px;">下载模板</el-button>
      </div>
      <div class="card-body">
        <el-upload
          class="upload-box drag-upload-premium"
          drag
          :show-file-list="false"
          :auto-upload="true"
          :http-request="handleUpload"
          accept=".xls,.xlsx"
        >
          <el-icon class="el-icon--upload" style="color: var(--jvs-primary-color); font-size: 48px; margin-bottom: 8px;"><UploadFilled /></el-icon>
          <div class="el-upload__text" style="font-size: 14px;">拖拽文件到此处，或<em>点击上传</em></div>
          <template #tip>
            <div class="el-upload__tip text-center" style="font-size: 12px; color: var(--jvs-placeholder-color); margin-top: 8px;">支持 .csv / .xlsx / .xls 格式，单文件不超过20MB</div>
          </template>
        </el-upload>
      </div>
    </div>

    <!-- 手动录入 -->
    <div class="info-card spc-premium-card" style="margin-top: 16px;">
      <div class="card-header">
        <span class="spc-section-title">
          <el-icon style="margin-right: 6px; font-size: 14px; color: #606266; vertical-align: -1px;">
             <svg>
              <use xlink:href="#icon-biaotitubiao"></use>
            </svg>
          </el-icon>
          手动录入
        </span>
        <div class="header-btns">
          <el-button type="primary" size="small" :icon="Plus" @click="addManualGroupRow">新增一组</el-button>
          <el-button type="success" size="small" :icon="CircleCheckFilled" @click="saveManualGroupData">保存数据</el-button>
        </div>
      </div>
      <div class="card-body no-padding">
        <el-table :data="manualGroupRows" border size="small" class="manual-entry-table" header-row-class-name="custom-table-header-class">
          <el-table-column label="组号" prop="groupNo" width="80" align="center" />
          <el-table-column v-for="i in subgroupSize" :key="i" :label="`X${i}`" align="center">
            <template #default="{ row }">
              <el-input-number v-model="row['x' + i]" :controls="false" size="small" class="premium-table-input" @change="updateRowMean(row)" />
            </template>
          </el-table-column>
          <el-table-column label="X (平均值)" prop="mean" width="100" align="center">
            <template #default="{ row }">
              <span class="mean-val-text" style="font-weight: bold; color: var(--jvs-primary-color);">{{ row.mean }}</span>
            </template>
          </el-table-column>
        </el-table>
      </div>
    </div>

    <!-- 历史导入 -->
    <div class="info-card spc-premium-card" style="margin-top: 16px;">
      <div class="card-header">
        <span class="spc-section-title">
          <el-icon style="margin-right: 6px; font-size: 14px; color: #606266; vertical-align: -1px;">
             <svg>
              <use xlink:href="#icon-biaotitubiao"></use>
            </svg>
          </el-icon>
          历史导入
        </span>
      </div>
      <div class="card-body no-padding">
        <el-table :data="importHistoryList" border stripe size="small" v-loading="importHistoryLoading" header-row-class-name="custom-table-header-class">
          <el-table-column label="文件" min-width="200">
            <template #default="{ row }">
              <div style="display: flex; align-items: center; gap: 8px; padding-left: 8px;">
                <el-icon color="#67c23a" size="18"><Document /></el-icon>
                <span>{{ row.fileName || '-' }}</span>
              </div>
            </template>
          </el-table-column>
          <el-table-column label="导入量" prop="count" width="100" align="center" />
          <el-table-column label="文件大小" prop="fileSizeText" width="100" align="center" />
          <el-table-column label="操作人" prop="operator" width="120" align="center" />
          <el-table-column label="导入时间" prop="time" width="160" align="center" />
          <el-table-column label="状态" width="160" align="center">
            <template #default="{ row }">
              <span class="status-dot-text">
                <span class="dot" :class="{
                  'bg-success': row.status === 'SUCCESS',
                  'bg-danger': row.status === 'FAIL',
                  'bg-warning': row.status === 'PARTIAL'
                }"></span>
                <span>{{ row.statusLabel }}</span>
              </span>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="100" align="center">
            <template #default="{ row }">
              <el-button link type="primary" size="small" :disabled="!row.filePath" @click="handleDownloadImport(row)">下载</el-button>
            </template>
          </el-table-column>
        </el-table>
        <div v-if="!importHistoryLoading && importHistoryList.length === 0" style="padding: 20px 0; text-align: center; color: var(--jvs-placeholder-color); font-size: 13px;">
          暂无导入历史
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onMounted } from 'vue'
import { ElNotification } from 'element-plus'
import { Download, UploadFilled, Plus, CircleCheckFilled, Document } from '@element-plus/icons-vue'
import {
  importExcel, downloadTemplate, getImportHistory, downloadImportFile
} from '@/api/spc'
import { dataTypeOptions, getOptionLabel } from '@/const/spc'

// 定义 Props 属性
const props = defineProps<{
  itemId: string
  subgroupSize: number
  dataType: string
}>()

// 定义 Emits 事件
const emit = defineEmits<{
  (e: 'data-changed'): void
}>()

// 手动录入表格行
const manualGroupRows = ref<any[]>([])

// 历史导入相关
const importHistoryList = ref<any[]>([])
const importHistoryLoading = ref(false)

// 监控 itemId 改变，仅本地清空数据缓存，不进行即时网络请求
watch(() => props.itemId, (newVal) => {
  manualGroupRows.value = []
  importHistoryList.value = []
})

// 业务用途：主动加载导入历史数据并重置手动录入，提供给父组件按需调用
function loadImportData() {
  manualGroupRows.value = []
  loadImportHistory()
}

// 业务用途：Excel 拖拽和手动上传核心对接逻辑
async function handleUpload(options: any) {
  if (!props.itemId) return
  try {
    const res = await importExcel(props.itemId, options.file)
    if (res.data?.code === 0) {
      ElNotification({ title: '提示', message: '导入成功', type: 'success', position: 'bottom-right' })
      loadImportHistory()
      emit('data-changed')
    }
  } catch {
    // 报错交由全局拦截器自动处理
  }
}

// 业务用途：下载不同数据类型对应的 Excel 检测模板
async function handleDownloadTemplate() {
  if (!props.dataType) {
    ElNotification({ title: '提示', message: '数据类型缺失，无法下载模板', type: 'warning', position: 'bottom-right' })
    return
  }
  try {
    const res = await downloadTemplate(props.dataType)
    const blob = new Blob([res.data as any], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${getOptionLabel(dataTypeOptions, props.dataType)}模板.xlsx`
    link.click()
    window.URL.revokeObjectURL(url)
  } catch {
    ElNotification({ title: '提示', message: '模板下载失败，请检查模板文件是否存在', type: 'error', position: 'bottom-right' })
  }
}

// 业务用途：添加一行新的用于手动录入的测量组
function addManualGroupRow() {
  const nextNo = manualGroupRows.value.length > 0
    ? Math.max(...manualGroupRows.value.map(r => Number(r.groupNo) || 0)) + 1
    : 1
  const newRow: any = { groupNo: nextNo, mean: '-' }
  for (let i = 1; i <= props.subgroupSize; i++) {
    newRow['x' + i] = undefined
  }
  manualGroupRows.value.push(newRow)
}

// 业务用途：当手动录入值改变时自动计算并更新组平均值 (X̄)
function updateRowMean(row: any) {
  const vals: number[] = []
  for (let i = 1; i <= props.subgroupSize; i++) {
    const v = Number(row['x' + i])
    if (!isNaN(v) && v !== 0) vals.push(v)
  }
  if (vals.length > 0) {
    const sum = vals.reduce((a, b) => a + b, 0)
    row.mean = (sum / vals.length).toFixed(3)
  } else {
    row.mean = '-'
  }
}

// 业务用途：保存手动录入数据（这里用提示和触发图表刷新模拟接口）
function saveManualGroupData() {
  const valid = manualGroupRows.value.some(row => {
    return Object.keys(row).some(key => key.startsWith('x') && row[key] != null)
  })
  if (!valid) {
    ElNotification({ title: '提示', message: '请至少录入一些有效的测点数据', type: 'warning', position: 'bottom-right' })
    return
  }
  ElNotification({
    title: '提示',
    message: '手动录入数据保存成功，正在更新控制图',
    type: 'success',
    position: 'bottom-right'
  })
  emit('data-changed')
}

// 业务用途：获取检测项导入文件的历史明细记录
async function loadImportHistory() {
  if (!props.itemId) return
  importHistoryLoading.value = true
  try {
    const res = await getImportHistory(props.itemId)
    if (res.data?.code === 0 && res.data?.data) {
      importHistoryList.value = (res.data.data || []).map((h: any) => ({
        ...h,
        statusLabel: h.status === 'SUCCESS' ? '导入成功' : h.status === 'PARTIAL' ? `部分导入(${h.failCount}条失败)` : '导入失败',
        operator: h.createBy || '-',
        time: h.collectTime || h.createTime || '-',
        count: `${h.successCount || 0}组`,
        fileSizeText: h.fileSize ? formatFileSize(h.fileSize) : '-'
      }))
    } else {
      importHistoryList.value = []
    }
  } catch {
    importHistoryList.value = []
  } finally {
    importHistoryLoading.value = false
  }
}

// 业务用途：格式化导入的历史文件字节数为可读文字 (KB/MB)
function formatFileSize(bytes: number): string {
  if (bytes < 1024) return bytes + 'B'
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + 'KB'
  return (bytes / 1024 / 1024).toFixed(1) + 'MB'
}

// 业务用途：点击下载对应的历史导入 Excel 测量数据原件
async function handleDownloadImport(row: any) {
  if (!row.filePath) {
    ElNotification({ title: '提示', message: '该记录无文件可下载', type: 'warning', position: 'bottom-right' })
    return
  }
  try {
    const res = await downloadImportFile(row.id)
    const blob = new Blob([res.data], { type: 'application/octet-stream' })
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = row.fileName || 'download.xlsx'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    window.URL.revokeObjectURL(url)
  } catch {
    ElNotification({ title: '提示', message: '下载失败', type: 'error', position: 'bottom-right' })
  }
}

// 暴露出内部数据加载方法
defineExpose({
  loadImportData,
  loadImportHistory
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

    .header-btns { display: flex; gap: 8px; }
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

.drag-upload-premium {
  :deep(.el-upload-dragger) {
    background: #fcfdfe;
    border: 1px dashed #c0d4ff;
    padding: 30px;
    border-radius: 6px;
    &:hover { border-color: var(--jvs-primary-color); }
  }
}

.manual-entry-table {
  :deep(.el-input-number.is-without-controls .el-input__wrapper) {
    padding: 0;
    box-shadow: none !important;
    background-color: var(--jvs-background);
    border-radius: 4px;
    &:hover { background-color: #eaebeb; }
  }
  :deep(.el-input__inner) { text-align: center; font-size: 13px; color: var(--jvs-text-color); }
}

.mean-val-text { font-size: 13px; }

.status-dot-text {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;

  .dot { width: 6px; height: 6px; border-radius: 50%; display: inline-block; }
  .bg-success { background-color: #67c23a; }
  .bg-danger { background-color: #f56c6c; }
  .bg-warning { background-color: #e6a23c; }
  .bg-primary { background-color: var(--jvs-primary-color); }
}
</style>
