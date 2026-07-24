<script lang="ts" setup name="user-selector">
import { ref, watch, computed } from 'vue'
import type { CheckboxValueType } from 'element-plus'
import {
  Search,
  ArrowLeftBold,
  ArrowRightBold,
  CircleCloseFilled,
  Select,
  Close,
} from '@element-plus/icons-vue'
import { getSelectedUsers, getUserListPage, getUserTreeType } from '@/api/common'

const emit = defineEmits(['change', 'cancel', 'submit'])
const dynamicRefs = ref<any>({})
const dynamicRefMap = (el: any, ref: string) => {
  dynamicRefs.value[ref] = el
}

const props = defineProps({
  requestEnable: {
    type: Boolean,
    default: () => true,
  },
  userSourceList: {
    type: Array,
    default: () => [],
  },
  jobEnable: {
    type: Boolean,
    default: () => false,
  },
  userEnable: {
    type: Boolean,
    default: () => false,
  },
  roleEnable: {
    type: Boolean,
    default: () => false,
  },
  deptEnable: {
    type: Boolean,
    default: () => false,
  },
  groupEnable: {
    type: Boolean,
    default: () => false,
  },
  selectable: {
    type: Boolean,
    default: () => false,
  },
  isRadio: {
    type: Boolean,
    default: () => false,
  },
  currentActiveName: {
    type: String,
    default: () => 'user',
  },
  dialogTitle: {
    type: String,
    default: () => '人员选择',
  },
  allEnable: {
    type: Boolean,
  },
  rangeOption: {
    type: Object,
  },
})

const rangeOptionAble = computed(() => {
  return props.rangeOption && props.rangeOption.sortable
})

const checkDataIds = computed(() => {
  let tp: any = []
  if (checkData.value?.length > 0) {
    checkData.value.filter((cit) => {
      tp.push(cit.id)
    })
  }
  return tp
})

const isFinish = ref(false)
const isSingleTab = ref(false)
const userLoading = ref(false)
const publicLoading = ref(false)
const selectedLoading = ref(false)
const activeName = ref('')
const dialogVisible = ref(false)
const keyword = ref('')
const userOptionList = ref<any[]>([])
const checkList = ref<any[]>([])
const userAll = ref<any[]>([])
const userList = ref<any[]>([])
const roleList = ref<any[]>([])
const groupList = ref<any[]>([])
const deptList = ref<any[]>([])
const jobList = ref<any[]>([])
const checkData = ref<any[]>([])
const defaultProps = ref({
  children: 'childList',
  label: 'name',
})
const page = ref({
  size: 20,
  current: 1,
  total: 0,
})
const allCount = ref(0)
const personnelScopes = ref<any>(null)
const userByActive = ref('dept')
const userBySearch = ref('')
const disabledUserIds = ref<string[]>([])
const userBySearchLabel = ref('')
const initCheckIds = ref<any[]>([])
const checkAll = ref(false)
const isIndeterminate = ref(false)

watch(
  () => activeName.value,
  (val) => {
    getAllCount(val)
  },
)

defineExpose({ openDialog, closeDialog })

function getAllCount(val: string) {
  switch (val) {
    case 'user':
      allCount.value = page.value.total
      break
    case 'role':
      allCount.value = roleList.value.length
      break
    case 'group':
      allCount.value = groupList.value.length
      break
    case 'dept':
      allCount.value = deptList.value.length
      break
    case 'job':
      allCount.value = jobList.value.length
      break
    default:
      allCount.value = page.value.total
      break
  }
}

function lastPage() {
  if (page.value.current > 1) {
    page.value.current--
    getUserList()
  }
}

function nextPage() {
  if (page.value.current < getAllPageNum()) {
    page.value.current++
    getUserList()
  }
}

function getAllPageNum() {
  return Math.ceil(page.value.total / page.value.size)
}

function handleClear() {
  checkList.value = checkList.value.filter((item) => {
    return disabledUserIds.value.includes(item.id)
  })
  checkData.value = checkData.value.filter((item) => {
    return disabledUserIds.value.includes(item.id)
  })
  updateCheckStatus()
}

function handleDeptNodeClick(data: any, oprate?: any) {
  let needCheck = true
  if (props.userEnable && activeName.value != 'user') {
    needCheck = false
    userByActive.value = 'dept'
    deptSearchUser(data)
    if (dynamicRefs.value['userByDeptTree']) {
      dynamicRefs.value['userByDeptTree'].setCurrentKey(data.id)
    }
  }
  if (oprate == 'check') {
    needCheck = true
  }
  if (needCheck) {
    let obj = { id: data.id, name: data.name, typeName: '部门' }
    let dataObj = { id: data.id, name: data.name, type: 'dept' }
    let index = checkList.value.findIndex((item) => {
      return item.id === data.id
    })
    if (props.isRadio) {
      checkList.value = [obj]
      checkData.value = [dataObj]
    } else {
      if (index === -1) {
        checkList.value.push(obj)
        checkData.value.push(dataObj)
      } else {
        checkList.value.splice(index, 1)
        checkData.value.splice(index, 1)
      }
    }
  }
}

