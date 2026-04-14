<template>
  <div :class="{ collapsed: isCollapsed }" class="layout-shell">
    <aside class="layout-sidebar">
      <div class="sidebar-brand" @click="router.push('/')">
        <div class="brand-logo">
          <el-icon><Monitor /></el-icon>
        </div>
        <div v-if="!isCollapsed" class="brand-copy">
          <strong>DevOps Console</strong>
          <span>Cloud-Native Operations</span>
        </div>
      </div>

      <div v-if="!isCollapsed" class="sidebar-brief">
        <div class="brief-row">
          <span>当前实例</span>
          <strong>{{ selectedInstanceName || '未选择' }}</strong>
        </div>
        <div class="brief-row muted">
          <span>模块数</span>
          <strong>{{ sidebarMenus.length }}</strong>
        </div>
      </div>

      <el-scrollbar class="menu-scroll">
        <el-menu
          :collapse="isCollapsed"
          :collapse-transition="false"
          :default-active="$route.path"
          class="sidebar-menu"
          router
          unique-opened
        >
          <template v-for="item in sidebarMenus" :key="item.id">
            <el-sub-menu v-if="item.children && item.children.length" :index="String(item.id)">
              <template #title>
                <el-icon><component :is="item.icon || 'Grid'" /></el-icon>
                <span>{{ item.name }}</span>
              </template>

              <template v-for="sub in item.children" :key="sub.id">
                <el-sub-menu v-if="sub.children && sub.children.length" :index="String(sub.id)">
                  <template #title>
                    <el-icon><component :is="sub.icon || 'Menu'" /></el-icon>
                    <span>{{ sub.name }}</span>
                  </template>
                  <el-menu-item v-for="leaf in sub.children" :key="leaf.id" :index="leaf.path">
                    <el-icon><component :is="leaf.icon || 'Link'" /></el-icon>
                    <span>{{ leaf.name }}</span>
                  </el-menu-item>
                </el-sub-menu>

                <el-menu-item v-else :index="sub.path">
                  <el-icon><component :is="sub.icon || 'Link'" /></el-icon>
                  <span>{{ sub.name }}</span>
                </el-menu-item>
              </template>
            </el-sub-menu>

            <el-menu-item v-else :index="item.path">
              <el-icon><component :is="item.icon || 'Grid'" /></el-icon>
              <span>{{ item.name }}</span>
            </el-menu-item>
          </template>
        </el-menu>
      </el-scrollbar>

      <button class="collapse-btn" type="button" @click="toggleCollapse">
        <el-icon><Fold v-if="!isCollapsed" /><Expand v-else /></el-icon>
        <span v-if="!isCollapsed">收起</span>
      </button>
    </aside>

    <main class="layout-main">
      <header class="layout-header">
        <div class="header-copy">
          <span class="section-kicker">DevOps Platform</span>
          <h1>{{ pageTitle }}</h1>
          <p>{{ pageSubtitle }}</p>
        </div>

        <div class="header-actions">
          <el-dropdown placement="bottom-start" trigger="click" @visible-change="handleDropdownVisible">
            <button class="instance-switcher" type="button">
              <span :style="{ color: getTypeColor(getSelectedInstanceType()) }" class="instance-type-mark">
                <el-icon><component :is="getTypeIcon(getSelectedInstanceType())" /></el-icon>
              </span>
              <span class="instance-switcher-copy">
                <small>实例切换</small>
                <strong>{{ selectedInstanceName || '选择实例' }}</strong>
              </span>
              <el-icon class="arrow-icon"><ArrowDown /></el-icon>
            </button>

            <template #dropdown>
              <el-dropdown-menu class="instance-dropdown">
                <div class="dropdown-panel">
                  <div class="dropdown-header">
                    <div>
                      <strong>实例管理</strong>
                      <span>筛选并切换当前工作实例</span>
                    </div>
                    <div class="dropdown-header-actions">
                      <el-button size="small" @click="handleRefreshInstances">
                        <el-icon><Refresh /></el-icon>
                      </el-button>
                      <el-button size="small" type="primary" @click="router.push('/es/instances/add')">
                        新增
                      </el-button>
                    </div>
                  </div>

                  <div class="dropdown-filters">
                    <el-input v-model="searchQuery" clearable placeholder="搜索名称或地址">
                      <template #prefix>
                        <el-icon><Search /></el-icon>
                      </template>
                    </el-input>
                    <el-select v-model="typeFilter" clearable placeholder="类型">
                      <el-option v-for="type in instanceTypes" :key="type.id" :label="type.type_name" :value="type.type_name" />
                    </el-select>
                  </div>

                  <div class="dropdown-list">
                    <button
                      v-for="instance in filteredInstanceList"
                      :key="instance.id"
                      :class="{ selected: selectedInstance === instance.id }"
                      class="instance-row"
                      type="button"
                      @click="selectInstance(instance.id)"
                    >
                      <div class="instance-row-main">
                        <span :style="{ color: getTypeColor(instance.instance_type) }" class="instance-mini-icon">
                          <el-icon><component :is="getTypeIcon(instance.instance_type)" /></el-icon>
                        </span>
                        <div class="instance-row-copy">
                          <strong>{{ instance.name }}</strong>
                          <span>{{ instance.address }}</span>
                        </div>
                      </div>
                      <el-tag :type="getStatusType(instance.status)" effect="plain">{{ getStatusLabel(instance.status) }}</el-tag>
                    </button>
                    <el-empty v-if="!filteredInstanceList.length" description="暂无匹配实例" />
                  </div>
                </div>
              </el-dropdown-menu>
            </template>
          </el-dropdown>

          <button class="icon-btn" type="button" @click="toggleTheme">
            <el-icon><Sunny v-if="isDark" /><Moon v-else /></el-icon>
          </button>

          <el-dropdown trigger="click" @command="handleUserCommand">
            <button class="user-entry" type="button">
              <el-avatar :size="30" :src="permStore.userInfo?.avatar || defaultAvatar" />
              <span class="user-entry-copy">
                <strong>{{ permStore.userInfo?.nickname || permStore.userInfo?.username || 'Admin' }}</strong>
                <small>{{ permStore.roles?.join(' / ') || 'Operator' }}</small>
              </span>
              <el-icon><CaretBottom /></el-icon>
            </button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="profile">
                  <el-icon><User /></el-icon>
                  个人中心
                </el-dropdown-item>
                <el-dropdown-item command="logout" divided>
                  <el-icon><SwitchButton /></el-icon>
                  退出登录
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </header>

      <div class="layout-content">
        <router-view v-slot="{ Component }">
          <component :is="Component" :key="route.fullPath" />
        </router-view>
      </div>
    </main>
  </div>
