<template>
  <div class="spc-page">
    <!-- ============ 菜单一：产品→工序 树 ============ -->
    <ProductTree
      ref="productTreeRef"
      v-model:currentNode="currentNode"
      v-model:treeDataRaw="treeDataRaw"
      @node-click="handleNodeClick"
      @create-item="openItemDialog(null, $event)"
      @delete-node="handleDeleteNode"
    />

    <!-- ============ 菜单二：检测项列表 ============ -->
    <div v-if="currentNode && currentNode.type === 'PROCESS'" class="menu2-container">
      <div class="menu2-header">
        <div class="menu2-title">{{ currentNode.name }}</div>
        <div class="menu2-handle">
          <el-tooltip effect="light" :show-after="300" content="新建检测项" placement="top">
            <el-icon style="background-color: #eaeaea;" @click="openItemDialog(null, currentNode.id)" :size="20"><Plus /></el-icon>
          </el-tooltip>
        </div>
      </div>
      <div class="menu2-list">
        <el-scrollbar>
          <div
            v-for="item in childList"
            :key="item.id"
            class="menu2-item"
            :class="{ 'menu2-item-active': selectedItemNode && selectedItemNode.id === item.id }"
            @click="selectItem(item)"
          >
            <div class="item-dot" :class="getItemDotClass(item)"></div>
            <div class="item-name" :title="item.name">{{ item.name }}</div>
          </div>
          <div v-if="childList.length === 0" class="menu2-empty">暂无检测项</div>
        </el-scrollbar>
      </div>
    </div>

    <!-- ============ 右侧内容区域 ============ -->
    <div class="page-right-container">
      <!-- 未选中节点时的缺省状态 -->
      <div v-if="!currentNode" class="empty-wrap">
        <el-empty description="请选择左侧的产品、工序或检测项" />
      </div>

      <!-- 选中产品时：显示产品概要信息和工序列表 -->
      <div v-else-if="currentNode.type === 'PRODUCT'" class="panel-content">
        <div class="product-banner">
          <div class="banner-icon">
            <el-icon size="32"><Box /></el-icon>
          </div>
          <div class="banner-info">
            <div class="banner-title">{{ currentNode.name }}</div>
            <div class="banner-desc">{{ currentNode.description || '暂无描述' }}</div>
          </div>
          <el-button type="primary" plain size="small" :icon="Edit" @click="productTreeRef?.openProductDialog(currentNode)">编辑</el-button>
        </div>

        <div class="info-card">
          <div class="card-header">
            <span class="card-title">工序列表</span>
            <el-button type="primary" size="small" :icon="Plus" @click="productTreeRef?.openProcessDialog(null, currentNode.id)">
              新建工序
            </el-button>
          </div>
          <el-table :data="childList" border v-loading="childLoading" size="small" header-row-class-name="custom-table-header-class">
            <el-table-column prop="name" label="工序名称" min-width="140" />
            <el-table-column prop="description" label="描述" min-width="160" show-overflow-tooltip />
            <el-table-column label="操作" width="180" align="center">
              <template #default="{ row }">
                <el-button link type="primary" size="small" @click="clickTreeNode(row, 'PROCESS')">查看</el-button>
                <el-button link type="primary" size="small" @click="productTreeRef?.openProcessDialog(row, currentNode.id)">编辑</el-button>
                <el-button link type="danger" size="small" @click="handleDeleteProcess(row)">删除</el-button>
              </template>
            </el-table-column>
          </el-table>
        </div>
      </div>

      <!-- 选中检测项时：展示基础信息和控制图等多页签详情 -->
      <div v-else-if="selectedItemNode" class="panel-content premium-detail-panel" v-loading="itemLoading">
        <div class="detail-header">
          <div class="header-top d-f-ac-jbt">
            <div class="d-f-ac">
              <div class="func-name-text">{{ selectedItemNode.name }}</div>
              <el-tag size="small" :type="getItemRuntimeTagType(selectedItemNode.id)" effect="dark">{{getItemChineseRuntimeStatus(selectedItemNode.id)}}</el-tag>
              <span v-for="(sub, idx) in (dataTypeToSubCharts[itemDetail.dataType] || [])" :key="idx">
                <el-tag type="primary" effect="light" style="margin-left: 4px;">{{ sub }}</el-tag>
              </span>
            </div>
          </div>
        </div>

        <el-tabs v-model="itemTab" class="premium-tabs">
          <!-- 1. 基础信息 Tab -->
          <el-tab-pane label="基础信息" name="info">
            <ItemBaseInfo
              :itemDetail="itemDetail"
              :chartResult="chartResult"
              :selectedRulesList="selectedRulesList"
              :subgroupSize="subgroupSize"
              :formattedSpec="formattedSpec"
              @edit-item="openItemDialog(itemDetail, itemDetail.processId || currentNode?.id)"
              @recalculate="onRecalculate"
              @manual-limit="onManualLimit"
            />
          </el-tab-pane>

          <!-- 2. 控制图 Tab -->
          <el-tab-pane label="控制图" name="chart">
            <ItemControlChart
              ref="chartTabRef"
              :itemId="selectedItemNode.id"
              :fixedLimitIs="itemDetail.fixedLimitIs"
              :subgroupSize="subgroupSize"
              :dataType="itemDetail.dataType"
              @limit-changed="onLimitChanged"
            />
          </el-tab-pane>

          <!-- 3. 导入数据 Tab -->
          <el-tab-pane label="导入数据" name="import">
            <ItemDataImport
              ref="importTabRef"
              :itemId="selectedItemNode.id"
              :subgroupSize="subgroupSize"
              :dataType="itemDetail.dataType"
              @data-changed="onDataChanged"
            />
          </el-tab-pane>

          <!-- 4. 异常列表 Tab -->
          <el-tab-pane label="异常列表" name="abnormal">
            <ItemAbnormalList
              ref="abnormalTabRef"
              :itemId="selectedItemNode.id"
              @open-drawer="onOpenAbnormalDrawer"
            />
          </el-tab-pane>

          <!-- 5. 权限控制 Tab -->
          <el-tab-pane label="权限控制" name="permission">
            <div class="permission-tab" v-if="itemDetail.id">
              <PermissionConfig
                ref="permissionConfigRef"
                :roleType="itemDetail.roleType || false"
                :roleList="itemDetail.role || []"
                :operationList="['查看', '编辑', '删除']"
                @submit="onPermissionSubmit"
              />
              <div style="text-align: center; margin-top: 16px;">
                <el-button type="primary" :loading="permissionSaving" @click="savePermission">保存权限配置</el-button>
              </div>
            </div>
            <el-empty v-else description="请先选择检测项" :image-size="60" />
          </el-tab-pane>

          <!-- 6. 消息配置 Tab -->
          <el-tab-pane label="消息配置" name="message">
            <ItemMessageConfig
              :itemDetail="itemDetail"
              @config-saved="onMessageConfigSaved"
            />
          </el-tab-pane>

          <!-- 7. 总览看板 Tab -->
          <el-tab-pane label="总览看板" name="overview">
            <div class="tab-placeholder" style="padding: 40px; text-align: center;">
              <el-empty description="总览看板功能开发中" :image-size="60" />
            </div>
          </el-tab-pane>
        </el-tabs>
      </div>
    </div>

    <!-- 检测项弹窗（复用 InspectionForm 组件） -->
    <InspectionForm
      v-model="itemDialog"
      :form-data="itemFormData"
      :process-id="itemFormProcessId"
      :title="itemFormData.id ? '编辑检测项' : '新建检测项'"
      @success="onItemSuccess"
    />

    <!-- 异常详情处理抽屉（组件化共享引用） -->
    <AbnormalDetailDrawer
      v-model:visible="abnormalDrawerVisible"
      :recordId="curAbnormalRecordId"
      @action-success="onAbnormalActionSuccess"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch, onMounted, nextTick } from 'vue'
