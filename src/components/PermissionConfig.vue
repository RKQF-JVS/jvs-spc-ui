<template>
  <div class="permission-config">
    <div class="per-top">
      <div class="title">权限设置</div>
      <div class="tips">根据实际业务场景，灵活配置用户、角色、部门操作权限。</div>
      <div class="permission-handle">
        <el-radio-group v-model="roleTypeTemp" @change="handleTypeChange">
          <el-radio :value="false">公开权限（所有人可用）</el-radio>
          <el-radio :value="true">自定义权限</el-radio>
        </el-radio-group>
        <el-button style="margin-left: 20px" type="primary" :icon="Plus" :disabled="!roleTypeTemp" @click="addPermissionGroup">添加权限组</el-button>
      </div>
    </div>
    <div class="per-container" v-if="roleTypeTemp">
      <el-scrollbar>
        <div class="group-item group-item-active" v-for="(item, key) in permissionList" :key="key">
          <div class="item-header">
            <div v-if="!isEdit || key != isEditIndex">{{ item.permissionName }}</div>
            <div class="edit-item" v-if="isEdit && key == isEditIndex">
              <span>权限组名称</span>
              <el-input v-model="item.permissionName" placeholder="请输入权限组名称" style="width: 200px" />
            </div>
            <div v-if="isEdit && key == isEditIndex">
              <el-button type="primary" @click="saveEditItem(item, key)">保存</el-button>
              <el-button @click="cancelEdit()">取消</el-button>
            </div>
            <div v-else>
              <el-button type="primary" link :icon="Edit" @click="editGroupItem(item, key)">编辑</el-button>
              <el-button type="danger" link :icon="Delete" @click="deleteGroupItem(item, key)">删除</el-button>
            </div>
          </div>
          <div class="item-person">
            <div style="min-width: 80px">成员</div>
            <div>
              <el-button type="primary" link :icon="Plus" @click="addUser(item, key)">添加成员/角色/部门</el-button>
              <div class="personnel-items" v-if="item.personnels && item.personnels.length">
                <div class="personnel-item" v-for="(pItem, pIndex) in item.personnels" :key="pIndex">
                  <span>{{ getTagName(pItem) }}</span>
                  <el-icon class="close-icon" @click="handleDelUser(pItem.id, item.personnels)"><Close /></el-icon>
                </div>
              </div>
            </div>
          </div>
          <div class="item-permission">
            <div style="min-width: 80px">操作权限</div>
            <el-checkbox-group v-model="item.operation">
              <el-checkbox v-for="op in operationList" :key="op" :value="op">{{ op }}</el-checkbox>
            </el-checkbox-group>
          </div>
        </div>
      </el-scrollbar>
    </div>
  </div>
  <UserSelector ref="userSelector" :userEnable="true" :roleEnable="true" :deptEnable="true" @submit="addCheckUser" />
</template>

<script setup lang="ts">
import { ref, watch, onMounted } from 'vue'
import { Plus, Edit, Delete, Close } from '@element-plus/icons-vue'
import { ElMessageBox } from 'element-plus'
import _ from 'lodash'
import UserSelector from './UserSelector.vue'

const emit = defineEmits(['submit'])
const props = withDefaults(defineProps<{
  roleType?: boolean
  roleList?: any[]
  operationList?: string[]
}>(), {
  roleType: false,
  roleList: () => [],
  operationList: () => ['查看', '编辑', '删除'],
})

const roleTypeTemp = ref(false)
const isEdit = ref(false)
const isEditIndex = ref(-1)
const actionIndex = ref(-1)
const permissionList = ref<any[]>([])
const userSelector = ref()
const oldPermissionItem = ref<any>({})

onMounted(() => init())

watch(() => [props.roleType, props.roleList], () => init(), { deep: true })

function init() {
  roleTypeTemp.value = props.roleType
  permissionList.value = props.roleList?.length > 0
    ? _.cloneDeep(props.roleList)
    : [{
        permissionName: '权限组1',
        operation: [],
        personnels: [],
        personType: roleTypeTemp.value ? 'custom' : 'all',
        scopeList: [],
        conditionList: [],
      }]
}

function handleTypeChange() {
  permissionList.value.forEach((item) => {
    item.personType = roleTypeTemp.value ? 'custom' : 'all'
  })
}

function addPermissionGroup() {
  permissionList.value.push({
    permissionName: '权限组' + (permissionList.value.length + 1),
    id: Date.now(),
    operation: [],
    personType: 'custom',
    personnels: [],
  })
}