</template>

<script setup>
import {computed, onMounted, ref} from 'vue'
import {useRoute, useRouter} from 'vue-router'
import {ElMessage} from 'element-plus'
import {getInstanceList, getInstanceTypes} from '@/api/instance.js'
import {getSelectedInstanceType, setSelectedInstance} from '@/stores/instanceStore.js'
import {usePermissionStore} from '@/stores/permissionStore.js'
import {
  ArrowDown,
  Box,
  CaretBottom,
  DataLine,
  DocumentCopy,
  Expand,
  Fold,
  Monitor,
  Moon,
  Refresh,
  Search,
  Sunny,
  SwitchButton,
  User,
  WarningFilled
} from '@element-plus/icons-vue'

const defaultAvatar = 'https://cube.elemecdn.com/0/88/03b0d39583f48206768a7534e55bcpng.png'
const route = useRoute()
const router = useRouter()
const permStore = usePermissionStore()

const isDark = ref(false)
const isCollapsed = ref(false)
const selectedInstance = ref('')
const instanceList = ref([])
const instanceTypes = ref([])
const searchQuery = ref('')
const typeFilter = ref('')

const sidebarMenus = computed(() => permStore.menuTree || [])

const pageTitle = computed(() => {
  const map = {
    '/': '平台总览',
    '/monitor/rca': '根因分析'
  }
  return map[route.path] || route.meta?.title || 'DevOps Console'
})

const pageSubtitle = computed(() => {
  const map = {
    '/': '围绕可观测、交付、调度和自愈建立统一控制界面。',
    '/monitor/rca': '聚焦异常事件、诊断建议与恢复决策。'
  }
  return map[route.path] || '以工程化方式统一运维入口与运行视图。'
})

const selectedInstanceName = computed(() => {
  const item = instanceList.value.find((entry) => entry.id === selectedInstance.value)
  return item?.name || ''
})

const filteredInstanceList = computed(() => {
  let list = [...instanceList.value]
  if (searchQuery.value) {
    const keyword = searchQuery.value.toLowerCase()
    list = list.filter((item) => item.name?.toLowerCase().includes(keyword) || item.address?.toLowerCase().includes(keyword))
  }
  if (typeFilter.value) {
    list = list.filter((item) => item.instance_type === typeFilter.value)
  }
  return list
})

const toggleCollapse = () => {
  isCollapsed.value = !isCollapsed.value
}

const toggleTheme = () => {
  isDark.value = !isDark.value
  document.documentElement.classList.toggle('dark', isDark.value)
  localStorage.setItem('theme', isDark.value ? 'dark' : 'light')
}

const handleUserCommand = (command) => {
  if (command === 'profile') {
    ElMessage.info('个人中心待完善')
    return
  }

  localStorage.removeItem('access_token')
  localStorage.removeItem('refresh_token')
  permStore.reset()
  window.location.href = '/login'
}