import { ElNotification, ElMessageBox } from 'element-plus'
import { Box, Plus, Edit } from '@element-plus/icons-vue'
import {
  processList, processDelete,
  inspectionItemList, inspectionItemDetail,
  inspectionItemSavePermission
} from '@/api/spc'
import {
  dataTypeOptions, dataTypeToSubCharts, samplingMethodOptions,
  getOptionLabel, abnormalRuleOptions
} from '@/const/spc'

// 引入拆分后的子组件
import ProductTree from './components/ProductTree.vue'
import ItemBaseInfo from './components/ItemBaseInfo.vue'
import ItemControlChart from './components/ItemControlChart.vue'
import ItemDataImport from './components/ItemDataImport.vue'
import ItemAbnormalList from './components/ItemAbnormalList.vue'
import ItemMessageConfig from './components/ItemMessageConfig.vue'
import PermissionConfig from '@/components/PermissionConfig.vue'
import InspectionForm from '@/views/inspection/InspectionForm.vue'
import AbnormalDetailDrawer from '@/views/abnormal/components/AbnormalDetailDrawer.vue'

// 引用的 DOM / 组件 ref 实例
const productTreeRef = ref()
const chartTabRef = ref()
const importTabRef = ref()
const abnormalTabRef = ref()

// 当前树操作节点与数据缓存
const currentNode = ref<any>(null)
const treeDataRaw = ref<any[]>([])
const childList = ref<any[]>([])
const childLoading = ref(false)

