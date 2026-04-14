<template>
  <div :class="{ collapsed: isCollapsed }" class="console-shell">
    <aside class="sidebar glass-panel">
      <div class="sidebar-brand" @click="handleLogoClick">
        <div class="brand-mark">
          <div class="brand-mark-core">
            <el-icon><Monitor /></el-icon>
          </div>
        </div>
        <transition name="fade-slide">
          <div v-if="!isCollapsed" class="brand-copy">
            <span class="brand-kicker">MCP DevOps</span>
            <strong>Command Center</strong>
          </div>
        </transition>
      </div>

      <div v-if="!isCollapsed" class="sidebar-summary">
        <span class="summary-label">当前工作区</span>
        <strong>{{ selectedInstanceName || '等待选择实例' }}</strong>
        <span class="summary-meta">{{ sidebarMenus.length }} 个一级模块已加载</span>
      </div>

      <el-scrollbar class="sidebar-scroll">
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

      <div class="sidebar-footer">
        <button class="sidebar-toggle" type="button" @click="toggleCollapse">
          <el-icon><Fold v-if="!isCollapsed" /><Expand v-else /></el-icon>
          <span v-if="!isCollapsed">收起导航</span>
        </button>
      </div>
    </aside>

    <main class="console-main">
      <header class="topbar glass-panel">
        <div class="topbar-left">
          <div class="route-copy">
            <span class="section-kicker">Observability Layer</span>
            <h1>{{ currentTitle }}</h1>
            <p>{{ currentSubtitle }}</p>
          </div>

          <el-dropdown placement="bottom-start" trigger="click" @visible-change="handleDropdownVisible">
            <button class="instance-trigger" type="button">
              <span :style="{ background: `${getTypeColor(getSelectedInstanceType())}18`, color: getTypeColor(getSelectedInstanceType()) }" class="trigger-badge">
                <el-icon><component :is="getTypeIcon(getSelectedInstanceType())" /></el-icon>
              </span>
              <span class="trigger-copy">
                <small>活动实例</small>
                <strong>{{ selectedInstanceName || '选择连接目标' }}</strong>
              </span>
              <el-icon class="trigger-arrow"><ArrowDown /></el-icon>
            </button>

            <template #dropdown>
              <el-dropdown-menu class="instance-menu">
                <div class="instance-panel">
                  <div class="instance-panel-head">
                    <div>
                      <div class="section-kicker">Instance Matrix</div>
                      <h3>实例总览</h3>
                    </div>
                    <div class="instance-head-actions">
                      <el-button size="small" @click="handleRefreshInstances">
                        <el-icon><Refresh /></el-icon>
                        刷新
                      </el-button>
                      <el-button size="small" type="primary" @click="handleAddInstance">
                        <el-icon><Plus /></el-icon>
                        新增
                      </el-button>
                    </div>
                  </div>

                  <div class="instance-filters">
                    <el-input v-model="searchQuery" clearable placeholder="搜索实例或地址">
                      <template #prefix>
                        <el-icon><Search /></el-icon>
                      </template>
                    </el-input>
                    <el-select v-model="typeFilter" clearable placeholder="实例类型">
                      <el-option v-for="item in instanceTypes" :key="item.id" :label="item.type_name" :value="item.type_name" />
                    </el-select>
                    <el-select v-model="statusFilter" clearable placeholder="状态">
                      <el-option label="在线" value="active" />
                      <el-option label="在线" value="online" />
                      <el-option label="离线" value="offline" />
                      <el-option label="停用" value="inactive" />
                      <el-option label="异常" value="error" />
                    </el-select>
                  </div>

                  <div class="instance-list">
                    <button
                      v-for="instance in filteredInstanceList"
                      :key="instance.id"
                      :class="{ selected: selectedInstance === instance.id }"
                      class="instance-row"
                      type="button"
                      @click="selectInstance(instance.id)"
                    >
                      <div class="instance-row-main">
                        <span :style="{ background: `${getTypeColor(instance.instance_type)}16`, color: getTypeColor(instance.instance_type) }" class="instance-icon">
                          <el-icon><component :is="getTypeIcon(instance.instance_type)" /></el-icon>
                        </span>
                        <div class="instance-copy">
                          <strong>{{ instance.name }}</strong>
                          <span>{{ instance.address }}</span>
                        </div>
                      </div>
                      <el-tag :type="getStatusType(instance.status)" effect="plain">
                        {{ getStatusLabel(instance.status) }}
                      </el-tag>
                    </button>
                    <el-empty v-if="!filteredInstanceList.length" description="没有匹配的实例" />
                  </div>
                </div>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>

        <div class="topbar-right">
          <div class="status-chip">
            <span class="status-dot online"></span>
            <span>MCP Link Active</span>
          </div>

          <button class="icon-action" type="button" @click="toggleTheme">
            <el-icon><Sunny v-if="isDark" /><Moon v-else /></el-icon>
          </button>

          <el-badge :max="99" :value="3">
            <button class="icon-action" type="button">
              <el-icon><Bell /></el-icon>
            </button>
          </el-badge>

          <el-dropdown trigger="click" @command="handleUserCommand">
            <button class="user-trigger" type="button">
              <el-avatar :size="36" :src="permStore.userInfo?.avatar || defaultAvatar" />
              <span class="user-copy">
                <strong>{{ permStore.userInfo?.nickname || permStore.userInfo?.username || 'Admin' }}</strong>
                <small>{{ permStore.roles?.join(' / ') || 'Platform Operator' }}</small>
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

      <div class="console-content">
        <router-view v-slot="{ Component }">
          <transition mode="out-in" name="view-fade">
            <component :is="Component" :key="route.fullPath" />
          </transition>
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
  Bell,
  Box,
  CaretBottom,
  DataLine,
  DocumentCopy,
  Expand,
  Fold,
  Monitor,
  Moon,
  Plus,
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
const statusFilter = ref('')

