<template>
  <div class="tab-pane-content">
    <div class="spc-premium-card" style="margin-bottom: 16px;">
      <div class="card-header">
        <span class="card-title">消息通知配置</span>
        <div class="header-btns">
          <el-button type="primary" size="small" :icon="Plus" @click="addMessageConfig">添加通知</el-button>
        </div>
      </div>
      <div class="card-body" v-if="messageConfigs.length > 0">
        <div class="msg-config-item" v-for="(cfg, idx) in messageConfigs" :key="idx">
          <div class="msg-config-row">
            <div class="msg-config-field">
              <span class="msg-config-label">消息模板</span>
              <el-select v-model="cfg.templateId" placeholder="请选择消息模板" style="width: 280px" filterable @change="onTemplateChange(idx)">
                <el-option v-for="tpl in messageTemplates" :key="tpl.id" :label="tpl.name" :value="tpl.id" />
              </el-select>
            </div>
            <div class="msg-config-field">
              <span class="msg-config-label">消息类型</span>
              <el-tag size="small" effect="plain">{{ getMessageTypeLabel(cfg.messageType) }}</el-tag>
            </div>
          </div>
          <div class="msg-config-row">
            <div class="msg-config-field">
              <span class="msg-config-label">触发条件</span>
              <el-select v-model="cfg.triggerCondition" placeholder="请选择触发条件" style="width: 200px">
                <el-option label="异常发生时" value="ABNORMAL" />
                <el-option label="控制限固化时" value="FIXED" />
              </el-select>
            </div>
            <div class="msg-config-field">
              <span class="msg-config-label">是否启用</span>
              <el-switch v-model="cfg.enabled" />
            </div>
          </div>
          <div class="msg-config-row">
            <div class="msg-config-field" style="flex: 1;">
              <span class="msg-config-label">接收人</span>
              <div style="flex: 1; display: flex; align-items: center; gap: 4px; flex-wrap: wrap; min-height: 32px;">
                <el-tag
                  v-for="(member, mIdx) in (cfg.receivers || [])"
                  :key="mIdx"
                  closable
                  size="small"
                  style="margin-right: 4px;"
                  @close="cfg.receivers.splice(mIdx, 1)"
                >{{ member.name }}</el-tag>
                <el-button type="primary" link :icon="Plus" size="small" @click="openReceiverSelector(idx)">添加接收人</el-button>
              </div>
            </div>
            <el-button type="danger" link :icon="Delete" @click="messageConfigs.splice(idx, 1)">删除</el-button>
          </div>
        </div>
      </div>
      <div v-else style="padding: 24px; text-align: center; color: var(--jvs-placeholder-color); font-size: 13px;">
        暂无消息通知配置，点击上方「添加通知」按钮创建
      </div>
    </div>
    <div style="text-align: right;">
      <el-button type="primary" :loading="messageConfigSaving" @click="saveMessageConfig">保存消息配置</el-button>
    </div>

    <!-- 消息配置接收人选择器 -->
    <UserSelector ref="msgUserSelectorRef" :userEnable="true" :roleEnable="true" :deptEnable="true" @submit="onReceiverSelected" />
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onMounted } from 'vue'
import { ElNotification } from 'element-plus'
import { Plus, Delete } from '@element-plus/icons-vue'
import { inspectionItemSaveMessageConfig } from '@/api/spc'
import { getMessageTemplateList } from '@/api/messageTemplate'
import UserSelector from '@/components/UserSelector.vue'

// 定义 Props 属性
const props = defineProps<{
  itemDetail: any
}>()

// 定义 Emits 事件
const emit = defineEmits<{
  (e: 'config-saved', configs: any[]): void
}>()

// 状态声明
const messageTemplates = ref<any[]>([])
const messageConfigs = ref<any[]>([])
const messageConfigSaving = ref(false)
const msgUserSelectorRef = ref()
const msgConfigEditIndex = ref(-1)

const messageTypeMap: Record<string, string> = {
  INSIDE_NOTIFICATION: '站内信',
  EMAIL: '邮件',
  ALI_SMS: '短信',
  WECHAT_OFFICIAL_ACCOUNT_TEMPLATE: '公众号模板',
}

function getMessageTypeLabel(val?: string) {
  if (!val) return '-'
  return messageTypeMap[val] || val
}

// 监听 itemDetail 变化，初始化配置
watch(() => props.itemDetail, (newVal) => {
  if (newVal) {
    const configs = newVal.messageNotifyConfigs
    messageConfigs.value = configs ? JSON.parse(JSON.stringify(configs)) : []
  }
}, { immediate: true })

// 业务用途：拉取后台支持的消息通知模板选项
async function loadMessageTemplates() {
  try {
    const res = await getMessageTemplateList()
    if (res.data?.code === 0) {
      messageTemplates.value = res.data.data || []
    }
  } catch { /* ignore */ }
}

function addMessageConfig() {
  messageConfigs.value.push({
    templateId: '',
    templateName: '',
    messageType: '',
    triggerCondition: 'ABNORMAL',
    receivers: [],
    enabled: true,
  })
}

function openReceiverSelector(idx: number) {
  const cfg = messageConfigs.value[idx]
  msgConfigEditIndex.value = idx
  msgUserSelectorRef.value?.openDialog(cfg.receivers || [])
}

function onReceiverSelected(checkList: any[]) {
  if (msgConfigEditIndex.value < 0) return
  messageConfigs.value[msgConfigEditIndex.value].receivers = checkList
  msgConfigEditIndex.value = -1
}

function onTemplateChange(idx: number) {
  const cfg = messageConfigs.value[idx]
  const tpl = messageTemplates.value.find((t) => t.id === cfg.templateId)
  cfg.templateName = tpl?.name || ''
  cfg.messageType = tpl?.messageType || ''
}

// 业务用途：保存当前检测项的异常报警消息通知接收配置
async function saveMessageConfig() {
  if (!props.itemDetail?.id) return
  messageConfigSaving.value = true
  try {
    const res = await inspectionItemSaveMessageConfig({
      itemId: props.itemDetail.id,
      configs: messageConfigs.value,
    })
    if (res.data?.code === 0) {
      ElNotification({ title: '成功', message: '消息配置已保存', type: 'success', position: 'bottom-right' })
      emit('config-saved', messageConfigs.value)
    } else {
      ElNotification({ title: '失败', message: res.data?.msg || '保存失败', type: 'error', position: 'bottom-right' })
    }
  } catch (e: any) {
    ElNotification({ title: '错误', message: e.message || '网络异常', type: 'error', position: 'bottom-right' })
  } finally {
    messageConfigSaving.value = false
  }
}

onMounted(() => {
  loadMessageTemplates()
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

    .card-title {
      font-size: 14px;
      font-family: SourceHanSansCN-Bold !important;
      color: var(--jvs-text-color);
    }
  }

  .card-body { padding: 20px; }
}

.msg-config-item {
  border: 1px solid var(--jvs-border-color);
  border-radius: 6px;
  padding: 16px;
  margin-bottom: 16px;
  background-color: var(--jvs-background-light);

  &:last-child { margin-bottom: 0; }

  .msg-config-row {
    display: flex;
    align-items: center;
    gap: 24px;
    margin-bottom: 12px;

    &:last-child { margin-bottom: 0; }
  }

  .msg-config-field {
    display: flex;
    align-items: center;
    gap: 8px;

    .msg-config-label {
      font-size: 13px;
      color: var(--jvs-placeholder-color);
      width: 60px;
      flex-shrink: 0;
    }
  }
}
</style>
