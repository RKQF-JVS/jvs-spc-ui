<template>
  <el-dialog
    v-model="dialogVisible"
    width="720px"
    class="custom-dialog"
    modal-class="dialog-center"
    :close-on-click-modal="false"
    :show-close="false"
    append-to-body
    @closed="handleClosed"
  >
    <div class="custom-dialog-header">
      <div class="title-box"><div class="title">{{ title }}</div></div>
      <el-icon class="close-icon" @click="dialogVisible = false"><Close /></el-icon>
    </div>
    <div class="custom-dialog-body">
    <el-form ref="formRef" :model="form" :rules="rules">
      <!-- 0. 所属产品和工序（仅在无预设processId时显示） -->
      <template v-if="needProductProcessSelect">
        <div class="form-section-title">
          <el-icon style="margin-right: 6px; font-size: 14px; color: #1d2129; vertical-align: -1px;"><Connection /></el-icon>所属产品与工序
        </div>
        <el-row :gutter="16" class="custom-detection-form">
          <el-col :span="12">
            <el-form-item prop="_productId">
              <div class="custom-form-title"><span class="require">*</span>所属产品</div>
              <el-select v-model="form._productId" placeholder="请选择产品" style="width: 100%" @change="onProductChange">
                <el-option v-for="p in productOptions" :key="p.id" :label="p.name" :value="p.id" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item prop="processId">
              <div class="custom-form-title"><span class="require">*</span>所属工序</div>
              <el-select v-model="form.processId" placeholder="请先选择产品" style="width: 100%" :disabled="!form._productId">
                <el-option v-for="p in processOptions" :key="p.id" :label="p.name" :value="p.id" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
      </template>

      <!-- 1. 检测项基础信息 -->
      <div class="form-section-title">
        <el-icon style="margin-right: 6px; font-size: 14px; color: #1d2129; vertical-align: -1px;"><Document /></el-icon>检测项基础信息
      </div>
      <el-row :gutter="16" class="custom-detection-form">
        <el-col :span="12">
          <el-form-item prop="name">
            <div class="custom-form-title"><span class="require">*</span>检测项目</div>
            <el-input v-model="form.name" placeholder="请输入检测项目名称" maxlength="50" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item prop="unit">
            <div class="custom-form-title">单位</div>
            <el-input v-model="form.unit" placeholder="请输入检测项目单位" maxlength="20" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item prop="dataTypeCategory">
            <div class="custom-form-title"><span class="require">*</span>数据类型</div>
            <el-select v-model="dataTypeCategory" :disabled="isEdit" placeholder="请选择数据类型" style="width: 100%">
              <el-option
                v-for="o in dataTypeCategoryOptions"
                :key="o.value"
                :label="o.label"
                :value="o.value"
              />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item prop="dataType">
            <div class="custom-form-title"><span class="require">*</span>控制图类型</div>
            <el-select v-model="form.dataType" :disabled="isEdit" placeholder="请选择控制图类型" style="width: 100%">
              <el-option
                v-for="o in filteredChartOptions"
                :key="o.value"
                :label="o.label"
                :value="o.value"
              />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item prop="samplingConfig">
            <div class="custom-form-title"><span class="require">*</span>子组容量</div>
            <el-input v-model="form.samplingConfig" :disabled="isEdit || form.dataType === 'VARIABLE_SINGLE'" placeholder="请根据类型确定子组容量" style="width: 100%" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item prop="samplingMethod">
            <div class="custom-form-title">抽样方式</div>
            <el-select v-model="form.samplingMethod" :disabled="isEdit" placeholder="请选择" style="width: 100%">
              <el-option
                v-for="o in localSamplingMethodOptions"
                :key="o.value"
                :label="o.label"
                :value="o.value"
              />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item prop="cpkTarget">
            <div class="custom-form-title">CPK目标</div>
            <el-input-number
              v-model="form.cpkTarget"
              :precision="2"
              :step="0.1"
              :min="0"
              controls-position="right"
              placeholder="请输入"
              style="width: 100%"
            />
          </el-form-item>
        </el-col>
      </el-row>

      <!-- 2. 控制限设置 -->
      <div class="form-section-title">
        <el-icon style="margin-right: 6px; font-size: 14px; color: #1d2129; vertical-align: -1px;"><Document /></el-icon>控制限设置
      </div>
      <el-row :gutter="16" class="custom-detection-form">
        <el-col :span="12">
          <el-form-item prop="usl">
            <div class="custom-form-title">规格上限 USL</div>
            <el-input-number
              v-model="form.usl"
              :precision="4"
              :step="0.1"
              controls-position="right"
              placeholder="请输入"
              style="width: 100%"
            />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item prop="lsl">
            <div class="custom-form-title">规格下限 LSL</div>
            <el-input-number
              v-model="form.lsl"
              :precision="4"
              :step="0.1"
              controls-position="right"
              placeholder="请输入"
              style="width: 100%"
            />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item prop="targetValue">
            <div class="custom-form-title">规格目标 SL</div>
            <el-input-number
              v-model="form.targetValue"
              :precision="4"
              :step="0.1"
              controls-position="right"
              placeholder="请输入"
              style="width: 100%"
            />
          </el-form-item>
        </el-col>
      </el-row>

      <!-- 3. 检查规则设置 -->
      <div class="form-section-title" style="margin-top: 24px; margin-bottom: 16px;">
        <el-icon style="margin-right: 6px; font-size: 14px; color: #1d2129; vertical-align: -1px;"><Document /></el-icon>检查规则设置
      </div>
      <el-form-item prop="abnormalRules">
        <el-checkbox-group v-model="ruleChecked" class="rules-group-vertical" style="width: 100%">
          <div
            v-for="r in localRuleOptions"
            :key="r.value"
            class="rule-checkbox-row"
            :class="{ 'is-checked': ruleChecked.includes(r.value) }"
          >
            <el-checkbox :value="r.value">{{ r.label }}</el-checkbox>
          </div>
        </el-checkbox-group>
      </el-form-item>
    </el-form>
    </div>

    <template #footer>
      <div class="custom-dialog-footer">
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="handleSubmit">确定</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, reactive, watch, computed } from 'vue'
import { ElNotification } from 'element-plus'
import { Close, Connection } from '@element-plus/icons-vue'
import type { FormInstance, FormRules } from 'element-plus'
import { inspectionItemAdd, inspectionItemUpdate, getProductTree, processList } from '@/api/spc'
import {
  dataTypeOptions,
  samplingMethodOptions,
  overflowStrategyOptions,
  inspectionStatusOptions,
  abnormalRuleOptions
} from '@/const/spc'