const sidebarMenus = computed(() => permStore.menuTree || [])

const currentTitle = computed(() => {
  const map = {
    '/': 'Control Overview',
    '/monitor/rca': 'Root Cause Analysis'
  }
  return map[route.path] || route.meta?.title || 'DevOps Console'
})

const currentSubtitle = computed(() => {
  const map = {
    '/': '统一查看实例、链路状态与调度结果。',
    '/monitor/rca': '围绕事件、链路与智能分析聚焦故障处理。'
  }
  return map[route.path] || '围绕 MCP、集群与流水线建立统一控制视图。'
})

const selectedInstanceName = computed(() => {
  if (!selectedInstance.value) return ''
  const item = instanceList.value.find((entry) => entry.id === selectedInstance.value)
  return item?.name || ''
})

const filteredInstanceList = computed(() => {
  let list = [...instanceList.value]

  if (searchQuery.value) {
    const keyword = searchQuery.value.toLowerCase()
    list = list.filter((item) =>
      item.name?.toLowerCase().includes(keyword) || item.address?.toLowerCase().includes(keyword)
    )
  }

  if (typeFilter.value) {
    list = list.filter((item) => item.instance_type === typeFilter.value)
  }

  if (statusFilter.value) {
    list = list.filter((item) => item.status === statusFilter.value)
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

const handleLogoClick = () => {
  router.push('/')
}

const handleUserCommand = (command) => {
  if (command === 'profile') {
    ElMessage.info('个人中心正在建设中')
    return
  }

  if (command === 'logout') {
    localStorage.removeItem('access_token')
    localStorage.removeItem('refresh_token')
    permStore.reset()
    ElMessage.success('已退出登录')
    window.location.href = '/login'
  }
}

const handleAddInstance = () => {
  router.push('/es/instances/add')
}

const handleRefreshInstances = async () => {
  await Promise.all([fetchInstances(), fetchInstanceTypes()])
  ElMessage.success('实例列表已刷新')
}

const handleDropdownVisible = (visible) => {
  if (visible) {
    Promise.all([fetchInstances(), fetchInstanceTypes()])
  }
}

const selectInstance = (instanceId) => {
  selectedInstance.value = instanceId
  const item = instanceList.value.find((entry) => entry.id === instanceId)

  if (item) {
    setSelectedInstance(item)
    ElMessage.success(`当前实例已切换为 ${item.name}`)
  }
}

const fetchInstances = async () => {
  try {
    const response = await getInstanceList({ page: 1, page_size: 100 })
    const list = response.data?.list?.data || []
    instanceList.value = list

    if (!selectedInstance.value && list.length) {
      const preferType = route.path.startsWith('/es')
        ? 'elasticsearch'
        : route.path.startsWith('/k8s')
          ? 'kubernetes'
          : null

      const preferred =
        list.find((item) => item.instance_type === preferType) ||
        list.find((item) => ['elasticsearch', 'kubernetes'].includes(item.instance_type)) ||
        list[0]

      selectedInstance.value = preferred.id
      setSelectedInstance(preferred)
    }
  } catch (error) {
    console.error('获取实例列表失败:', error)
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

const getTypeIcon = (type) => {
  const iconMap = {
    elasticsearch: Monitor,
    kubernetes: Box,
    kibana: DataLine,
    logstash: DocumentCopy,
    filebeat: DocumentCopy,
    metricbeat: DocumentCopy,
    apm: WarningFilled
  }
  return iconMap[type] || Monitor
}

const getTypeColor = (type) => {
  const colorMap = {
    elasticsearch: '#0f8cff',
    kubernetes: '#3b82f6',
    kibana: '#00bfa5',
    logstash: '#f59e0b',
    filebeat: '#14b8a6',
    metricbeat: '#22c55e',
    apm: '#ef4444'
  }
  return colorMap[type] || '#64748b'
}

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
.console-shell {
  display: flex;
  min-height: 100vh;
  width: 100%;
  max-width: 100%;
  padding: 18px;
  gap: 18px;
  box-sizing: border-box;
  overflow-x: hidden;
}

.sidebar {
  width: 290px;
  flex-shrink: 0;
  border-radius: 28px;
  padding: 18px 14px 14px;
  display: flex;
  flex-direction: column;
  background:
    linear-gradient(180deg, rgba(8, 18, 33, 0.96), rgba(10, 24, 41, 0.9)),
    radial-gradient(circle at top, rgba(62, 216, 255, 0.12), transparent 40%);
  color: var(--text-inverse);
  box-shadow: var(--shadow-glow);
}

.collapsed .sidebar {
  width: 90px;
}

.sidebar-brand {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 10px 12px 18px;
  cursor: pointer;
}

.brand-mark {
  position: relative;
  width: 44px;
  height: 44px;
  border-radius: 16px;
  background: linear-gradient(135deg, rgba(62, 216, 255, 0.18), rgba(15, 140, 255, 0.38));
  display: grid;
  place-items: center;
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.08);
}

.brand-mark-core {
  width: 32px;
  height: 32px;
  border-radius: 12px;
  display: grid;
  place-items: center;
  background: linear-gradient(135deg, var(--accent-cyan), var(--primary-color));
  color: #06101d;
  font-size: 18px;
}

.brand-copy {
  display: flex;
  flex-direction: column;
}

.brand-kicker {
  font-size: 11px;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: rgba(255, 255, 255, 0.52);
}

.brand-copy strong {
  font-family: var(--font-display);
  font-size: 20px;
  color: #f8fbff;
  letter-spacing: 0.03em;
}

.sidebar-summary {
  margin: 8px 6px 16px;
  padding: 16px;
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.08);
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.summary-label,
.summary-meta {
  color: rgba(255, 255, 255, 0.55);
  font-size: 12px;
}

.sidebar-summary strong {
  color: #f6fbff;
  font-size: 15px;
}

.sidebar-scroll {
  flex: 1;
}

.sidebar-menu {
  background: transparent;
  border: none;
}

:deep(.sidebar-menu .el-menu-item),
:deep(.sidebar-menu .el-sub-menu__title) {
  height: 48px;
  line-height: 48px;
  margin: 4px 8px;
  border-radius: 14px;
  color: rgba(229, 239, 251, 0.76);
  background: transparent;
}

:deep(.sidebar-menu .el-menu-item:hover),
:deep(.sidebar-menu .el-sub-menu__title:hover) {
  color: #fff;
  background: rgba(255, 255, 255, 0.08);
}

:deep(.sidebar-menu .el-menu-item.is-active) {
  color: #fff;
  background: linear-gradient(135deg, rgba(15, 140, 255, 0.28), rgba(62, 216, 255, 0.12));
  box-shadow: inset 0 0 0 1px rgba(62, 216, 255, 0.15);
}

:deep(.sidebar-menu .el-menu--inline) {
  background: transparent;
}

:deep(.sidebar-menu .el-sub-menu .el-menu) {
  background: transparent !important;
}

:deep(.sidebar-menu .el-menu--inline .el-menu-item) {
  background: transparent !important;
  color: rgba(229, 239, 251, 0.76) !important;
}

:deep(.sidebar-menu .el-menu--inline .el-menu-item:hover) {
  color: #fff !important;
  background: rgba(255, 255, 255, 0.08) !important;
}

:deep(.sidebar-menu .el-menu--inline .el-menu-item.is-active) {
  color: #fff !important;
  background: linear-gradient(135deg, rgba(15, 140, 255, 0.28), rgba(62, 216, 255, 0.12)) !important;
  box-shadow: inset 0 0 0 1px rgba(62, 216, 255, 0.15);
}

:deep(.sidebar-menu .el-menu-item.is-disabled),
:deep(.sidebar-menu .el-sub-menu__title.is-disabled) {
  background: transparent !important;
  color: rgba(229, 239, 251, 0.35) !important;
}

.sidebar-footer {
  padding: 12px 8px 4px;
}

.sidebar-toggle {
  width: 100%;
  border: none;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  border-radius: 16px;
  padding: 12px;
  background: rgba(255, 255, 255, 0.06);
  color: #edf6ff;
  cursor: pointer;
}

.console-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.topbar {
  min-height: 88px;
  padding: 18px 24px;
  border-radius: 28px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
}

.topbar-left,
.topbar-right {
  display: flex;
  align-items: center;
  gap: 16px;
}

.route-copy h1 {
  font-family: var(--font-display);
  font-size: 28px;
  color: var(--text-title);
}

.route-copy p {
  color: var(--text-sub);
  font-size: 14px;
  margin-top: 4px;
}

.instance-trigger,
.user-trigger,
.icon-action {
  border: none;
  cursor: pointer;
}

.instance-trigger {
  min-width: 250px;
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 12px 16px;
  border-radius: 20px;
  background: var(--bg-elevated);
  box-shadow: inset 0 0 0 1px var(--border-soft);
}

.trigger-badge,
.instance-icon {
  width: 40px;
  height: 40px;
  border-radius: 14px;
  display: grid;
  place-items: center;
}

.trigger-copy,
.user-copy,
.instance-copy {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
}

.trigger-copy small,
.user-copy small,
.instance-copy span {
  color: var(--text-sub);
  font-size: 12px;
}

.trigger-copy strong,
.instance-copy strong {
  color: var(--text-title);
  font-size: 14px;
}

.trigger-arrow {
  margin-left: auto;
  color: var(--text-faint);
}

.status-chip {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 10px 14px;
  border-radius: 999px;
  background: rgba(23, 178, 106, 0.1);
  color: #0f8f58;
  font-weight: 600;
}

.status-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: currentColor;
  box-shadow: 0 0 0 6px rgba(23, 178, 106, 0.12);
}

.icon-action {
  width: 42px;
  height: 42px;
  border-radius: 14px;
  display: grid;
  place-items: center;
  background: var(--bg-elevated);
  color: var(--text-main);
  box-shadow: inset 0 0 0 1px var(--border-soft);
}

.user-trigger {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 10px 8px 8px;
  border-radius: 18px;
  background: var(--bg-elevated);
  box-shadow: inset 0 0 0 1px var(--border-soft);
}

.user-copy strong {
  color: var(--text-title);
  font-size: 14px;
}

.console-content {
  flex: 1;
  min-height: 0;
  overflow: auto;
  padding-right: 4px;
}

.instance-panel {
  width: min(540px, 76vw);
  padding: 18px;
}

.instance-panel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 16px;
}

.instance-panel-head h3 {
  font-size: 20px;
  color: var(--text-title);
}

.instance-head-actions,
.instance-filters {
  display: flex;
  gap: 10px;
}

.instance-filters {
  margin-bottom: 14px;
}

.instance-list {
  max-height: 420px;
  overflow: auto;
  display: grid;
  gap: 10px;
}

.instance-row {
  width: 100%;
  border: none;
  padding: 14px;
  border-radius: 18px;
  background: var(--bg-panel-muted);
  display: flex;
  align-items: center;
  justify-content: space-between;
  cursor: pointer;
  transition: transform var(--transition-fast), box-shadow var(--transition-fast);
}

.instance-row:hover,
.instance-row.selected {
  transform: translateY(-1px);
  box-shadow: var(--shadow-sm);
}

.instance-row.selected {
  box-shadow: inset 0 0 0 1px rgba(15, 140, 255, 0.24), var(--shadow-sm);
}

.instance-row-main {
  display: flex;
  align-items: center;
  gap: 12px;
}

.fade-slide-enter-active,
.fade-slide-leave-active,
.view-fade-enter-active,
.view-fade-leave-active {
  transition: all 0.24s ease;
}

.fade-slide-enter-from,
.fade-slide-leave-to,
.view-fade-enter-from,
.view-fade-leave-to {
  opacity: 0;
  transform: translateY(8px);
}

@media (max-width: 1200px) {
  .console-shell {
    padding: 12px;
  }

  .topbar {
    flex-direction: column;
    align-items: stretch;
  }

  .topbar-left,
  .topbar-right {
    justify-content: space-between;
    flex-wrap: wrap;
  }
}

@media (max-width: 900px) {
  .console-shell {
    flex-direction: column;
  }

  .sidebar,
  .collapsed .sidebar {
    width: 100%;
  }

  .instance-trigger {
    min-width: 0;
    width: 100%;
  }
}
</style>