/* ============ 检测项信息加载 ============ */
const selectedItemNode = ref<any>(null)
const itemTab = ref('info')
const itemDetail = ref<any>({})
const itemLoading = ref(false)

// NELSON 判异规则中文显示计算属性
const selectedRulesList = computed(() => {
  const rulesStr = itemDetail.value.abnormalRules || ''
  if (!rulesStr) return []
  const rulesArr = rulesStr.split(',').filter(Boolean)
  const ruleLabels: Record<string, string> = {
    RULE_1: '规则1：1个点超出控制限',
    RULE_2: '规则2：连续9点落在中心线同一侧',
    RULE_3: '规则3：连续6点递增或递减',
    RULE_4: '规则4：连续14点交替上下',
    RULE_5: '规则5：连续3点中有2点落在同侧A区',
    RULE_6: '规则6：连续5点中有4点落在同侧B区',
    RULE_7: '规则7：连续15点落在中心线两侧C区内',
    RULE_8: '规则8::连续8点落在中心线两侧C区外',
  }
  return rulesArr.map((key: string) => {
    return ruleLabels[key] || getOptionLabel(abnormalRuleOptions, key)
  })
})

// 控制图数据计算映射
const chartResult = computed(() => chartTabRef.value?.chartResult || null)

// 抽样大小及规格标准格式化显示
const subgroupSize = computed(() => {
  if (itemDetail.value?.dataType === 'VARIABLE_SINGLE') return 1
  const n = parseInt(itemDetail.value?.samplingConfig, 10)
  return n > 0 ? n : 5
})

const formattedSpec = computed(() => {
  const usl = itemDetail.value.usl
  const lsl = itemDetail.value.lsl
  const target = itemDetail.value.targetValue
  if (usl != null && lsl != null && target != null) {
    const offset = (Number(usl) - Number(target)).toFixed(2)
    return `Φ${target}±${offset}mm`
  }
  if (usl != null && lsl != null) {
    return `${lsl} ~ ${usl}`
  }
  return '-'
})

/* ============ 异常抽屉对接 ============ */
const abnormalDrawerVisible = ref(false)
const curAbnormalRecordId = ref('')

function onOpenAbnormalDrawer(row: any, mode: 'detail' | 'action') {
  curAbnormalRecordId.value = row.id
  abnormalDrawerVisible.value = true
}

function onAbnormalActionSuccess() {
  abnormalDrawerVisible.value = false
  // 刷新异常 Tab 列表和统计
  abnormalTabRef.value?.loadAbnormalList()
  abnormalTabRef.value?.loadAbnormalStats()
  // 同时通知左侧树重新加载，因为异常处理后状态圆点可能需要变动
  productTreeRef.value?.loadTree()
}