function filterNode(value: string, data: any) {
  if (!value) return true
  return data.label.indexOf(value) !== -1
}

function handleClickNode(node: any, type: string, oprate?: any) {
  if (disabledUserIds.value.includes(node.id) && activeName.value == 'user') return
  let needCheck = true
  if (props.userEnable && activeName.value != 'user' && type != 'user') {
    needCheck = false
    userByActive.value = type
    if (type === 'job') {
      jobSearchUser(node)
    } else {
      userBySearch.value = node.id
      if (type == 'role') {
        userBySearchLabel.value = node.roleName
      } else {
        userBySearchLabel.value = node.name
      }
      searchUserHandle()
    }
  }
  if (oprate == 'check') {
    needCheck = true
  }
  if (needCheck) {
    let name = ''
    let headImg = null
    let typeName: any = null
    if (type === 'user') {
      name = node.realName
      headImg = node.headImg
    }
    if (type === 'role') {
      name = node.roleName
      typeName = '角色'
    }
    if (type === 'job') {
      name = node.name
      typeName = '岗位'
    }
    if (type === 'group') {
      name = node.name
      typeName = '群组'
    }
    let obj = { id: node.id, name: name, headImg: headImg, typeName: typeName }
    let dataObj = { id: node.id, name: name, type: type, headImg: headImg }
    let index = checkList.value.findIndex((item) => {
      return item.id === node.id
    })
    if (props.isRadio) {
      checkList.value = [obj]
      checkData.value = [dataObj]
    } else {
      if (index === -1) {
        checkList.value.push(obj)
        checkData.value.push(dataObj)
      } else {
        checkList.value.splice(index, 1)
        checkData.value.splice(index, 1)
      }
      updateCheckStatus()
    }
  }
}

function handleTabClick(tab: any, event: any) {
  keyword.value = ''
  userBySearch.value = ''
  userBySearchLabel.value = ''
  if (dynamicRefs.value['userByDeptTree']) {
    dynamicRefs.value['userByDeptTree'].setCurrentKey()
  }
  searchUserHandle()
}

async function openDialog(arr: any[] = [], disabledUsers: string[] = []) {
  disabledUserIds.value = disabledUsers || []
  userBySearch.value = ''
  userBySearchLabel.value = ''
  isFinish.value = false
  dialogVisible.value = true
  const list = arr.map((item) => {
    return {
      ...item,
      headImg: item.headImg || item.avatar,
    }
  })
  const flagArr = [
    props.jobEnable,
    props.userEnable,
    props.roleEnable,
    props.deptEnable,
    props.groupEnable,
  ]
  let flagCount = 0
  flagArr.forEach((item) => {
    if (item) {
      flagCount++
    }
  })
  isSingleTab.value = flagCount > 1
  checkData.value = list
  activeName.value = props.currentActiveName
  await initCheckList(list)
  await getUserList()
  await getTreeData()
  getAllCount(props.currentActiveName)
  isFinish.value = true
}

