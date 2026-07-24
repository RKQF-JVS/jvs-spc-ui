<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { ElNotification, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'
import { Plus, Edit, Delete, Search } from '@element-plus/icons-vue'
import {
  getMessageTemplatePage,
  createMessageTemplate,
  editMessageTemplate,
  deleteMessageTemplate,
  getSmsTemplateList,
  getWxmpTemplateList,
} from '@/api/messageTemplate'

const messageTypeOptions = [
  { value: 'INSIDE_NOTIFICATION', label: '站内信' },
  { value: 'EMAIL', label: '邮件' },
  { value: 'ALI_SMS', label: '短信' },
  { value: 'WECHAT_OFFICIAL_ACCOUNT_TEMPLATE', label: '公众号模板' },
]

function getMessageTypeLabel(val: string) {
  return messageTypeOptions.find((o) => o.value === val)?.label || val
}

// 列表
const tableData = ref<any[]>([])
const tableLoading = ref(false)
const page = reactive({ total: 0, size: 10, current: 1 })
const searchName = ref('')
const searchType = ref('')

const getList = () => {
  tableLoading.value = true
  const params: any = { current: page.current, size: page.size }
  if (searchName.value) params.name = searchName.value
  if (searchType.value) params.type = searchType.value
  getMessageTemplatePage(params)
    .then((res) => {
      if (res.data?.code === 0) {
        tableData.value = res.data.data?.records || []
        page.total = res.data.data?.total || 0
      }
    })
    .finally(() => {
      tableLoading.value = false
    })
}

const handleSizeChange = (val: number) => {
  page.size = val
  getList()
}
const handleCurrentChange = (val: number) => {
  page.current = val
  getList()
}

// 短信模板列表 & 公众号模板列表
const smsTemplateList = ref<any[]>([])
const wxmpTemplateList = ref<any[]>([])
const smsTemplateContent = ref('')
const wxmpTemplateContent = ref('')

function loadSmsTemplates() {
  getSmsTemplateList(true).then((res) => {
    const list = res.data?.data || []
    smsTemplateList.value = list.filter((item: any) => item.auditStatus === 'AUDIT_STATE_PASS')
  })
}

function loadWxmpTemplates() {
  getWxmpTemplateList(true).then((res) => {
    wxmpTemplateList.value = res.data?.data || []
  })
}

// 弹窗
const dialogVisible = ref(false)
const isEdit = ref(false)
const submitLoading = ref(false)
const formRef = ref<FormInstance>()

function buildDefaultForm() {
  return {
    id: '',
    name: '',
    messageType: 'INSIDE_NOTIFICATION',
    title: '',
    content: '',
    aliSmsTemplateCode: '',
    wxMpTemplateId: '',
    bindingList: [] as any[],
  }
}

const formData = ref<any>(buildDefaultForm())

const formRules: FormRules = {
  name: [{ required: true, message: '请输入模板名称', trigger: 'blur' }],
  messageType: [{ required: true, message: '请选择消息类型', trigger: 'change' }],
}

const showTitleContent = ref(true)
const showAliSms = ref(false)
const showWxMp = ref(false)

function updateFormVisibility() {
  const t = formData.value.messageType
  showTitleContent.value = t === 'INSIDE_NOTIFICATION' || t === 'EMAIL'
  showAliSms.value = t === 'ALI_SMS'
  showWxMp.value = t === 'WECHAT_OFFICIAL_ACCOUNT_TEMPLATE'
}

function handleMessageTypeChange() {
  updateFormVisibility()
  formData.value.bindingList = []
  smsTemplateContent.value = ''
  wxmpTemplateContent.value = ''
  formData.value.aliSmsTemplateCode = ''
  formData.value.wxMpTemplateId = ''
  // 切换到短信/公众号时，拉取最新模板数据
  if (formData.value.messageType === 'ALI_SMS' && smsTemplateList.value.length === 0) {
    loadSmsTemplates()
  }
  if (formData.value.messageType === 'WECHAT_OFFICIAL_ACCOUNT_TEMPLATE' && wxmpTemplateList.value.length === 0) {
    loadWxmpTemplates()
  }
}

// 短信模板选中变化
function handleSmsTemplateChange(templateCode: string) {
  const tpl = smsTemplateList.value.find((t) => t.templateCode === templateCode)
  if (tpl) {
    smsTemplateContent.value = tpl.templateContent || ''
    syncBindingListBySmsContent(tpl.templateContent || '')
  } else {
    smsTemplateContent.value = ''
    formData.value.bindingList = []
  }
}

// 公众号模板选中变化
function handleWxmpTemplateChange(templateId: string) {
  const tpl = wxmpTemplateList.value.find((t) => t.templateId === templateId)
  if (tpl) {
    wxmpTemplateContent.value = tpl.content || ''
    syncBindingListByWxmpContent(tpl.content || '')
  } else {
    wxmpTemplateContent.value = ''
    formData.value.bindingList = []
  }
}

// 可用占位符字段
const fieldKeyOptions = [
  { fieldName: '检测项名称', fieldKey: 'itemName' },
  { fieldName: '异常规则', fieldKey: 'ruleName' },
  { fieldName: '异常点值', fieldKey: 'abnormalValue' },
  { fieldName: '发生时间', fieldKey: 'occurTime' },
]

function insertPlaceholder(field: string) {
  const placeholder = '${' + field + '}'
  if (showTitleContent.value) {
    formData.value.content = (formData.value.content || '') + placeholder
  }
  syncBindingList()
}

function syncBindingList() {
  const content = formData.value.content || ''
  const title = formData.value.title || ''
  const regex = /\$\{([^}]+)\}/g
  const found = new Set<string>()
  let match: RegExpExecArray | null
  while ((match = regex.exec(content + title)) !== null) {
    found.add(match[1])
  }
  buildBindingList(found, '${', '}')
}