const selectInstance = (instanceId) => {
  selectedInstance.value = instanceId
  const item = instanceList.value.find((entry) => entry.id === instanceId)
  if (item) {
    setSelectedInstance(item)
    ElMessage.success(`已切换到 ${item.name}`)
  }
}

const fetchInstances = async () => {
  try {
    const response = await getInstanceList({ page: 1, page_size: 100 })
    const list = response.data?.list?.data || []
    instanceList.value = list

    if (!selectedInstance.value && list.length) {
      const preferred =
        list.find((item) => ['kubernetes', 'elasticsearch'].includes(item.instance_type)) ||
        list[0]
      selectedInstance.value = preferred.id
      setSelectedInstance(preferred)
    }
  } catch (error) {
    console.error('获取实例失败:', error)
  }
}

const fetchInstanceTypes = async () => {
  try {
    const response = await getInstanceTypes()
    instanceTypes.value = response.data?.instance_types || []
  } catch (error) {
    console.error('获取实例类型失败:', error)
  }
}

const handleRefreshInstances = async () => {
  await Promise.all([fetchInstances(), fetchInstanceTypes()])
}

const handleDropdownVisible = (visible) => {
  if (visible) {
    handleRefreshInstances()
  }
}

const getTypeIcon = (type) => ({
  elasticsearch: Monitor,
  kubernetes: Box,
  kibana: DataLine,
  logstash: DocumentCopy,
  filebeat: DocumentCopy,
  metricbeat: DocumentCopy,
  apm: WarningFilled
}[type] || Monitor)

const getTypeColor = (type) => ({
  elasticsearch: '#1f6feb',
  kubernetes: '#326ce5',
  kibana: '#17a37c',
  logstash: '#d98a1a',
  filebeat: '#14b8a6',
  metricbeat: '#1f6feb',
  apm: '#d94f5c'
}[type] || '#6b7d90')

const getStatusType = (status) => ({ active: 'success', online: 'success', offline: 'danger', inactive: 'info', error: 'danger' }[status] || 'info')
const getStatusLabel = (status) => ({ active: '在线', online: '在线', offline: '离线', inactive: '停用', error: '异常' }[status] || status)

onMounted(() => {
  const savedTheme = localStorage.getItem('theme')
  if (savedTheme === 'dark') {
    isDark.value = true
    document.documentElement.classList.add('dark')
  }
  fetchInstances()
  fetchInstanceTypes()
})
</script>

<style scoped>
.layout-shell {
  min-height: 100vh;
  width: 100%;
  max-width: 100%;
  display: flex;
  gap: 16px;
  padding: 16px;
  box-sizing: border-box;
  overflow-x: hidden;
}

.layout-sidebar {
  width: 248px;
  flex-shrink: 0;
  border-radius: 20px;
  background: var(--devops-bg-dark);
  color: #dbe7f4;
  padding: 14px 12px;
  display: flex;
  flex-direction: column;
}

.collapsed .layout-sidebar {
  width: 76px;
}

.sidebar-brand {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 8px 14px;
  cursor: pointer;
}

.brand-logo {
  width: 34px;
  height: 34px;
  border-radius: 10px;
  display: grid;
  place-items: center;
  background: rgba(255, 255, 255, 0.08);
  font-size: 16px;
}

.brand-copy strong {
  display: block;
  font-size: 15px;
  color: #f7fbff;
}

.brand-copy span {
  display: block;
  font-size: 12px;
  color: rgba(219, 231, 244, 0.66);
}

.sidebar-brief {
  border: 1px solid rgba(255, 255, 255, 0.08);
  background: rgba(255, 255, 255, 0.04);
  border-radius: 14px;
  padding: 12px;
  margin: 0 4px 12px;
}

.brief-row {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  font-size: 12px;
}

.brief-row strong {
  color: #fff;
  font-size: 12px;
}

.brief-row.muted {
  margin-top: 8px;
  color: rgba(219, 231, 244, 0.7);
}

.menu-scroll {
  flex: 1;
}

.sidebar-menu {
  border: none;
  background: transparent;
}

:deep(.sidebar-menu .el-menu-item),
:deep(.sidebar-menu .el-sub-menu__title) {
  height: 42px;
  line-height: 42px;
  margin: 3px 6px;
  border-radius: 10px;
  color: rgba(219, 231, 244, 0.76);
  background: transparent;
  font-size: 13px;
}

:deep(.sidebar-menu .el-menu-item [class*='el-icon']),
:deep(.sidebar-menu .el-sub-menu__title [class*='el-icon']) {
  font-size: 14px;
}