const props = defineProps<{
  modelValue: boolean
  formData: any
  processId: string
  title: string
}>()

/** 是否需要用户选择产品和工序（无预设 processId 时） */
const needProductProcessSelect = computed(() => !props.processId && !form.id)

/** 产品和工序下拉选项 */
const productOptions = ref<any[]>([])
const processOptions = ref<any[]>([])

async function loadProductOptions() {
  const res = await getProductTree()
  productOptions.value = (res.data?.data || []).map((p: any) => ({ id: p.id, name: p.name }))
}

async function onProductChange(productId: string) {
  form.processId = ''
  if (!productId) {
    processOptions.value = []
    return
  }
  const res = await processList(productId)
  processOptions.value = res.data?.data || []
}

const emit = defineEmits<{
  (e: 'update:modelValue', val: boolean): void
  (e: 'success'): void
}>()

const dialogVisible = computed({
  get: () => props.modelValue,
  set: (v) => emit('update:modelValue', v)
})

const formRef = ref<FormInstance>()
const submitting = ref(false)

/** 是否编辑模式（有ID即为编辑，禁止修改数据类型和抽样配置） */
const isEdit = computed(() => !!form.id)

// 本地级联用的数据类型大类选项
const dataTypeCategoryOptions = [
  { value: 'VARIABLE', label: '计量型' },
  { value: 'ATTRIBUTE', label: '计数型' }
]

// 本地级联控制图类型选项
const chartTypeOptionsLocal = [
  { value: 'VARIABLE_GROUPED', label: 'Xbar图(均值控制图)', category: 'VARIABLE' },
  { value: 'VARIABLE_SINGLE', label: 'I-MR图(单值-移动极差控制图)', category: 'VARIABLE' },
  { value: 'ATTRIBUTE_P', label: 'P图(不良率控制图)', category: 'ATTRIBUTE' },
  { value: 'ATTRIBUTE_C', label: 'C图(缺陷数控制图)', category: 'ATTRIBUTE' },
]

// 本地抽样方式选项
const localSamplingMethodOptions = [
  { value: 'BY_BATCH', label: '按批次' },
  { value: 'BY_SEQUENCE', label: '按导入顺序' },
  { value: 'BY_OUTPUT', label: '按产量' },
  { value: 'BY_TIME', label: '每2小时' },
]

// 本地判异规则选项（与 Nelson 规则及设计图文案完全一致）
const localRuleOptions = [
  { value: 'RULE_1', label: '1个点落在A区以外' },
  { value: 'RULE_2', label: '连续9个点落在中心线的同一侧' },
  { value: 'RULE_3', label: '连续3点中有2点在中心线同一侧B区外' },
  { value: 'RULE_4', label: '连续6点递增或递减' },
  { value: 'RULE_5', label: '连续14点交替上下' },
  { value: 'RULE_6', label: '连续5点中有4点落在B区外' },
  { value: 'RULE_7', label: '连续15点落在C区（中心区）' },
  { value: 'RULE_8', label: '连续8点落在C区外' },
]

const form = reactive<any>({
  id: undefined,
  name: '',
  unit: '',
  dataType: 'VARIABLE_GROUPED',
  samplingMethod: 'BY_TIME',
  samplingConfig: '5',
  overflowStrategy: 'HEAD',
  usl: undefined,
  lsl: undefined,
  targetValue: undefined,
  cpkTarget: 1.33,
  status: 'ENABLED',
  owner: '',
  abnormalRules: []
})