function initCheckList(arr: any[]) {
  let userIds: any[] = []
  let ulist: any[] = []
  arr.forEach((item) => {
    if (typeof item === 'string') {
      userIds.push(item)
    } else {
      if (item.realName) {
        ulist.push({ id: item.id, name: item.realName, headImg: item.headImg })
      }
      if (item.type === 'user') {
        userIds.push(item.id)
      }
      if (item.type === 'role') {
        checkList.value.push({ id: item.id, name: item.name, typeName: '角色' })
      }
      if (item.type === 'job') {
        checkList.value.push({ id: item.id, name: item.name, typeName: '岗位' })
      }
      if (item.type === 'dept' || item.type === 'branchOffice') {
        checkList.value.push({ id: item.id, name: item.name, typeName: '部门' })
      }
      if (item.type === 'group') {
        checkList.value.push({ id: item.id, name: item.name, typeName: '群组' })
      }
    }
  })
  if (userIds.length > 0 && props.userEnable && !isSingleTab.value) {
    selectedLoading.value = true
    getSelectedUsers(userIds)
      .then((res) => {
        if (res.data && res.data.code == 0) {
          let tempArr: any[] = []
          res.data.data.forEach((user: any) => {
            checkList.value.push({ id: user.id, name: user.realName, headImg: user.headImg })
            tempArr.push({ id: user.id, name: user.realName, type: 'user', headImg: user.headImg })
            checkData.value = [...tempArr]
            selectedLoading.value = false
          })
        } else {
          selectedLoading.value = false
        }
      })
      .catch(() => {
        selectedLoading.value = false
      })
  } else {
    if (ulist && ulist.length > 0) {
      checkList.value = ulist
      let tempArr: any[] = []
      ulist.filter((uit) => {
        tempArr.push({ id: uit.id, name: uit.name, type: 'user', headImg: uit.headImg })
      })
      checkData.value = [...tempArr]
    } else {
      let olist: any[] = []
      let tempArr: any[] = []
      arr.filter((item) => {
        if (typeof item == 'object') {
          tempArr.push({
            id: item.id,
            name: item.name,
            headImg: item.headImg,
            type: item.type === 'user' ? 'user' : item.type,
          })
          if (item.type === 'user') {
            olist.push({ id: item.id, name: item.name, headImg: item.headImg })
          }
          if (item.type === 'role') {
            olist.push({ id: item.id, name: item.name, typeName: '角色' })
          }
          if (item.type === 'job') {
            olist.push({ id: item.id, name: item.name, typeName: '岗位' })
          }
          if (item.type === 'dept' || item.type === 'branchOffice') {
            olist.push({ id: item.id, name: item.name, typeName: '部门' })
          }
          if (item.type === 'group') {
            olist.push({ id: item.id, name: item.name, typeName: '群组' })
          }
        }
      })
      checkList.value = olist
      checkData.value = [...tempArr]
      if (userIds.length > 0) {
        initCheckIds.value = userIds
      }
    }
  }
}

function closeDialog() {
  dialogVisible.value = false
  keyword.value = ''
  userOptionList.value = []
  checkList.value = []
  checkData.value = []
  roleList.value = []
  jobList.value = []
  groupList.value = []
  deptList.value = []
  userList.value = []
}

function submit() {
  const submitArr = [...checkData.value]
  emit('submit', submitArr)
  closeDialog()
}

function cancel() {
  emit('cancel', true)
  closeDialog()
}

async function getUserList() {
  if (!props.requestEnable) {
    userList.value = props.userSourceList.filter((item: any) => {
      return item.realName.includes(keyword.value) && (!disabledUserIds.value.includes(item.id) || !disabledUserIds.value.length)
    })
    return
  }
  userLoading.value = true
  let params: any = {
    key: keyword.value,
    size: page.value.size,
    current: page.value.current,
    all: props.allEnable == true ? true : false,
  }
  if (userBySearch.value) {
    if (userByActive.value == 'dept') {
      params['deptId'] = userBySearch.value
    }
    if (userByActive.value == 'job') {
      params['jobId'] = userBySearch.value
    }
    if (userByActive.value == 'role') {
      params['roleId'] = userBySearch.value
    }
    if (userByActive.value == 'group') {
      params['groupId'] = userBySearch.value
    }
  }
  if (props.userEnable && rangeOptionAble.value) {
    let ids: any[] = []
    props.rangeOption.scopes.filter((rit: any) => {
      ids.push(rit.id)
    })
    params['rangType'] = props.rangeOption.type
    params['rangIds'] = ids
  }
  await getUserListPage(params)
    .then((res) => {
      if (res.data && res.data.code == 0) {
        userList.value = res.data.data.records.filter((item: any) => {
          return (!disabledUserIds.value.includes(item.id) || !disabledUserIds.value.length)
        }) || []
        page.value.total = res.data.data.total
      }
    })
    .finally(() => {
      userLoading.value = false
    })
  if (userBySearch.value && !props.isRadio) {
    updateCheckStatus()
  }
}

