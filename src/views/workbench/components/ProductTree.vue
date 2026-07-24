<template>
  <div class="menu1-container">
    <div class="menu1-top">
      <div class="menu1-title">
        <div class="name">检测产品</div>
        <div class="menu1-handle">
          <el-dropdown @command="onCreateCommand" trigger="click">
            <el-icon :size="20" style="cursor: pointer;"><Plus /></el-icon>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="product">新建产品</el-dropdown-item>
                <el-dropdown-item command="process">新建工序</el-dropdown-item>
                <el-dropdown-item command="item">新建检测项</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </div>
      <div class="menu1-search">
        <i class="jvs-public-iconfont jvs-public-sousuo"></i>
        <div class="search-line"></div>
        <el-input v-model="searchQuery" placeholder="搜索" clearable />
      </div>
    </div>

    <div class="menu1-tree" v-loading="treeLoading">
      <el-scrollbar>
        <el-tree
          ref="treeRef"
          :data="treeData"
          :props="treeProps"
          :filter-node-method="treeFilter"
          :indent="8"
          node-key="id"
          highlight-current
          default-expand-all
          @node-click="handleNodeClick"
        >
          <template #default="{ node, data }">
            <span class="custom-menu-tree-node">
              <!-- 根据节点类型渲染对应的专属业务图标 -->
              <div v-if="data.type === 'PROCESS'" class="item-dot" :class="'dot-disabled'"></div>
              <span class="label-box" :title="node.label">{{ node.label }}</span>
              <!-- 检测项运行状态标识 -->
              <span v-if="data.type === 'ITEM' && data.runtimeStatus === 'ABNORMAL'" class="tree-status-dot dot-abnormal" title="存在未处理异常"></span>
              <span v-else-if="data.type === 'ITEM' && data.runtimeStatus === 'WARNING'" class="tree-status-dot dot-warning" title="预警：数据接近控制限"></span>
              <span class="node-actions" @click.stop>
                <!-- 产品：新增工序 -->
                <el-icon v-if="data.type === 'PRODUCT'" :color="'#7a7a7a'" title="新增工序" @click="openProcessDialog(null, data.id)">
                  <Plus />
                </el-icon>
                <!-- 工序：新增检测项 -->
                <el-icon v-if="data.type === 'PROCESS'" :color="'#7a7a7a'" title="新增检测项" @click="emitCreateItem(data.id)">
                  <Plus />
                </el-icon>
                <!-- 编辑 -->
                <el-icon v-if="data.type !== 'ITEM'" :color="'#7a7a7a'" title="编辑" @click="openEditDialog(data)">
                  <Edit />
                </el-icon>
                <!-- 删除 -->
                <el-icon title="删除" @click="handleDelete(data)">
                  <Delete />
                </el-icon>
              </span>
            </span>
          </template>
        </el-tree>
      </el-scrollbar>
      <el-empty v-if="!treeLoading && treeData.length === 0" description="暂无数据" :image-size="60" />
    </div>

    <!-- ============ 产品弹窗 ============ -->
    <el-dialog v-model="productDialog" width="500px" class="custom-dialog" modal-class="dialog-center" :close-on-click-modal="false" :show-close="false" append-to-body>
      <div class="custom-dialog-header">
        <div class="title-box"><div class="title">{{ productForm.id ? '编辑产品' : '新建产品' }}</div></div>
        <svg class="close-icon" @click="productDialog = false"><use xlink:href="#jvs-public-danchuangguanbi1"></use></svg>
      </div>
      <div class="custom-dialog-body">
        <el-form ref="productFormRef" :model="productForm" :rules="productRules">
          <el-form-item prop="name">
            <div class="custom-form-title"><span class="require">*</span>产品名称</div>
            <el-input v-model="productForm.name" />
          </el-form-item>
          <el-form-item>
            <div class="custom-form-title">描述</div>
            <el-input v-model="productForm.description" type="textarea" :rows="2" />
          </el-form-item>
        </el-form>
      </div>
      <template #footer>
        <div class="custom-dialog-footer">
          <el-button @click="productDialog = false">取消</el-button>
          <el-button type="primary" :loading="submitLoading" @click="submitProduct">确定</el-button>
        </div>
      </template>
    </el-dialog>

    <!-- ============ 工序弹窗 ============ -->
    <el-dialog v-model="processDialog" :title="processForm.id ? '编辑工序' : '新建工序'" width="500px" class="custom-dialog" :close-on-click-modal="false" append-to-body>
      <div class="custom-dialog-body">
        <el-form ref="processFormRef" :model="processForm" :rules="processRules">
          <el-form-item v-if="!processForm.productId" prop="productId">
            <div class="custom-form-title"><span class="require">*</span>所属产品</div>
            <el-select v-model="processForm.productId" placeholder="请选择产品" style="width: 100%">
              <el-option v-for="p in productListForSelect" :key="p.id" :label="p.name" :value="p.id" />
            </el-select>
          </el-form-item>
          <el-form-item prop="name">
            <div class="custom-form-title"><span class="require">*</span>工序名称</div>
            <el-input v-model="processForm.name" />
          </el-form-item>
          <el-form-item>
            <div class="custom-form-title">描述</div>
            <el-input v-model="processForm.description" type="textarea" :rows="2" />
          </el-form-item>
        </el-form>
      </div>
      <template #footer>
        <div class="custom-dialog-footer">
          <el-button @click="processDialog = false">取消</el-button>
          <el-button type="primary" :loading="submitLoading" @click="submitProcess">确定</el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch, onMounted } from 'vue'