:deep(.sidebar-menu .el-menu-item:hover),
:deep(.sidebar-menu .el-sub-menu__title:hover) {
  color: #fff;
  background: rgba(255, 255, 255, 0.06);
}

:deep(.sidebar-menu .el-menu-item.is-active) {
  background: rgba(31, 111, 235, 0.22);
  color: #fff;
}

:deep(.sidebar-menu .el-menu--inline),
:deep(.sidebar-menu .el-sub-menu .el-menu) {
  background: transparent !important;
}

:deep(.sidebar-menu .el-menu--inline .el-menu-item) {
  background: transparent !important;
  color: rgba(219, 231, 244, 0.72) !important;
}

:deep(.sidebar-menu .el-menu--inline .el-menu-item:hover) {
  background: rgba(255, 255, 255, 0.06) !important;
  color: #fff !important;
}

:deep(.sidebar-menu .el-menu--inline .el-menu-item.is-active) {
  background: rgba(31, 111, 235, 0.22) !important;
  color: #fff !important;
}

:deep(.sidebar-menu .el-menu-item.is-disabled),
:deep(.sidebar-menu .el-sub-menu__title.is-disabled) {
  background: transparent !important;
  color: rgba(219, 231, 244, 0.35) !important;
}

.collapse-btn {
  margin: 12px 6px 2px;
  border: none;
  border-radius: 10px;
  padding: 10px 12px;
  background: rgba(255, 255, 255, 0.06);
  color: #e6f0fb;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  cursor: pointer;
}

.layout-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.layout-header {
  border-radius: 18px;
  background: var(--devops-bg-panel);
  border: 1px solid var(--devops-border);
  box-shadow: var(--devops-shadow-sm);
  padding: 16px 18px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.header-copy h1 {
  font-size: 24px;
  line-height: 1.15;
  color: var(--devops-text-title);
  margin-top: 4px;
}

.header-copy p {
  color: var(--devops-text-sub);
  font-size: 13px;
  margin-top: 6px;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}

.instance-switcher,
.icon-btn,
.user-entry {
  border: 1px solid var(--devops-border);
  background: var(--devops-bg-panel-strong);
  cursor: pointer;
}

.instance-switcher {
  min-width: 220px;
  border-radius: 12px;
  padding: 10px 12px;
  display: flex;
  align-items: center;
  gap: 10px;
}

.instance-type-mark,
.instance-mini-icon {
  width: 26px;
  height: 26px;
  display: grid;
  place-items: center;
  font-size: 14px;
}

.instance-switcher-copy,
.user-entry-copy,
.instance-row-copy {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
}

.instance-switcher-copy small,
.user-entry-copy small,
.instance-row-copy span {
  font-size: 11px;
  color: var(--devops-text-sub);
}

.instance-switcher-copy strong,
.instance-row-copy strong,
.user-entry-copy strong {
  font-size: 13px;
  color: var(--devops-text-title);
}

.arrow-icon {
  margin-left: auto;
  color: var(--devops-text-faint);
  font-size: 12px;
}

.icon-btn {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  display: grid;
  place-items: center;
  color: var(--devops-text-main);
}

.user-entry {
  border-radius: 12px;
  padding: 6px 10px 6px 6px;
  display: flex;
  align-items: center;
  gap: 8px;
}

.layout-content {
  flex: 1;
  min-height: 0;
  overflow: auto;
}

.dropdown-panel {
  width: min(500px, 72vw);
  padding: 16px;
}

.dropdown-header {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
}

.dropdown-header strong {
  display: block;
  font-size: 16px;
  color: var(--devops-text-title);
}

.dropdown-header span {
  display: block;
  margin-top: 4px;
  font-size: 12px;
  color: var(--devops-text-sub);
}

.dropdown-header-actions,
.dropdown-filters {
  display: flex;
  gap: 8px;
}

.dropdown-filters {
  margin-bottom: 12px;
}

.dropdown-list {
  display: grid;
  gap: 8px;
  max-height: 360px;
  overflow: auto;
}

.instance-row {
  width: 100%;
  border: 1px solid var(--devops-border);
  background: var(--devops-bg-soft);
  border-radius: 12px;
  padding: 10px 12px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  cursor: pointer;
}

.instance-row.selected {
  border-color: rgba(31, 111, 235, 0.34);
  background: rgba(31, 111, 235, 0.06);
}

.instance-row-main {
  display: flex;
  align-items: center;
  gap: 8px;
}

@media (max-width: 1100px) {
  .layout-shell {
    flex-direction: column;
  }

  .layout-sidebar,
  .collapsed .layout-sidebar {
    width: 100%;
  }

  .layout-header {
    flex-direction: column;
    align-items: stretch;
  }

  .header-actions {
    justify-content: space-between;
    flex-wrap: wrap;
  }
}
</style>