async function getTreeData() {
  publicLoading.value = true
  let params: any = {
    type: activeName.value,
  }
  if (keyword.value) {
    params['value'] = keyword.value
  }
  if (props.deptEnable && rangeOptionAble.value) {
    let ids: any[] = []
    props.rangeOption.scopes.filter((rit: any) => {
      ids.push(rit.id)
    })
    params['rangType'] = props.rangeOption.type
    params['rangIds'] = ids
  }
  await getUserTreeType(params)
    .then((res) => {
      if (res.data && res.data.code == 0) {
        roleList.value = [...res.data.data.roles]
        jobList.value = [...res.data.data.jobs]
        groupList.value = [...res.data.data.groups]
        deptList.value = [...res.data.data.depts]
        if (initCheckIds.value?.length > 0) {
          if (!isSingleTab.value && !props.userEnable) {
            let arr: any[] = []
            let type = ''
            let typeName = ''
            if (props.roleEnable) {
              arr = res.data.data.roles
              type = 'role'
              typeName = '角色'
            }
            if (props.deptEnable) {
              arr = res.data.data.depts
              type = 'dept'
              typeName = '部门'
            }
            if (props.jobEnable) {
              arr = res.data.data.jobs
              type = 'job'
              typeName = '岗位'
            }
            if (props.groupEnable) {
              arr = res.data.data.groups
              type = 'group'
              typeName = '群组'
            }
            let olist: any[] = []
            let tempArr: any[] = []
            arr.filter((item: any) => {
              if (typeof item == 'object') {
                if (initCheckIds.value.indexOf(item.id) > -1) {
                  tempArr.push({
                    id: item.id,
                    name: type == 'role' ? item.roleName : item.name,
                    type: type,
                  })
                  olist.push({
                    id: item.id,
                    name: type == 'role' ? item.roleName : item.name,
                    typeName: typeName,
                  })
                }
                if (type == 'dept' && item?.childList?.length > 0) {
                  eachDeptInitCheck(item.childList, tempArr, olist, type, typeName)
                }
              }
            })
            checkList.value = olist
            checkData.value = [...tempArr]
            initCheckIds.value = []
          }
        }
        publicLoading.value = false
      } else {
        publicLoading.value = false
      }
    })
    .catch(() => {
      publicLoading.value = false
    })
}

function eachDeptInitCheck(arr: any[], tempArr: any[], olist: any[], type: string, typeName: string) {
  arr.filter((item: any) => {
    if (typeof item == 'object') {
      if (initCheckIds.value.indexOf(item.id) > -1) {
        tempArr.push({ id: item.id, name: type == 'role' ? item.roleName : item.name, type: type })
        olist.push({
          id: item.id,
          name: type == 'role' ? item.roleName : item.name,
          typeName: typeName,
        })
      }
      if (item?.childList?.length > 0) {
        eachDeptInitCheck(item.childList, tempArr, olist, type, typeName)
      }
    }
  })
}

function searchUserHandle() {
  if (activeName.value === 'user' ? true : props.userEnable) {
    page.value.current = 1
    getUserList()
  } else {
    getTreeData()
  }
}

function isInArr(attr: string, val: any, list: any[]) {
  let index = -1
  for (let i in list) {
    if (list[i][attr] == val) {
      index = Number(i)
    }
  }
  return index
}

function delCheck(item: any, index: number) {
  checkList.value.splice(index, 1)
  checkData.value.splice(index, 1)
  for (let i in userOptionList.value) {
    let tix = isInArr('id', userOptionList.value[i].id, checkList.value)
    if (tix == -1) {
      userOptionList.value[i].checked = false
    }
  }
  if (!props.isRadio && props.userEnable) {
    updateCheckStatus()
  }
}

function deptSearchUser(data: any) {
  userBySearch.value = data.id
  userBySearchLabel.value = data.name
  searchUserHandle()
}

function jobSearchUser(item: any) {
  userBySearch.value = item.id
  userBySearchLabel.value = item.name
  searchUserHandle()
}

function handleCheckAllChange(val: CheckboxValueType) {
  userList.value.filter((node: any) => {
    let index = checkDataIds.value.indexOf(node.id)
    if (val) {
      if (index == -1) {
        checkList.value.push({
          id: node.id,
          name: node.realName,
          headImg: node.headImg,
          typeName: '用户',
        })
        checkData.value.push({
          id: node.id,
          name: node.realName,
          type: 'user',
          headImg: node.headImg,
        })
      }
    } else {
      if (index > -1) {
        checkList.value.splice(index, 1)
        checkData.value.splice(index, 1)
      }
    }
  })
  isIndeterminate.value = false
}