function syncBindingListBySmsContent(content: string) {
  const regex = /\$\{([^}]+?)\}/g
  const found = new Set<string>()
  let match: RegExpExecArray | null
  while ((match = regex.exec(content)) !== null) {
    found.add(match[1])
  }
  buildBindingList(found, '${', '}', false)
}

function syncBindingListByWxmpContent(content: string) {
  const regex = /\{\{([^}]+?)\.DATA\}\}/g
  const found = new Set<string>()
  let match: RegExpExecArray | null
  while ((match = regex.exec(content)) !== null) {
    found.add(match[1])
  }
  buildBindingList(found, '{{', '.DATA}}', false)
}

/** 短信/公众号参数映射变更时，同步 refName */
function onRefChange(row: any, val: string) {
  const fieldOption = fieldKeyOptions.find((f) => f.fieldKey === val)
  row.refName = fieldOption?.fieldName || val
}

function buildBindingList(keys: Set<string>, prefix: string, suffix: string, autoMap = true) {
  const existing = new Map(formData.value.bindingList.map((b: any) => [b.placeholder, b]))
  formData.value.bindingList = Array.from(keys).map((key) => {
    const placeholder = prefix + key + suffix
    const existingItem = existing.get(placeholder)
    if (autoMap) {
      const fieldOption = fieldKeyOptions.find((f) => f.fieldKey === key)
      return {
        placeholder,
        ref: key,
        refName: existingItem?.refName || fieldOption?.fieldName || key,
      }
    }
    // 短信/公众号：占位符来自第三方，ref 由用户手动选择映射
    return {
      placeholder,
      ref: existingItem?.ref || '',
      refName: existingItem?.refName || '',
    }
  })
}

const handleAdd = () => {
  formData.value = buildDefaultForm()
  isEdit.value = false
  updateFormVisibility()
  smsTemplateContent.value = ''
  wxmpTemplateContent.value = ''
  dialogVisible.value = true
}

const handleEdit = (row: any) => {
  formData.value = { ...buildDefaultForm(), ...row }
  isEdit.value = true
  updateFormVisibility()
  // 编辑时回填短信/公众号模板内容
  if (formData.value.messageType === 'ALI_SMS') {
    if (smsTemplateList.value.length === 0) loadSmsTemplates()
    const tpl = smsTemplateList.value.find((t: any) => t.templateCode === formData.value.aliSmsTemplateCode)
    smsTemplateContent.value = tpl?.templateContent || ''
  }
  if (formData.value.messageType === 'WECHAT_OFFICIAL_ACCOUNT_TEMPLATE') {
    if (wxmpTemplateList.value.length === 0) loadWxmpTemplates()
    const tpl = wxmpTemplateList.value.find((t: any) => t.templateId === formData.value.wxMpTemplateId)
    wxmpTemplateContent.value = tpl?.content || ''
  }
  dialogVisible.value = true
}