/* ============ 基础信息联动事件 ============ */
function onRecalculate() {
  chartTabRef.value?.handleRecalculate()
}

function onManualLimit() {
  chartTabRef.value?.openManualLimitDialog(itemDetail)
}

function onLimitChanged() {
  loadItemDetail(itemDetail.value.id)
}

/* ============ 数据导入触发联动 ============ */
function onDataChanged() {
  // 刷新控制图
  chartTabRef.value?.handleGenerateChart()
}

/* ============ 树交互辅助函数 ============ */
function getItemRuntimeStatus(itemId: string): string {
  for (const product of treeDataRaw.value) {
    for (const process of product?.children || []) {
      for (const item of process?.children || []) {
        if (item.id === itemId) return item.runtimeStatus || 'NORMAL'
      }
    }
  }
  return 'NORMAL'
}

function getItemRuntimeTagType(itemId: string): string {
  const status = getItemRuntimeStatus(itemId)
  if (status === 'ABNORMAL') return 'danger'
  if (status === 'WARNING') return 'warning'
  return 'success'
}

function getItemChineseRuntimeStatus(itemId: string): string {
  const status = getItemRuntimeStatus(itemId)
  if (status === 'ABNORMAL') return '异常'
  if (status === 'WARNING') return '警告'
  return '正常'
}

function getItemDotClass(item: any): string {
  const status = getItemRuntimeStatus(item.id)
  if (status === 'ABNORMAL') return 'dot-abnormal'
  if (status === 'WARNING') return 'dot-warning'
  return 'dot-enabled'
}

// 树节点被点击时的处理逻辑
function handleNodeClick(data: any) {
  currentNode.value = data
  loadChildList(data)
}

// 树节点在外部被删除后的回调
function handleDeleteNode(data: any) {
  currentNode.value = null
  selectedItemNode.value = null
  itemDetail.value = {}
}

// 工序下的子列表及检测项列表的异步获取
async function loadChildList(data: any) {
  childList.value = []
  if (!data?.id) return
  childLoading.value = true
  try {
    if (data.type === 'PRODUCT') {
      const res = await processList(data.id)
      if (res.data?.code === 0) childList.value = res.data.data || []
      selectedItemNode.value = null
    } else if (data.type === 'PROCESS') {
      const res = await inspectionItemList(data.id)
      if (res.data?.code === 0) {
        childList.value = res.data.data || []
        if (childList.value.length > 0) {
          selectItem(childList.value[0])
        } else {
          selectedItemNode.value = null
        }
      }
    }
  } finally {
    childLoading.value = false
  }
}

// 从工序列表中的操作“查看”联动选中左侧树
function clickTreeNode(row: any, type: string) {
  if (type === 'ITEM') {
    selectItem(row)
    return
  }
  productTreeRef.value?.setCurrentKey(row.id)
  handleNodeClick({ ...row, type })
}

// 选中某个具体检测项
function selectItem(item: any) {
  selectedItemNode.value = item
  if (item) {
    loadItemDetail(item.id)
  }
}

// 获取检测项详情数据
async function loadItemDetail(id: string) {
  itemLoading.value = true
  try {
    const res = await inspectionItemDetail(id)
    if (res.data?.code === 0) {
      const data = res.data.data || {}
      itemDetail.value = data.item || data
    }
  } finally {
    itemLoading.value = false
  }
}

// 联动工序删除
function handleDeleteProcess(row: any) {
  ElMessageBox.confirm(`确定删除工序"${row.name}"吗？`, '提示', { type: 'warning' })
    .then(async () => {
      const res = await processDelete(row.id)
      if (res.data?.code === 0) {
        ElNotification({ title: '提示', message: '删除成功', type: 'success', position: 'bottom-right' })
        productTreeRef.value?.loadTree()
        if (currentNode.value?.type === 'PRODUCT') await loadChildList(currentNode.value)
      }
    }).catch(() => {})
}