function updateCheckStatus() {
  if (userList.value?.length > 0) {
    let checkUserIds: any[] = []
    checkData.value.filter((cit) => {
      if (cit.type == 'user') {
        checkUserIds.push(cit.id)
      }
    })
    let newCheckUsers = userList.value.filter((cit: any) => {
      return checkUserIds.includes(cit.id)
    })
    if (newCheckUsers.length == userList.value.length) {
      checkAll.value = true
      isIndeterminate.value = false
    } else if (newCheckUsers.length == 0) {
      checkAll.value = false
      isIndeterminate.value = false
    } else if (newCheckUsers.length < userList.value.length) {
      checkAll.value = false
      isIndeterminate.value = true
    }
  } else {
    checkAll.value = false
    isIndeterminate.value = false
  }
}
</script>
<template>
  <el-dialog
    v-model="dialogVisible"
    :before-close="closeDialog"
    append-to-body
    :show-close="false"
    :close-on-click-modal="false"
    :width="isRadio ? '520px' : '790px'"
    class="user-info-list-dialog custom-dialog"
  >
    <div class="custom-dialog-header">
      <div class="title-box">
        <div class="title">{{ dialogTitle }}</div>
      </div>
      <el-icon class="close-icon" @click="closeDialog"><Close /></el-icon>
    </div>
    <div class="user-info-list-container">
      <div
        v-if="dialogVisible"
        :class="{
          'user-info-list': true,
          'just-user-info-list': userEnable && !(personnelScopes && personnelScopes.length > 0) && !rangeOptionAble,
        }"
      >
        <div
          :class="[
            'left',
            !isSingleTab && !userEnable && 'single-left',
            isSingleTab && userEnable && 'multi-left-hasuser',
            userEnable && activeName != 'user' && 'user-filter-tab',
          ]"
        >
          <el-tabs v-model="activeName" @tab-click="handleTabClick">
            <el-tab-pane
              v-if="userEnable"
              label="用户"
              name="user"
              style="width: 0; height: 0"
            >
            </el-tab-pane>
            <el-tab-pane
              v-if="(userEnable || roleEnable) && requestEnable"
              label="角色"
              name="role"
            >
              <el-input
                v-model="keyword"
                clearable
                placeholder="请输入关键词搜索"
                :prefix-icon="Search"
                @input="searchUserHandle"
                class="search-input"
              ></el-input>
              <div v-if="publicLoading" class="tree-loading-back" />
              <div class="user-choose">
                <el-scrollbar class="user-choose-right" style="padding-bottom: 10px; height: 100%">
                  <ul class="user-list-box userlist-box-tool">
                    <li
                      v-for="(item, index) in roleList"
                      :key="'check-user-' + index"
                      :class="{ 'active-li': userBySearch == item.id }"
                      @click="handleClickNode(item, 'role')"
                    >
                      <p>
                        <span
                          v-if="roleEnable"
                          :class="{
                            'check-icon': true,
                            'check-icon-multiple': !isRadio,
                            checked: checkDataIds.indexOf(item.id) > -1,
                          }"
                          @click.stop="handleClickNode(item, 'role', 'check')"
                        >
                          <el-icon><Select /></el-icon>
                        </span>
                        {{ item.roleName }}
                      </p>
                    </li>
                  </ul>
                </el-scrollbar>
              </div>
            </el-tab-pane>
            <el-tab-pane
              v-if="(userEnable || deptEnable) && requestEnable"
              label="部门"
              name="dept"
            >
              <el-input
                v-model="keyword"
                clearable
                placeholder="请输入关键词搜索"
                :prefix-icon="Search"
                @input="searchUserHandle"
                class="search-input"
              ></el-input>
              <div v-if="publicLoading" class="tree-loading-back" />
              <div class="user-choose">
                <el-scrollbar
                  class="user-choose-right dept"
                  style="padding-bottom: 10px; height: 100%"
                >
                  <el-tree
                    v-if="deptList.length > 0"
                    class="filter-tree"
                    node-key="id"
                    :data="deptList"
                    :props="defaultProps"
                    default-expand-all
                    :filter-node-method="filterNode"
                    :expand-on-click-node="false"
                    :ref="(el) => dynamicRefMap(el, 'userByDeptTree')"
                    @node-click="handleDeptNodeClick"
                  >
                    <template #default="{ node, data }">
                      <div class="custom-tree-node">
                        <span
                          v-if="deptEnable"
                          :class="{
                            'check-icon': true,
                            'check-icon-multiple': !isRadio,
                            checked: checkDataIds.indexOf(data.id) > -1,
                          }"
                          @click.stop="handleDeptNodeClick(data, 'check')"
                        >
                          <el-icon><Select /></el-icon>
                        </span>
                        <span>{{ node.label }}</span>
                      </div>
                    </template>
                  </el-tree>
                </el-scrollbar>
              </div>
            </el-tab-pane>
            <el-tab-pane
              v-if="(userEnable || jobEnable) && requestEnable"
              label="岗位"
              name="job"
            >
              <el-input
                v-model="keyword"
                clearable
                placeholder="请输入关键词搜索"
                :prefix-icon="Search"
                @input="searchUserHandle"
                class="search-input"
              ></el-input>
              <div v-if="publicLoading" class="tree-loading-back" />
              <div class="user-choose">
                <el-scrollbar class="user-choose-right" style="padding-bottom: 10px; height: 100%">
                  <ul class="user-list-box userlist-box-tool">
                    <li
                      v-for="(item, index) in jobList"
                      :key="'check-user-' + index"
                      :class="{ 'active-li': userBySearch == item.id }"
                      @click="handleClickNode(item, 'job')"
                    >
                      <p>
                        <span
                          v-if="jobEnable"
                          :class="{
                            'check-icon': true,
                            'check-icon-multiple': !isRadio,
                            checked: checkDataIds.indexOf(item.id) > -1,
                          }"
                          @click.stop="handleClickNode(item, 'job', 'check')"
                        >
                          <el-icon><Select /></el-icon>
                        </span>
                        {{ item.name }}
                      </p>
                    </li>
                  </ul>
                </el-scrollbar>
              </div>
            </el-tab-pane>
            <el-tab-pane
              v-if="(userEnable || groupEnable) && requestEnable"
              label="群组"
              name="group"
            >
              <el-input
                v-model="keyword"
                clearable
                placeholder="请输入关键词搜索"
                :prefix-icon="Search"
                @input="searchUserHandle"
                class="search-input"
              ></el-input>
              <div v-if="publicLoading" class="tree-loading-back" />
              <div class="user-choose">
                <el-scrollbar class="user-choose-right" style="padding-bottom: 10px; height: 100%">
                  <ul class="user-list-box userlist-box-tool">
                    <li
                      v-for="(item, index) in groupList"
                      :key="'check-user-' + index"
                      :class="{ 'active-li': userBySearch == item.id }"
                      @click="handleClickNode(item, 'group')"
                    >
                      <p>
                        <span
                          v-if="groupEnable"
                          :class="{
                            'check-icon': true,
                            'check-icon-multiple': !isRadio,
                            checked: checkDataIds.indexOf(item.id) > -1,
                          }"
                          @click.stop="handleClickNode(item, 'group', 'check')"
                        >
                          <el-icon><Select /></el-icon>
                        </span>
                        {{ item.name }}
                      </p>
                    </li>
                  </ul>
                </el-scrollbar>
              </div>
            </el-tab-pane>

            <!-- 用户列表 -->
            <div
              v-if="userEnable"
              :class="{
                'user-list-page': true,
                'user-list-page-filter': userEnable && activeName != 'user',
                'has-condition': userBySearch,
              }"
            >
              <div v-if="userBySearch" class="el-checkbox-group filter-condition">
                <span v-if="isRadio || userList.length == 0" class="text">{{
                  userBySearchLabel
                }}</span>
                <el-checkbox
                  v-if="!isRadio && userList.length > 0"
                  v-model="checkAll"
                  :indeterminate="isIndeterminate"
                  @change="handleCheckAllChange"
                  >{{ userBySearchLabel }}</el-checkbox
                >
              </div>
              <el-input
                v-model="keyword"
                @input="searchUserHandle"
                clearable
                placeholder="请输入姓名或手机号"
                :prefix-icon="Search"
                class="search-input"
              ></el-input>
              <div class="user-choose">
                <el-scrollbar class="user-choose-right">
                  <ul v-if="userList.length > 0" class="user-list-box userlist-box-tool">
                    <li
                      v-for="(item, index) in userList"
                      :key="'check-user-' + index"
                      @click="handleClickNode(item, 'user')"
                    >
                      <p>
                        <span
                          :class="{
                            'check-icon': true,
                            'check-icon-multiple': !isRadio,
                            checked: checkDataIds.indexOf(item.id) > -1,
                          }"
                        >
                          <el-icon><Select /></el-icon>
                        </span>
                        <img v-if="item.headImg" :src="item.headImg" alt="" />
                        {{ item.realName || item.accountName }}
                      </p>
                    </li>
                  </ul>
                  <el-empty
                    v-else
                    style="height: 100%"
                    description="暂无数据"
                  ></el-empty>
                </el-scrollbar>
                <div class="page-bar">
                  <div class="el-pagination" style="display: flex; align-items: center">
                    <el-icon
                      class="page-icon"
                      :style="page.current === 1 ? 'cursor: no-drop;' : ''"
                      @click="lastPage"
                      ><ArrowLeftBold
                    /></el-icon>
                    <el-input-number v-model="page.current" :controls="false"></el-input-number>
                    <span class="split-line">/</span>
                    <span class="total-page">{{ getAllPageNum() }}</span>
                    <el-icon
                      class="page-icon"
                      :style="page.current === getAllPageNum() ? 'cursor: no-drop;' : ''"
                      @click="nextPage"
                      ><ArrowRightBold
                    /></el-icon>
                  </div>
                </div>
              </div>
            </div>
          </el-tabs>
        </div>
        <div v-if="!isRadio" class="right">
          <div v-if="selectedLoading" class="tree-loading-back" />
          <div class="right-header">
            <span>已选({{ checkList.length }})</span>
            <span class="text-button" @click="handleClear">清空</span>
          </div>
          <el-scrollbar class="right-list">
            <ul class="user-list-box">
              <li v-for="(item, index) in checkList" :key="'check-user-' + index">
                <p>
                  <img v-if="item.headImg" :src="item.headImg" alt="" />
                  <span class="name-text"
                    >{{ isSingleTab && item.typeName ? `(${item.typeName}) ` : ''
                    }}{{ item.name }}</span
                  >
                </p>
                <p>
                  <el-icon v-if="!disabledUserIds.includes(item.id)" @click="delCheck(item, index)"
                    ><CircleCloseFilled
                  /></el-icon>
                </p>
              </li>
            </ul>
          </el-scrollbar>
        </div>
      </div>
    </div>
    <template #footer>
      <div class="custom-dialog-footer custom-button">
        <el-button @click="cancel">取消</el-button>
        <el-button type="primary" :disabled="!isFinish" @click="submit">确定</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<style lang="scss">
