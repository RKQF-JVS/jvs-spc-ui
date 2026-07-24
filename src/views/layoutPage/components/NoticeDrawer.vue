<script setup lang="ts">
import { ref, nextTick } from 'vue'
import { ArrowRight, ArrowLeft, Bell, Clock, Close } from '@element-plus/icons-vue'
import { delAll, getInsideMessagePage, insideReadAll, insideReadThis } from '@/api/common'
import { ElNotification } from 'element-plus'

defineExpose({ open })

const page = ref<any>({ size: 20, current: 1, total: 0 })
const drawerDialog = ref(false)
const loading = ref(false)
const showHistory = ref(false)
const noticeList = ref<any[]>([])
const dialogVisible = ref(false)
const currentRow = ref<any>({})
const noticeContent = ref('')
const noticeIndex = ref(0)

function open() {
  drawerDialog.value = true
  nextTick(() => {
    getList()
  })
}

const getList = () => {
  loading.value = true
  const params: any = {
    size: page.value.size,
    current: showHistory.value ? page.value.current : 1,
  }
  if (!showHistory.value) {
    params.subClass = 'inside'
  }
  getInsideMessagePage(params)
    .then((res) => {
      if (res.data?.code === 0) {
        const pageData = res.data.data || {}
        noticeList.value = pageData.records || []
        page.value.total = pageData.total || pageData.totalCount || 0
      }
    })
    .finally(() => {
      setTimeout(() => { loading.value = false }, 200)
    })
}

const beforeClose = () => { drawerDialog.value = false }
const handleBack = () => { showHistory.value = false; getList() }
const toHistory = () => { showHistory.value = true; getList() }

const handleCurrentChange = (val: number) => {
  page.value.current = val
  getList()
}

const readAll = () => {
  insideReadAll().then((res) => {
    if (res.data?.code === 0) {
      ElNotification({ title: '全部已读成功', type: 'success', position: 'bottom-right' })
      getList()
    }
  })
}

const clearAll = () => {
  delAll().then((res) => {
    if (res.data?.code === 0) {
      ElNotification({ title: '清空成功', type: 'success', position: 'bottom-right' })
      getList()
    }
  })
}

const readRow = (row: any, index: number) => {
  currentRow.value = row
  dialogVisible.value = true
  noticeIndex.value = index
  noticeContent.value = row.payload?.content || ''
  if (row.isRead) return
  insideReadThis(row.id).then((res) => {
    if (res.data?.code === 0) {
      row.isRead = true
    }
  })
}

const toggleExpand = (item: any) => {
  item.isExpand = !item.isExpand
}

function closeDialog() {
  dialogVisible.value = false
  noticeContent.value = ''
  noticeIndex.value = 0
}

function nextOrPrev(type: string) {
  if (type == 'prev') {
    if (noticeIndex.value <= 0) return
    noticeIndex.value--
  } else {
    if (noticeIndex.value >= noticeList.value.length - 1) return
    noticeIndex.value++
  }
  const item = noticeList.value[noticeIndex.value]
  noticeContent.value = item.payload?.content || ''
  currentRow.value = item
  if (!item.isRead) {
    insideReadThis(item.id).then(() => { item.isRead = true })
  }
}
</script>