import { ElNotification, ElMessageBox, type FormInstance } from 'element-plus'
import { Plus, Edit, Delete } from '@element-plus/icons-vue'
import {
  getProductTree,
  processAdd, processUpdate, processDelete,
  productAdd, productUpdate, productDelete,
  inspectionItemDelete
} from '@/api/spc'

// 双向绑定属性
const currentNode = defineModel<any>('currentNode', { required: true })
const treeDataRaw = defineModel<any[]>('treeDataRaw', { required: true })

const emit = defineEmits<{
  (e: 'node-click', data: any): void
  (e: 'create-item', processId: string): void
  (e: 'delete-node', data: any): void
}>()

// 树引用和加载状态
const treeRef = ref()
const treeData = ref<any[]>([])
const treeLoading = ref(false)
const treeProps = { label: 'name', children: 'children' }

// 业务用途：绑定树搜索输入框的检索过滤词
const searchQuery = ref('')

// 业务用途：树形节点检索模糊匹配逻辑
const treeFilter = (value: string, data: any) => {
  if (!value) return true
  return data.name && data.name.includes(value)
}

// 业务用途：监听搜索输入实时执行过滤
watch(searchQuery, (val) => {
  treeRef.value?.filter(val)
})

// 过滤主树，移除 ITEM 节点，主树只显示 PRODUCT 和 PROCESS 节点
function filterTreeData(data: any[]): any[] {
  if (!data) return []
  return data.map(node => {
    const children = node.children ? filterTreeData(node.children) : []
    return {
      ...node,
      children: children.filter(c => c.type !== 'ITEM')
    }
  }).filter(node => node.type !== 'ITEM')
}

// 业务用途：加载产品与工序主树结构数据
async function loadTree() {
  treeLoading.value = true
  try {
    const res = await getProductTree()
    if (res.data?.code === 0) {
      treeData.value = filterTreeData(res.data.data || [])
      treeDataRaw.value = res.data.data || []
    }
  } finally {
    treeLoading.value = false
  }
}

// 业务用途：处理树形节点的点击，向上通知选中更改并执行子级加载
function handleNodeClick(data: any) {
  currentNode.value = data
  emit('node-click', data)
}

// 业务用途：获取用于下拉框选择的产品精炼列表
const productListForSelect = computed(() => treeDataRaw.value.map((p: any) => ({ id: p.id, name: p.name })))