// 数据类型大类计算属性
const dataTypeCategory = computed({
  get: () => {
    if (form.dataType === 'VARIABLE_GROUPED' || form.dataType === 'VARIABLE_SINGLE') {
      return 'VARIABLE'
    }
    return 'ATTRIBUTE'
  },
  set: (val) => {
    if (val === 'VARIABLE') {
      form.dataType = 'VARIABLE_GROUPED'
    } else {
      form.dataType = 'ATTRIBUTE_P'
    }
  }
})

// 根据大类过滤后的控制图类型
const filteredChartOptions = computed(() => {
  return chartTypeOptionsLocal.filter(o => o.category === dataTypeCategory.value)
})

// 监听控制图类型，当为单值计量型时子组容量固定为 1
watch(
  () => form.dataType,
  (val) => {
    if (val === 'VARIABLE_SINGLE') {
      form.samplingConfig = '1'
    }
  }
)

const ruleChecked = computed({
  get: () => form.abnormalRules || [],
  set: (v: string[]) => {
    form.abnormalRules = v
  }
})

const rules: FormRules = {
  name: [{ required: true, message: '请输入检测项目名称', trigger: 'blur' }],
  dataType: [{ required: true, message: '请选择控制图类型', trigger: 'change' }],
  samplingConfig: [{ required: true, message: '请输入子组容量', trigger: 'blur' }],
  _productId: [{ required: true, message: '请选择所属产品', trigger: 'change' }],
  processId: [{ required: true, message: '请选择所属工序', trigger: 'change' }]
}

// 监听 props.formData，填充表单（避免直接修改 props）
watch(
  () => props.modelValue,
  (val) => {
    if (val) {
      const d = props.formData || {}
      Object.assign(form, {
        id: d.id,
        name: d.name || '',
        unit: d.unit || '',
        dataType: d.dataType || 'VARIABLE_GROUPED',
        samplingMethod: d.samplingMethod || 'BY_BATCH',
        samplingConfig: d.samplingConfig ?? '5',
        overflowStrategy: d.overflowStrategy || 'HEAD',
        usl: d.usl,
        lsl: d.lsl,
        targetValue: d.targetValue,
        cpkTarget: d.cpkTarget ?? 1.33,
        status: d.status || 'ENABLED',
        owner: d.owner || '',
        abnormalRules: d.abnormalRules ? (Array.isArray(d.abnormalRules) ? d.abnormalRules : d.abnormalRules.split(',')) : [],
        processId: d.processId || props.processId,
        _productId: ''
      })
      // 需要选择产品工序时，加载产品列表
      if (needProductProcessSelect.value) {
        loadProductOptions()
      }
    }
  },
  { immediate: true }
)

async function handleSubmit() {
  if (!formRef.value) return
  await formRef.value.validate(async (valid) => {
    if (!valid) return
    submitting.value = true
    try {
      const payload = { ...form }
      // 移除前端临时字段
      delete payload._productId
      // abnormalRules: 数组转逗号分隔字符串
      if (Array.isArray(payload.abnormalRules)) {
        payload.abnormalRules = payload.abnormalRules.join(',')
      }
      const isEdit = !!payload.id
      const res = isEdit
        ? await inspectionItemUpdate(payload)
        : await inspectionItemAdd(payload)
      if (res.data?.code === 0) {
        ElNotification({
          title: '成功',
          message: isEdit ? '修改成功' : '新增成功',
          type: 'success',
          position: 'bottom-right'
        })
        emit('success')
      } else {
        ElNotification({
          title: '失败',
          message: res.data?.msg || '操作失败',
          type: 'error',
          position: 'bottom-right'
        })
      }
    } catch (e: any) {
      ElNotification({
        title: '错误',
        message: e.message || '网络异常',
        type: 'error',
        position: 'bottom-right'
      })
    } finally {
      submitting.value = false
    }
  })
}

function handleClosed() {
  formRef.value?.resetFields()
}
</script>

<style scoped lang="scss">
.custom-detection-form :deep(.el-form-item) {
  margin-bottom: 14px;
}
.form-section-title {
  font-size: 14px;
  font-weight: bold;
  color: #1d2129;
  margin-top: 8px;
  margin-bottom: 8px;
  display: flex;
  align-items: center;

  &:first-of-type {
    margin-top: 0;
  }
}

.rule-checkbox-row {
  display: flex;
  align-items: center;
  width: 100%;
  margin-right: 0 !important;
  margin-bottom: 8px;
  padding: 8px 16px;
  border: 1px solid var(--jvs-border-color, #eeeff0);
  border-radius: 4px;
  background: #ffffff;
  transition: all 0.2s ease;
  cursor: pointer;

  &.is-checked {
    border-color: var(--jvs-primary-color, #1e6fff);
    background-color: rgba(30, 111, 255, 0.06);
  }

  :deep(.el-checkbox) {
    width: 100%;
    height: auto;
  }
  :deep(.el-checkbox__label) {
    color: var(--jvs-text-color, #333333);
    font-size: 13px;
  }
}
</style>