/* ============ 检测项新建/编辑弹窗 ============ */
const itemDialog = ref(false)
const itemFormData = ref<any>({})
const itemFormProcessId = ref('')

async function openItemDialog(row: any, processId: string) {
  itemFormProcessId.value = processId
  if (row) {
    try {
      const res = await inspectionItemDetail(row.id)
      if (res.data?.code === 0) {
        itemFormData.value = { ...(res.data.data.item || res.data.data) }
      } else {
        itemFormData.value = { ...row }
      }
    } catch {
      itemFormData.value = { ...row }
    }
  } else {
    itemFormData.value = { processId }
  }
  itemDialog.value = true
}

async function onItemSuccess() {
  itemDialog.value = false
  productTreeRef.value?.loadTree()
  if (currentNode.value && currentNode.value.type === 'PROCESS') {
    await loadChildList(currentNode.value)
  }
  if (selectedItemNode.value) {
    await loadItemDetail(selectedItemNode.value.id)
  }
}

/* ============ 权限控制相关 ============ */
const permissionConfigRef = ref()
const permissionSaving = ref(false)
const permissionData = ref<{ roleType: boolean; roleList: any[] }>({ roleType: false, roleList: [] })

function onPermissionSubmit(data: { roleType: boolean; roleList: any[] }) {
  permissionData.value = data
}

async function savePermission() {
  if (!itemDetail.value?.id) return
  permissionConfigRef.value?.handleSubmit()
  permissionSaving.value = true
  try {
    const res = await inspectionItemSavePermission({
      itemId: itemDetail.value.id,
      roleType: permissionData.value.roleType,
      role: permissionData.value.roleList,
    })
    if (res.data?.code === 0) {
      itemDetail.value.roleType = permissionData.value.roleType
      itemDetail.value.role = permissionData.value.roleList
      ElNotification({ title: '成功', message: '权限配置已保存', type: 'success', position: 'bottom-right' })
    } else {
      ElNotification({ title: '失败', message: res.data?.msg || '保存失败', type: 'error', position: 'bottom-right' })
    }
  } catch (e: any) {
    ElNotification({ title: '错误', message: e.message || '网络异常', type: 'error', position: 'bottom-right' })
  } finally {
    permissionSaving.value = false
  }
}

/* ============ 消息通知回调 ============ */
function onMessageConfigSaved(configs: any[]) {
  itemDetail.value.messageNotifyConfigs = configs
}

// 监听选中检测项改变重置 Tab 页签
watch(() => selectedItemNode.value?.id, (val) => {
  if (selectedItemNode.value) {
    itemTab.value = 'info'
  }
})

// 监听检测项及当前激活的 Tab 变动，按需主动拉取子组件数据
watch([() => selectedItemNode.value?.id, itemTab], ([itemId, tab]) => {
  if (!itemId) return
  nextTick(() => {
    if (tab === 'chart') {
      chartTabRef.value?.loadChartData()
    } else if (tab === 'import') {
      importTabRef.value?.loadImportData()
    } else if (tab === 'abnormal') {
      abnormalTabRef.value?.loadAbnormalData()
    }
  })
})
</script>

<style lang="scss" scoped>
@import "@/styles/mixin.scss";

/* 页面主容器（三栏 flex 布局） */
.spc-page {
  display: flex;
  width: 100%;
  height: 100%;
  position: relative;
}

/* ==========================================================================
   菜单二：检测项列表
   ========================================================================== */