.el-overlay {
  .user-info-list-dialog {
    .el-dialog__body {
      height: calc(60vh - 48px);
    }
  }
}
</style>
<style lang="scss" scoped>
.custom-dialog-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--jvs-border-color);
  margin-bottom: 16px;
  .title {
    font-size: 16px;
    font-weight: bold;
    color: var(--jvs-text-color);
  }
  .close-icon {
    cursor: pointer;
    font-size: 18px;
    color: #999;
    &:hover {
      color: var(--jvs-text-color);
    }
  }
}
.user-info-list-container {
  height: 100%;
  :deep(.el-tabs) {
    width: 100%;
    height: 100%;
    .el-tabs__header {
      margin-bottom: 16px;
      .el-tabs__nav-wrap {
        padding: 0 32px;
        .el-tabs__active-bar {
          height: 3px;
          background: #409eff;
          border-radius: 2px 0px 2px 0px;
        }
        .el-tabs__item {
          height: 41px;
          font-weight: 400;
          font-size: 14px;
          color: var(--jvs-placeholder-color);
          padding: 0 16px;
          &.is-active {
            font-weight: 700;
            color: #409eff;
          }
        }
        .el-tabs__item:nth-child(2) {
          padding-left: 0;
        }
        .el-tabs__item:last-child {
          padding-right: 0;
        }
        &::after {
          background: var(--jvs-border-color);
          height: 1px;
        }
      }
    }
    .el-tabs__content {
      height: calc(100% - 56px);
      overflow: hidden;
      display: flex;
      .el-tab-pane {
        width: 100%;
        height: 100%;
      }
    }
    .user-list-page {
      width: 100%;
      height: 100%;
      .filter-condition {
        display: none;
      }
      &.user-list-page-filter {
        border-left: 1px solid var(--jvs-border-color);
        .filter-condition {
          display: flex;
          align-items: center;
          margin: 0 24px;
          width: calc(100% - 64px);
          height: 32px;
          font-weight: 400;
          font-size: 14px;
          color: var(--jvs-text-color);
          box-sizing: border-box;
          .text {
            display: block;
            width: 100%;
            height: 100%;
            line-height: normal;
          }
        }
      }
    }
  }
  .user-info-list {
    height: calc(100% - 60px);
    display: flex;
    .user-list-box {
      li {
        display: flex;
        justify-content: space-between;
        align-items: center;
        height: 36px;
        padding: 6px 10px;
        border-radius: 6px;
        box-sizing: border-box;
        overflow: hidden;
        p {
          font-weight: 400;
          font-size: 14px;
          color: var(--jvs-text-color);
          display: flex;
          align-items: center;
          margin: 0;
          img {
            margin-right: 12px;
            display: block;
            width: 24px;
            height: 24px;
            min-width: 24px;
            border-radius: 4px;
            overflow: hidden;
          }
          .name-text {
            width: calc(100% - 36px);
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: pre;
          }
          i {
            font-size: 16px;
            cursor: pointer;
            color: #c2c5cf;
          }
        }
        P:nth-of-type(1) {
          flex: 1;
          overflow: hidden;
        }
      }
      li:hover {
        background: var(--jvs-background);
      }
    }
    .userlist-box-tool {
      li {
        cursor: pointer;
      }
    }
    .left {
      flex: 2;
      height: 100%;
      overflow: hidden;
      box-sizing: border-box;
    }
    .right {
      height: 100%;
      flex: 1;
      border-left: 1px solid var(--jvs-border-color);
      box-sizing: border-box;
      overflow: hidden;
      .right-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        height: 40px;
        padding: 0 24px;
        box-sizing: border-box;
        font-weight: 400;
        font-size: 14px;
        color: #494f6a;
        .text-button {
          color: #409eff;
          cursor: pointer;
        }
      }
      .right-list {
        height: calc(100% - 40px);
        .user-list-box {
          margin: 0;
          padding: 5px 14px;
        }
      }
    }
    :deep(.single-left) {
      .el-tabs__header {
        .el-tabs__nav-scroll {
          display: none;
        }
      }
    }
    :deep(.user-filter-tab) {
      .el-tabs__header {
        margin-bottom: 0;
      }
      .el-tabs__content {
        .el-tab-pane,
        .user-list-page {
          width: 50%;
          padding-top: 16px;
          box-sizing: border-box;
        }
        .search-input {
          display: none;
        }
        .el-tab-pane {
          .user-choose {
            margin-top: 0;
            height: 100%;
            .user-choose-right {
              padding: 0 14px;
              &.dept {
                padding: 0 8px;
              }
              .check-icon {
                display: none;
              }
            }
          }
        }
        .user-list-page {
          .user-choose {
            margin-top: 0;
            height: 100%;
            .user-choose-right {
              padding: 0 14px;
            }
          }
        }
        .has-condition {
          .user-choose {
            height: calc(100% - 32px);
          }
        }
      }
    }
    .multi-left-hasuser {
      .el-tabs__content {
        .el-tab-pane,
        .user-list-page {
          .user-choose {
            .user-choose-right {
              .check-icon {
                display: flex;
              }
            }
          }
        }
      }
    }
  }
  :deep(.search-input) {
    margin: 0 32px;
    width: calc(100% - 64px);
    height: 32px;
    font-weight: 400;
    font-size: 14px;
    color: var(--jvs-placeholder-color);
    box-sizing: border-box;
    .el-input__wrapper {
      box-shadow: none;
      background: var(--jvs-background);
      padding: 0;
      padding-right: 12px;
      .el-input__prefix {
        position: relative;
        width: 40px;
        display: flex;
        align-items: center;
        justify-content: center;
        .el-icon {
          margin-right: 0;
        }
        &::after {
          content: '';
          display: block;
          width: 1px;
          height: 14px;
          background: #d7d8db;
          position: absolute;
          top: 9px;
          right: 0;
        }
      }
      .el-input__inner {
        margin-left: 12px;
      }
    }
  }
  .user-choose {
    margin-top: 10px;
    height: calc(100% - 42px);
    .check-icon {
      display: inline-block;
      width: 16px;
      height: 16px;
      border: 1px solid #c2c5cf;
      border-radius: 50%;
      box-sizing: border-box;
      margin-right: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
      &.check-icon-multiple {
        border-radius: 4px;
      }
      .el-icon {
        display: none;
        color: #fff;
        font-size: 12px;
        margin-top: 1px;
      }
      &.checked {
        background: #409eff;
        border-color: #409eff;
        .el-icon {
          display: block;
        }
      }
    }
    :deep(.user-choose-right) {
      width: 100%;
      height: calc(100% - 40px);
      padding: 0 32px;
      box-sizing: border-box;
      .el-scrollbar__view {
        height: 100%;
      }
    }
    .user-list-box {
      height: 100%;
      padding: 0;
      margin: 0;
      box-sizing: border-box;
      .active-li {
        background: #ddeaff;
        border-radius: 4px;
        p {
          color: #409eff;
        }
      }
    }
    .page-bar {
      height: 40px;
      box-sizing: border-box;
      border-top: 1px solid var(--jvs-border-color);
      display: flex;
      align-items: center;
      justify-content: flex-end;
      .el-pagination {
        margin-right: 32px;
        display: flex;
        align-items: center;
        .page-icon {
          font-size: 12px;
          color: #575e73;
          margin: 0 10px;
          cursor: pointer;
          &:nth-last-of-type(1) {
            margin-right: 0;
          }
        }
        .split-line {
          display: block;
          width: 12px;
          text-align: center;
          line-height: 12px;
          margin: 0 10px;
        }
        .total-page {
          margin-right: 3px;
        }
        :deep(.el-input-number) {
          width: 32px;
          height: 20px;
          .el-input__wrapper {
            padding: 0;
            box-shadow: none;
            background: var(--jvs-background);
          }
        }
      }
    }
  }
  :deep(.el-tree-node) {
    .custom-tree-node {
      display: flex;
      align-items: center;
    }
    > .el-tree-node__content:hover {
      background-color: #ddeaff;
      border-radius: 4px;
    }
    &.is-current {
      font-weight: 400;
      font-size: 14px;
      > .el-tree-node__content {
        background: #ddeaff;
        border-radius: 4px;
        color: #409eff;
      }
    }
  }
  .tree-loading-back {
    position: absolute;
    width: 100%;
    height: 100%;
    top: 0;
    left: 0;
    box-sizing: border-box;
    background-color: rgba(255, 255, 255, 0.8);
    background-image: url('/loading.gif');
    background-repeat: no-repeat;
    background-position: center;
  }
}
</style>