const handleDelete = (row: any) => {
  ElMessageBox.confirm('确定删除该消息模板吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(() => {
      deleteMessageTemplate(row.id).then((res) => {
        if (res.data?.code === 0) {
          ElNotification({ title: '提示', message: '删除成功', type: 'success', position: 'bottom-right' })
          getList()
        }
      })
    })
    .catch(() => {})
}

const handleSubmit = async (formEl: FormInstance | undefined) => {
  if (!formEl) return
  await formEl.validate((valid) => {
    if (!valid) return
    // 短信/公众号：校验所有占位符是否已映射
    if (showAliSms.value || showWxMp.value) {
      const unmapped = formData.value.bindingList.filter((b: any) => !b.ref)
      if (unmapped.length > 0) {
        ElNotification({ title: '提示', message: '请为所有模板占位符选择对应的业务参数', type: 'warning', position: 'bottom-right' })
        return
      }
    }
    submitLoading.value = true
    syncBindingList()
    const api = isEdit.value ? editMessageTemplate : createMessageTemplate
    api(formData.value)
      .then((res) => {
        if (res.data?.code === 0) {
          ElNotification({ title: '提示', message: '操作成功', type: 'success', position: 'bottom-right' })
          dialogVisible.value = false
          getList()
        }
      })
      .finally(() => {
        submitLoading.value = false
      })
  })
}

const handleClose = () => {
  dialogVisible.value = false
}

getList()
</script>