<template>
  <el-drawer
    size="460px"
    v-model="drawerDialog"
    class="custom-notice-drawer"
    :show-close="false"
    :modal="true"
    :before-close="beforeClose"
  >
    <template #header>
      <div class="notice-drawer-header">
        <div class="header-title">
          <el-icon v-if="showHistory" class="back-icon" @click="handleBack"><ArrowLeft /></el-icon>
          <span>{{ showHistory ? '历史消息' : '消息通知' }}</span>
        </div>
        <el-icon class="close-icon" @click="beforeClose"><Close /></el-icon>
      </div>
    </template>

    <div class="notice-drawer-body">
      <div class="notice-toolbar">
        <div class="toolbar-left">
          <el-badge is-dot :hidden="showHistory">
            <span class="tab-label">通知</span>
          </el-badge>
        </div>
        <div class="toolbar-right">
          <el-button v-if="!showHistory" link type="primary" @click="readAll">全部已读</el-button>
          <el-divider v-if="!showHistory" direction="vertical" />
          <el-tooltip v-if="!showHistory" content="历史消息" effect="light">
            <el-icon class="history-icon" @click="toHistory">
              <svg class="handle-icon">
                <use xlink:href="#teamwork-ui-xiangmumiaoshu"></use>
              </svg>
            </el-icon>
          </el-tooltip>
          <el-button v-else link type="danger" @click="clearAll">清空</el-button>
        </div>
      </div>

      <div class="notice-list" v-loading="loading">
        <el-scrollbar v-if="noticeList.length > 0" :height="showHistory ? 'calc(100vh - 280px)' : 'calc(100vh - 200px)'">
          <div class="notice-item" v-for="(item, key) in noticeList" :key="key">
            <div class="time">{{ item.createTime }}</div>
            <div class="content">
              <div v-if="!item.isRead" class="unread-badge"></div>
              <el-button link class="view-btn" @click="readRow(item, key)">
                {{ item.isExpand ? '收起' : '查看' }}
                <el-icon :class="{ 'icon-expand': item.isExpand }"><ArrowRight /></el-icon>
              </el-button>
              <div class="msg-title">
                <el-icon><Bell /></el-icon>
                <span>系统消息</span>
              </div>
              <div class="msg-detail">{{ item.payload?.title || '系统通知' }}</div>
              <div class="msg-desc" :class="{ 'is-expand': item.isExpand }" v-html="item.payload?.content || ''"></div>
            </div>
          </div>
        </el-scrollbar>
        <el-empty v-else description="暂无消息" :image-size="80" />
      </div>

      <div v-if="showHistory && page.total > page.size" class="notice-pagination">
        <el-pagination
          v-model:current-page="page.current"
          :page-size="page.size"
          layout="prev, pager, next"
          :total="page.total"
          small
          @current-change="handleCurrentChange"
        />
      </div>
    </div>
  </el-drawer>

  <!-- 消息详情弹窗 -->
  <el-dialog v-model="dialogVisible" width="600px" class="custom-dialog" :close-on-click-modal="false" :show-close="false" append-to-body>
    <div class="custom-dialog-header">
      <div class="title-box"><div class="title">消息详情</div></div>
      <el-icon class="close-icon" @click="closeDialog"><Close /></el-icon>
    </div>
    <div class="notice-detail-body" v-html="noticeContent"></div>
    <template #footer>
      <div class="custom-dialog-footer" style="justify-content: space-between;">
        <el-button @click="nextOrPrev('prev')" :disabled="noticeIndex == 0">上一条</el-button>
        <el-button type="primary" @click="nextOrPrev('next')" :disabled="noticeIndex >= noticeList.length - 1">下一条</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<style scoped lang="scss">
.notice-drawer-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  .header-title {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 18px;
    font-weight: bold;
    color: var(--jvs-text-color);
    .back-icon { cursor: pointer; }
  }
  .close-icon { cursor: pointer; font-size: 18px; color: var(--jvs-placeholder-color); }
}
.notice-drawer-body {
  padding: 0 24px;
  .notice-toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 16px;
    .tab-label { font-size: 16px; font-weight: bold; color: var(--jvs-text-color); }
    .toolbar-right { display: flex; align-items: center; gap: 4px; }
    .history-icon { cursor: pointer; font-size: 16px; color: var(--jvs-placeholder-color); }
  }
  .notice-item {
    margin-bottom: 16px;
    .time { margin-bottom: 8px; font-size: 13px; color: var(--jvs-placeholder-color); }
    .content {
      background: var(--jvs-background);
      border-radius: 6px;
      padding: 12px 16px;
      position: relative;
      .unread-badge {
        position: absolute; right: 8px; top: 8px;
        width: 6px; height: 6px; border-radius: 50%; background: #ff194c;
      }
      .view-btn {
        position: absolute; right: 8px; top: 8px;
        font-size: 12px;
        .icon-expand { transform: rotate(90deg); }
      }
      .msg-title {
        display: flex; align-items: center; gap: 8px;
        font-size: 14px; color: var(--jvs-text-color); margin-bottom: 12px;
      }
      .msg-detail { font-size: 15px; font-weight: 500; color: var(--jvs-text-color); margin-bottom: 8px; }
      .msg-desc {
        overflow: hidden; height: 20px;
        font-size: 12px; color: var(--jvs-placeholder-color);
        &.is-expand { height: auto; min-height: 20px; }
      }
    }
  }
  .notice-pagination {
    display: flex; justify-content: center; padding: 8px 0;
  }
}
.notice-detail-body {
  padding: 16px 0;
  max-height: calc(100vh - 300px);
  overflow-y: auto;
  font-size: 14px;
  color: var(--jvs-text-color);
  line-height: 1.6;
}
</style>