.menu2-container {
  width: 240px;
  min-width: 240px;
  background: #fff;
  height: 100%;
  border-right: 1px solid var(--jvs-border-color);
  display: flex;
  flex-direction: column;

  .menu2-header {
    padding: 12px 16px;
    border-bottom: 1px solid var(--jvs-border-color);
    background: linear-gradient(179deg, rgba(30, 111, 255, 0.05) 0%, rgba(30, 111, 255, 0) 100%);
    display: flex;
    align-items: center;
    justify-content: space-between;

    .menu2-title {
      font-size: 14px;
      color: var(--jvs-empty-text-color);
      @include SourceHanSansCN-Bold;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .menu2-handle .el-icon {
      cursor: pointer;
      background-color: #fff;
      padding: 4px;
      border-radius: 4px;
      &:hover { color: var(--jvs-primary-color); }
    }
  }

  .menu2-list {
    flex: 1;
    overflow: hidden;
  }

  .menu2-item {
    display: flex;
    align-items: center;
    height: 36px;
    padding: 0 16px;
    cursor: pointer;
    border-radius: 4px;
    margin: 0 8px;

    &:hover {
      background: var(--jvs-border-color);
      .item-dot { background-color: #c2c5cf; }
    }

    .item-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      margin-right: 8px;
      flex-shrink: 0;
      &.dot-enabled { background-color: #67c23a; }
      &.dot-disabled { background-color: #c2c5cf; }
      &.dot-abnormal { background-color: #f56c6c; }
      &.dot-warning { background-color: #e6a23c; }
    }

    .item-name {
      flex: 1;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      font-size: 14px;
      color: var(--jvs-text-color);
      @include SourceHanSansCN-Regular;
    }

    &.menu2-item-active {
      background-color: #ddeaff;
      .item-dot { background-color: var(--jvs-primary-color); }
      .item-name { color: var(--jvs-primary-color); }
    }
  }

  .menu2-empty {
    padding: 24px 16px;
    text-align: center;
    color: var(--jvs-placeholder-color);
    font-size: 13px;
  }
}

/* ==========================================================================
   右侧内容
   ========================================================================== */
.page-right-container {
  flex: 1;
  height: 100%;
  min-width: 0;
  overflow: auto;
}

.panel-content {
  display: flex;
  padding: 24px;
  flex-direction: column;
  gap: 16px;
}

/* 产品概览横幅 */
.product-banner {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 20px 24px;
  background: linear-gradient(135deg, #e8f0ff 0%, #f0f7ff 100%);
  border-radius: 10px;
  border: 1px solid #d4e3ff;
}
.product-banner .banner-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 56px;
  height: 56px;
  border-radius: 12px;
  background: #ffffff;
  color: var(--jvs-primary-color);
  flex-shrink: 0;
  box-shadow: 0 2px 8px rgba(30, 111, 255, 0.12);
}
.product-banner .banner-info {
  flex: 1;
  min-width: 0;
}
.product-banner .banner-title {
  font-size: 18px;
  font-weight: 600;
  color: #1d2129;
  margin-bottom: 4px;
}
.product-banner .banner-desc {
  font-size: 13px;
  color: #86909c;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.premium-detail-panel {
  padding: 24px;
  background: #ffffff;
  min-height: 100%;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
}

.empty-wrap {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
}

.detail-header {
  padding: 16px 24px;
  box-sizing: border-box;
  border: 1px solid var(--jvs-border-color);
  border-radius: 6px;
  margin-bottom: 16px;
  background: linear-gradient(90deg, var(--jvs-background) 0%, #fdfeff 100%);

  .header-top {
    margin-bottom: 8px;

    .func-name-text {
      font-size: 20px;
      color: var(--jvs-text-color);
      @include SourceHanSansCN-Bold;
      margin-right: 8px;
    }
  }
}

.premium-tabs {
  :deep(.el-tabs__header) {
    margin-bottom: 20px;
  }
  :deep(.el-tabs__nav-wrap::after) {
    height: 1px;
    background-color: var(--jvs-border-color);
  }
  :deep(.el-tabs__item) {
    font-size: 14px;
    color: #8c92a4;
    height: 40px;
    line-height: 40px;
    &:hover { color: var(--jvs-primary-color); }
    &.is-active { color: var(--jvs-primary-color); @include SourceHanSansCN-Bold; }
  }
  :deep(.el-tabs__active-bar) {
    background-color: var(--jvs-primary-color);
    height: 2px;
  }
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
      @include SourceHanSansCN-Bold;
      color: var(--jvs-text-color);
    }
  }
}
</style>