<template>
  <div class="page-box">
    <!-- 操作栏 -->
    <div class="page-header">
      <div class="d-f-ac" style="gap: 12px;">
        <el-input v-model="searchName" placeholder="请输入模板名称" style="width: 200px" :prefix-icon="Search" clearable @clear="getList" @keyup.enter="getList" />
        <el-select v-model="searchType" placeholder="消息类型" style="width: 140px" clearable @change="getList">
          <el-option v-for="item in messageTypeOptions" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
        <el-button type="primary" @click="getList">查询</el-button>
      </div>
      <el-button type="primary" :icon="Plus" @click="handleAdd">新增模板</el-button>
    </div>

    <!-- 表格 -->
    <div class="page-table">
      <el-table show-overflow-tooltip :data="tableData" v-loading="tableLoading" header-row-class-name="custom-table-header-class" height="100%">
        <el-table-column prop="name" label="模板名称" min-width="160" />
        <el-table-column prop="messageType" label="消息类型" width="140" align="center">
          <template #default="{ row }">
            <el-tag size="small" effect="plain">{{ getMessageTypeLabel(row.messageType) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="title" label="标题" min-width="180" show-overflow-tooltip />
        <el-table-column prop="createTime" label="创建时间" width="170" align="center" />
        <el-table-column label="操作" width="160" align="center">
          <template #default="{ row }">
            <el-button type="primary" link @click="handleEdit(row)">编辑</el-button>
            <el-button type="danger" link @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
        <template #empty>
          <el-empty :image-size="120" />
        </template>
      </el-table>

      <div class="pagination-box">
        <el-pagination
          v-model:current-page="page.current"
          v-model:page-size="page.size"
          :page-sizes="[10, 20, 50, 100]"
          background
          layout="total, sizes, prev, pager, next, jumper"
          :total="page.total"
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
        />
      </div>
    </div>

    <!-- 新增/编辑弹窗 -->
    <el-dialog
      v-model="dialogVisible"
      width="640px"
      class="custom-dialog"
      :close-on-click-modal="false"
      :show-close="false"
      :before-close="handleClose"
    >
      <div class="custom-dialog-header">
        <div class="title-box">
          <div class="title">{{ isEdit ? '编辑消息模板' : '新增消息模板' }}</div>
        </div>
      </div>
      <div class="custom-dialog-body">
        <el-form :model="formData" :rules="formRules" ref="formRef" label-position="top">
          <el-form-item prop="name">
            <div class="custom-form-title"><span class="require">*</span>模板名称</div>
            <el-input v-model="formData.name" maxlength="50" placeholder="请输入模板名称" />
          </el-form-item>
          <el-form-item prop="messageType">
            <div class="custom-form-title"><span class="require">*</span>消息类型</div>
            <el-select v-model="formData.messageType" style="width: 100%" @change="handleMessageTypeChange">
              <el-option v-for="item in messageTypeOptions" :key="item.value" :label="item.label" :value="item.value" />
            </el-select>
          </el-form-item>

          <!-- 站内信/邮件：标题+内容 -->
          <template v-if="showTitleContent">
            <el-form-item prop="title">
              <div class="custom-form-title">消息标题</div>
              <el-input v-model="formData.title" maxlength="100" placeholder="请输入消息标题" />
            </el-form-item>
            <el-form-item>
              <div class="custom-form-title">消息内容</div>
              <div style="margin-bottom: 8px; display: flex; gap: 8px; flex-wrap: wrap;">
                <el-button v-for="f in fieldKeyOptions" :key="f.fieldKey" size="small" @click="insertPlaceholder(f.fieldKey)">
                  + {{ f.fieldName }}
                </el-button>
              </div>
              <el-input v-model="formData.content" type="textarea" :rows="5" placeholder="请输入消息内容，点击上方按钮插入变量" @input="syncBindingList" />
            </el-form-item>
          </template>

          <!-- 短信 -->
          <template v-if="showAliSms">
            <el-form-item>
              <div class="custom-form-title"><span class="require">*</span>短信模板</div>
              <el-select
                v-model="formData.aliSmsTemplateCode"
                placeholder="请选择短信模板"
                filterable
                style="width: 100%"
                @change="handleSmsTemplateChange"
              >
                <el-option
                  v-for="item in smsTemplateList"
                  :key="item.templateCode"
                  :label="item.templateName || item.templateCode"
                  :value="item.templateCode"
                />
              </el-select>
            </el-form-item>
            <el-form-item v-if="smsTemplateContent">
              <div class="custom-form-title">模板内容</div>
              <el-input :model-value="smsTemplateContent" type="textarea" :rows="3" disabled />
            </el-form-item>
          </template>

          <!-- 公众号 -->
          <template v-if="showWxMp">
            <el-form-item>
              <div class="custom-form-title"><span class="require">*</span>公众号模板</div>
              <el-select
                v-model="formData.wxMpTemplateId"
                placeholder="请选择公众号模板"
                filterable
                style="width: 100%"
                @change="handleWxmpTemplateChange"
              >
                <el-option
                  v-for="item in wxmpTemplateList"
                  :key="item.templateId"
                  :label="item.title || item.templateId"
                  :value="item.templateId"
                />
              </el-select>
            </el-form-item>
            <el-form-item v-if="wxmpTemplateContent">
              <div class="custom-form-title">模板内容</div>
              <el-input :model-value="wxmpTemplateContent" type="textarea" :rows="3" disabled />
            </el-form-item>
          </template>

          <!-- 参数绑定表 -->
          <el-form-item v-if="formData.bindingList && formData.bindingList.length > 0">
            <div class="custom-form-title">参数绑定{{ (showAliSms || showWxMp) ? '（请为每个占位符选择对应的业务参数）' : '' }}</div>
            <el-table :data="formData.bindingList" border size="small" style="width: 100%">
              <el-table-column label="模板占位符" prop="placeholder" width="200" />
              <!-- 站内信/邮件：自动映射，只读展示 -->
              <template v-if="!showAliSms && !showWxMp">
                <el-table-column label="参数标识" prop="ref" width="140" />
                <el-table-column label="参数名称" prop="refName" />
              </template>
              <!-- 短信/公众号：用户手动选择映射 -->
              <template v-else>
                <el-table-column label="映射参数" width="180">
                  <template #default="{ row }">
                    <el-select v-model="row.ref" placeholder="请选择" size="small" style="width: 100%" @change="(val: string) => onRefChange(row, val)">
                      <el-option v-for="f in fieldKeyOptions" :key="f.fieldKey" :label="f.fieldName" :value="f.fieldKey" />
                    </el-select>
                  </template>
                </el-table-column>
                <el-table-column label="说明" prop="refName" />
              </template>
            </el-table>
          </el-form-item>
        </el-form>
      </div>
      <template #footer>
        <div class="custom-dialog-footer">
          <el-button @click="handleClose">取消</el-button>
          <el-button type="primary" :loading="submitLoading" @click="handleSubmit(formRef)">确定</el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<style lang="scss" scoped>
@import '@/styles/mixin.scss';

.page-box {
  width: 100%;
  height: 100%;
  padding: 16px 24px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: 16px;

  .page-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .page-table {
    width: 100%;
    height: calc(100% - 50px);
  }
}

.pagination-box {
  height: 60px;
  width: 100%;
  display: flex;
  justify-content: end;
}
</style>