// 业务用途：顶部新增下拉菜单项的选择处理
function onCreateCommand(command: string) {
  if (command === 'product') {
    openProductDialog(null)
  } else if (command === 'process') {
    openProcessDialog(null, currentNode.value?.type === 'PRODUCT' ? currentNode.value.id : '')
  } else if (command === 'item') {
    emitCreateItem(currentNode.value?.type === 'PROCESS' ? currentNode.value.id : '')
  }
}

// 业务用途：通知父级打开新建检测项弹窗
function emitCreateItem(processId: string) {
  emit('create-item', processId)
}

/* ============ 产品增删改 ============ */
const productDialog = ref(false)
const productFormRef = ref<FormInstance>()
const submitLoading = ref(false)
const defaultProduct = () => ({ id: '', name: '', description: '' })
const productForm = reactive(defaultProduct())
const productRules = { name: [{ required: true, message: '请输入产品名称', trigger: 'blur' }] }

function openProductDialog(row: any) {
  Object.assign(productForm, defaultProduct())
  if (row) Object.assign(productForm, row)
  productDialog.value = true
}

async function submitProduct() {
  if (!productFormRef.value) return
  await productFormRef.value.validate(async (valid) => {
    if (!valid) return
    submitLoading.value = true
    try {
      const fn = productForm.id ? productUpdate : productAdd
      const res = await fn({ ...productForm })
      if (res.data?.code === 0) {
        ElNotification({ title: '提示', message: productForm.id ? '修改成功' : '新增成功', type: 'success', position: 'bottom-right' })
        productDialog.value = false
        await loadTree()
      }
    } finally {
      submitLoading.value = false
    }
  })
}

/* ============ 工序增删改 ============ */
const processDialog = ref(false)
const processFormRef = ref<FormInstance>()
const defaultProcess = () => ({ id: '', productId: '', name: '', description: '' })
const processForm = reactive(defaultProcess())
const processRules = {
  productId: [{ required: true, message: '请选择所属产品', trigger: 'change' }],
  name: [{ required: true, message: '请输入工序名称', trigger: 'blur' }]
}

function openProcessDialog(row: any, productId: string) {
  Object.assign(processForm, defaultProcess())
  processForm.productId = productId
  if (row) Object.assign(processForm, row)
  processDialog.value = true
}

async function submitProcess() {
  if (!processFormRef.value) return
  await processFormRef.value.validate(async (valid) => {
    if (!valid) return
    submitLoading.value = true
    try {
      const fn = processForm.id ? processUpdate : processAdd
      const res = await fn({ ...processForm })
      if (res.data?.code === 0) {
        ElNotification({ title: '提示', message: processForm.id ? '修改成功' : '新增成功', type: 'success', position: 'bottom-right' })
        processDialog.value = false
        await loadTree()
        // 若当前选中的是对应产品，则通过事件通知父级刷新工序子列表
        if (currentNode.value?.type === 'PRODUCT' && currentNode.value.id === processForm.productId) {
          emit('node-click', currentNode.value)
        }
      }
    } finally {
      submitLoading.value = false
    }
  })
}

// 业务用途：树形节点上点击编辑时的路由及弹窗分发
function openEditDialog(data: any) {
  if (data.type === 'PRODUCT') openProductDialog(data)
  else if (data.type === 'PROCESS') openProcessDialog(data, data.parentId)
}

// 业务用途：执行树形节点的通用删除动作，包括产品和工序
function handleDelete(data: any) {
  const typeLabel = data.type === 'PRODUCT' ? '产品' : data.type === 'PROCESS' ? '工序' : '检测项'
  ElMessageBox.confirm(`确定删除${typeLabel}"${data.name}"吗？`, '提示', { type: 'warning' })
    .then(async () => {
      let res
      if (data.type === 'PRODUCT') res = await productDelete(data.id)
      else if (data.type === 'PROCESS') res = await processDelete(data.id)
      else res = await inspectionItemDelete(data.id)
      if (res.data?.code === 0) {
        ElNotification({ title: '提示', message: '删除成功', type: 'success', position: 'bottom-right' })
        if (currentNode.value && currentNode.value.id === data.id) {
          currentNode.value = null
        }
        emit('delete-node', data)
        await loadTree()
      }
    }).catch(() => {})
}