function addUser(_item: any, key: number) {
  const item = permissionList.value[key]
  userSelector.value?.openDialog(item.personnels || [])
  actionIndex.value = key
}

function addCheckUser(checkList: any[]) {
  if (actionIndex.value < 0 || actionIndex.value >= permissionList.value.length) return
  permissionList.value[actionIndex.value].personnels = checkList
}

function handleDelUser(id: string, arr: any[]) {
  const index = arr.findIndex((item) => item.id === id)
  if (index > -1) arr.splice(index, 1)
}

function deleteGroupItem(_obj: any, key: number) {
  permissionList.value.splice(key, 1)
}

function editGroupItem(obj: any, key: number) {
  if (isEdit.value) {
    ElMessageBox.confirm('您当前存在编辑中的权限组，确认保存该权限组吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    }).then(() => {
      saveEditItem(permissionList.value[isEditIndex.value], isEditIndex.value)
      submitSave(obj, key)
    }).catch(() => {
      cancelEdit()
      submitSave(obj, key)
    })
  } else {
    submitSave(obj, key)
  }
}

function submitSave(obj: any, key: number) {
  oldPermissionItem.value = _.cloneDeep(obj)
  isEdit.value = true
  isEditIndex.value = key
}

function cancelEdit() {
  if (isEditIndex.value >= 0 && isEditIndex.value < permissionList.value.length) {
    permissionList.value[isEditIndex.value] = _.cloneDeep(oldPermissionItem.value)
  }
  isEdit.value = false
  isEditIndex.value = -1
}

function saveEditItem(_item: any, _key: number) {
  isEdit.value = false
  isEditIndex.value = -1
}

function getTagName(obj: any) {
  const headers: Record<string, string> = { role: '（角色）', dept: '（部门）' }
  return (headers[obj.type] || '') + obj.name
}

function handleSubmit() {
  // 如果有正在编辑的权限组，先保存
  if (isEdit.value && isEditIndex.value >= 0) {
    saveEditItem(permissionList.value[isEditIndex.value], isEditIndex.value)
  }
  emit('submit', {
    roleType: roleTypeTemp.value,
    roleList: permissionList.value,
  })
}

defineExpose({ handleSubmit, init })
</script>

<style lang="scss" scoped>
.permission-config {
  max-width: 900px;
  margin: auto;
  background-color: #fff;
  padding: 0 24px;
  border-radius: 4px;
  display: flex;
  flex-direction: column;
  .per-top {
    .title {
      color: var(--jvs-text-color);
      font-size: 16px;
      font-weight: bold;
      margin-bottom: 16px;
    }
    .tips {
      color: var(--jvs-placeholder-color);
      font-size: 14px;
      margin-bottom: 24px;
    }
    .permission-handle {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding-bottom: 16px;
      border-bottom: 1px solid var(--jvs-border-color);
    }
  }
  .per-container {
    margin-top: 16px;
    .group-item {
      color: var(--jvs-text-color);
      font-size: 14px;
      border: 1px solid var(--jvs-border-color);
      border-radius: 4px;
      margin-bottom: 16px;
      overflow: hidden;
      &:last-child {
        margin-bottom: 0;
      }
      .item-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        height: 40px;
        padding: 0 16px;
        background-color: var(--jvs-background);
        border-bottom: 1px solid var(--jvs-border-color);
        .edit-item {
          display: flex;
          align-items: center;
          span {
            width: 100px;
            color: var(--jvs-text-color);
            font-size: 14px;
          }
        }
      }
      .item-person {
        padding: 16px 0;
        margin: 0 16px;
        display: flex;
        align-items: start;
        border-bottom: 1px solid var(--jvs-border-color);
        .personnel-items {
          display: flex;
          flex-wrap: wrap;
          .personnel-item {
            display: flex;
            align-items: center;
            height: 32px;
            background: var(--jvs-background);
            border-radius: 4px;
            padding: 0 8px;
            margin-right: 16px;
            margin-top: 8px;
            span {
              color: #494f6a;
              font-size: 14px;
            }
            .close-icon {
              width: 14px;
              height: 14px;
              margin-left: 8px;
              cursor: pointer;
              color: #999;
              &:hover {
                color: #f56c6c;
              }
            }
          }
        }
      }
      .item-permission {
        padding: 16px;
        display: flex;
        align-items: center;
      }
    }
    .group-item-active {
      border-color: #409eff;
    }
  }
}
</style>