function setCurrentKey(key: string) {
  treeRef.value?.setCurrentKey(key)
}

// 业务用途：对外暴露出内部的主动加载树及弹窗方法
defineExpose({
  loadTree,
  openProductDialog,
  openProcessDialog,
  setCurrentKey
})

onMounted(() => {
  loadTree()
})
</script>

<style lang="scss" scoped>
@import "@/styles/mixin.scss";

/* 树节点定制内容 */
.custom-menu-tree-node {
  width: 100%;
  display: flex;
  align-items: center;
  position: relative;
  padding-right: 8px;
  box-sizing: border-box;

  .node-icon {
    color: var(--jvs-primary-color);
    font-size: 16px;
    margin-right: 6px;
    flex-shrink: 0;
  }

  .label-box {
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    @include SourceHanSansCN-Regular;
    color: var(--jvs-text-color);
    font-size: 14px;
  }

  .node-actions {
    display: none;
    gap: 6px;
    color: var(--jvs-placeholder-color);
    flex-shrink: 0;

    .el-icon {
      cursor: pointer;
      font-size: 14px;
      &:hover { color: var(--jvs-primary-color); }
    }
  }

  .item-dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    margin-right: 8px;
    flex-shrink: 0;
    &.dot-disabled { background-color: #c2c5cf; }
  }
}

/* 树节点运行状态小圆点 */
.tree-status-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  margin-left: 6px;
  flex-shrink: 0;
  &.dot-abnormal { background-color: #f56c6c; }
  &.dot-warning { background-color: #e6a23c; }
}

/* 菜单一：产品→工序→检测项 树 */
.menu1-container {
  width: 240px;
  min-width: 240px;
  background: var(--jvs-background);
  height: 100%;
  border-right: 1px solid var(--jvs-border-color);

  .menu1-top {
    .menu1-title {
      padding: 12px 16px 0;
      box-sizing: border-box;
      display: flex;
      align-items: center;
      justify-content: space-between;
      background: linear-gradient(179deg, rgba(30, 111, 255, 0.05) 0%, rgba(30, 111, 255, 0) 100%);

      .name {
        font-size: 16px;
        color: var(--jvs-empty-text-color);
        @include SourceHanSansCN-Bold;
      }

      .menu1-handle .el-icon {
        cursor: pointer;
        background-color: #fff;
        padding: 4px;
        border-radius: 4px;
        &:hover { color: var(--jvs-primary-color); }
      }
    }

    .menu1-search {
      display: flex;
      margin: 16px 8px;
      width: calc(100% - 16px);
      background: #fff;
      border-radius: 4px;
      align-items: center;

      .jvs-public-iconfont { margin-left: 12px; color: var(--jvs-text-color); }
      .search-line { width: 1px; height: 14px; background: #c2c5cf; margin-left: 12px; }

      :deep(.el-input .el-input__wrapper) { box-shadow: none; }
    }
  }

  .menu1-tree {
    height: calc(100% - 104px);

    :deep(.el-tree) {
      background-color: transparent;
      margin: 0 8px;

      .el-tree-node__expand-icon { height: 24px; width: 24px; }
      .el-tree-node__expand-icon.is-leaf { color: transparent; }

      .el-tree-node__content {
        height: 36px !important;
        border-radius: 4px;
        background-color: transparent;

        &:hover {
          background: var(--jvs-border-color) !important;
          .node-actions { display: flex !important; }
        }
      }

      .el-tree-node.is-current > .el-tree-node__content {
        background-color: #ddeaff !important;
        .label-box { color: var(--jvs-primary-color) !important; @include SourceHanSansCN-Bold; }
        .node-actions { display: flex !important; }
      }
    }
  }
}
</style>
