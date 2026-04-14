<template>
  <div class="dashboard-page">
    <section class="hero-panel glass-panel">
      <div class="hero-copy">
        <span class="section-kicker">MCP Orchestration</span>
        <h2 class="section-title">统一指挥集群、流水线与实例连接状态</h2>
        <p class="section-subtitle">
          以控制中枢的方式展示 MCP DevOps 系统运行态，把实例健康度、测试节奏和类型分布收拢到一个可操作视角。
        </p>

        <div class="hero-actions">
          <el-button type="primary" @click="refreshData">
            <el-icon><Refresh /></el-icon>
            刷新总览
          </el-button>
          <div class="hero-note">
            <span class="pulse-dot"></span>
            数据来自当前实例与测试记录接口
          </div>
        </div>
      </div>

      <div class="hero-aside">
        <div class="signal-card">
          <span>今日测试节奏</span>
          <strong>{{ stats.todayTests || 0 }}</strong>
          <small>次连通性测试已记录</small>
        </div>
        <div class="signal-grid">
          <div class="signal-item">
            <span>在线率</span>
            <strong>{{ onlineRate }}%</strong>
          </div>
          <div class="signal-item">
            <span>异常数</span>
            <strong>{{ stats.errorInstances || 0 }}</strong>
          </div>
        </div>
      </div>
    </section>

    <section class="metrics-grid">
      <article v-for="card in statCards" :key="card.label" class="metric-card glass-panel">
        <div :style="{ background: card.background, color: card.color }" class="metric-icon">
          <el-icon><component :is="card.icon" /></el-icon>
        </div>
        <div class="metric-copy">
          <span>{{ card.label }}</span>
          <strong>{{ card.value }}</strong>
          <small>{{ card.tip }}</small>
        </div>
      </article>
    </section>

    <section class="dashboard-grid">
      <el-card class="chart-card">
        <template #header>
          <div class="card-head">
            <div>
              <span class="section-kicker">Topology Mix</span>
              <strong>实例类型分布</strong>
            </div>
            <span class="card-hint">自动聚合已接入的 MCP 目标类型</span>
          </div>
        </template>
        <div ref="typeChartRef" class="chart-container"></div>
      </el-card>

      <el-card class="timeline-card">
        <template #header>
          <div class="card-head">
            <div>
              <span class="section-kicker">Latest Checks</span>
              <strong>最近测试记录</strong>
            </div>
            <span class="card-hint">{{ recentTests.length }} 条结果</span>
          </div>
        </template>

        <div v-if="!recentTests.length" class="empty-wrap">
          <el-empty description="暂时没有测试记录" />
        </div>

        <div v-else class="test-list">
          <article v-for="test in recentTests" :key="test.id" class="test-row">
            <div :class="test.result" class="test-status">
              <el-icon v-if="test.result === 'success'"><CircleCheck /></el-icon>
              <el-icon v-else-if="test.result === 'warning'"><Warning /></el-icon>
              <el-icon v-else><CircleClose /></el-icon>
            </div>
            <div class="test-copy">
              <strong>{{ test.instanceName || '未知实例' }}</strong>
              <span>{{ formatTime(test.testedAt) }}</span>
            </div>
            <div class="test-value">
              <strong v-if="test.responseTime">{{ test.responseTime }}ms</strong>
              <span v-else>{{ test.errorMessage || '连接失败' }}</span>
            </div>
          </article>
        </div>
      </el-card>
    </section>

    <el-card class="fleet-card">
      <template #header>
        <div class="card-head">
          <div>
            <span class="section-kicker">Fleet Snapshot</span>
            <strong>实例状态概览</strong>
          </div>
          <span class="card-hint">展示最近接入的 6 个实例</span>
        </div>
      </template>

      <div v-if="!instances.length" class="empty-wrap">
        <el-empty description="暂无实例数据" />
      </div>

      <div v-else class="fleet-grid">
        <article v-for="instance in instances" :key="instance.id" class="fleet-item">
          <div class="fleet-top">
            <div>
              <strong>{{ instance.name || '未命名实例' }}</strong>
              <span>{{ instance.address || '未提供地址' }}</span>
            </div>
            <el-tag :type="getInstanceTagType(instance.status)" effect="plain">
              {{ getInstanceStatusLabel(instance.status) }}
            </el-tag>
          </div>
          <div class="fleet-bottom">
            <span>类型: {{ instance.instance_type || 'other' }}</span>
            <span>来源: MCP Registry</span>
          </div>
        </article>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import {computed, nextTick, onBeforeUnmount, onMounted, ref} from 'vue'
import {ElMessage} from 'element-plus'
import {CircleCheck, CircleClose, Monitor, Refresh, Timer, Warning} from '@element-plus/icons-vue'
import * as echarts from 'echarts'
import {getInstanceList, getTestHistory, getTodayTestStats} from '@/api/instance.js'

const stats = ref({
  totalInstances: 0,
  activeInstances: 0,
  errorInstances: 0,
  todayTests: 0
})

const recentTests = ref([])
const instances = ref([])
const typeChartRef = ref(null)
let typeChart = null

const onlineRate = computed(() => {
  if (!stats.value.totalInstances) return 0
  return Math.round((stats.value.activeInstances / stats.value.totalInstances) * 100)
})

const statCards = computed(() => [
  {
    label: '总实例数',
    value: stats.value.totalInstances || 0,
    tip: '纳入平台管理的连接目标',
    icon: Monitor,
    background: 'rgba(15, 140, 255, 0.12)',
    color: '#0f8cff'
  },
  {
    label: '在线实例',
    value: stats.value.activeInstances || 0,
    tip: '当前链路可用的实例',
    icon: CircleCheck,
    background: 'rgba(23, 178, 106, 0.12)',
    color: '#17b26a'
  },
  {
    label: '异常实例',
    value: stats.value.errorInstances || 0,
    tip: '需要排查的连接目标',
    icon: CircleClose,
    background: 'rgba(255, 93, 115, 0.12)',
    color: '#ff5d73'
  },
  {
    label: '今日测试',
    value: stats.value.todayTests || 0,
    tip: '累计连通性检测次数',
    icon: Timer,
    background: 'rgba(255, 159, 67, 0.12)',
    color: '#ff9f43'
  }
])

const formatTime = (timeStr) => {
  if (!timeStr) return '--'
  return new Date(timeStr).toLocaleString('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}

const initTypeChart = () => {
  if (!typeChartRef.value) return
  typeChart = echarts.init(typeChartRef.value)
  updateTypeChart([])
}

const refreshData = async () => {
  ElMessage.info('正在刷新仪表盘数据')
  try {
    await fetchDashboardData()
    ElMessage.success('仪表盘已更新')
  } catch (error) {
    ElMessage.error(`刷新失败: ${error.message}`)
  }
}

const fetchDashboardData = async () => {
  const response = await getInstanceList({ page: 1, page_size: 100 })
  const allInstances = response.data?.list?.data || []

  stats.value.totalInstances = allInstances.length
  stats.value.activeInstances = allInstances.filter((item) => ['active', 'online'].includes(item.status)).length
  stats.value.errorInstances = allInstances.filter((item) => item.status === 'error').length
  instances.value = allInstances.slice(0, 6)

  await fetchTodayTestsData()
  await fetchRecentTestsData(allInstances.slice(0, 6))
  updateTypeChart(allInstances)
}

const fetchTodayTestsData = async () => {
  try {
    const response = await getTodayTestStats()
    stats.value.todayTests = response.data?.total_tests || 0
  } catch (error) {
    console.warn('获取今日测试统计失败:', error)
    stats.value.todayTests = 0
  }
}

const fetchRecentTestsData = async (instancePool) => {
  try {
    const tasks = instancePool.map((instance) =>
      getTestHistory(instance.id, { page_size: 10 }).catch(() => ({ data: { test_list: [] } }))
    )

    const results = await Promise.all(tasks)
    const merged = []

    results.forEach((result, index) => {
      const list = result.data?.tests || result.data?.test_list || []
      list.forEach((test) => {
        merged.push({
          id: `${test.id}-${index}`,
          instanceName: test.instance?.name || instancePool[index]?.name || '未知实例',
          result:
            test.test_result === 'success'
              ? 'success'
              : test.test_result === 'timeout'
                ? 'warning'
                : 'error',
          responseTime: test.response_time || 0,
          errorMessage: test.error_message || '',
          testedAt: test.tested_at
        })
      })
    })

    merged.sort((a, b) => new Date(b.testedAt) - new Date(a.testedAt))
    recentTests.value = merged.slice(0, 8)
  } catch (error) {
    console.warn('获取测试记录失败:', error)
    recentTests.value = []
  }
}

const updateTypeChart = (allInstances) => {
  if (!typeChart) return

  const counts = {}
  const colors = {
    elasticsearch: '#0f8cff',
    kibana: '#17b26a',
    logstash: '#ff9f43',
    filebeat: '#2dd4bf',
    metricbeat: '#3ed8ff',
    apm: '#ff5d73',
    kubernetes: '#2563eb',
    prometheus: '#f97316',
    other: '#94a3b8'
  }

  allInstances.forEach((item) => {
    const type = item.instance_type || 'other'
    counts[type] = (counts[type] || 0) + 1
  })

  const data = Object.entries(counts).map(([type, value]) => ({
    value,
    name: type,
    itemStyle: { color: colors[type] || colors.other }
  }))

  const chartData = data.length ? data : [{ value: 1, name: 'no-data', itemStyle: { color: '#cbd5e1' } }]

  typeChart.setOption({
    backgroundColor: 'transparent',
    tooltip: {
      trigger: 'item',
      backgroundColor: 'rgba(8, 18, 33, 0.92)',
      borderColor: 'rgba(62, 216, 255, 0.18)',
      textStyle: { color: '#f8fbff' }
    },
    legend: {
      bottom: 0,
      icon: 'circle',
      textStyle: { color: '#7b8ca3' }
    },
    series: [
      {
        type: 'pie',
        radius: ['56%', '76%'],
        center: ['50%', '44%'],
        label: {
          color: '#7b8ca3',
          formatter: '{b}\n{d}%'
        },
        labelLine: {
          lineStyle: { color: '#b8c7da' }
        },
        itemStyle: {
          borderColor: 'rgba(255,255,255,0.75)',
          borderWidth: 4
        },
        data: chartData
      }
    ]
  })
}

const getInstanceTagType = (status) => ({ active: 'success', online: 'success', warning: 'warning', error: 'danger' }[status] || 'info')
const getInstanceStatusLabel = (status) => ({ active: '在线', online: '在线', warning: '告警', offline: '离线', inactive: '停用', error: '异常' }[status] || status || '未知')

const handleResize = () => {
  if (typeChart) {
    typeChart.resize()
  }
}

onMounted(async () => {
  await nextTick()
  initTypeChart()
  await fetchDashboardData()
  window.addEventListener('resize', handleResize)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', handleResize)
  if (typeChart) {
    typeChart.dispose()
    typeChart = null
  }
})
</script>

<style scoped>
.dashboard-page {
  display: flex;
  flex-direction: column;
  gap: 24px;
  padding-bottom: 12px;
}

.hero-panel {
  display: grid;
  grid-template-columns: minmax(0, 1.5fr) minmax(280px, 0.7fr);
  gap: 24px;
  padding: 28px;
  border-radius: 30px;
  position: relative;
  overflow: hidden;
}

.hero-panel::after {
  content: '';
  position: absolute;
  inset: auto -80px -120px auto;
  width: 300px;
  height: 300px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(15, 140, 255, 0.16), transparent 68%);
}

.hero-copy {
  position: relative;
  z-index: 1;
}

.hero-copy .section-title {
  max-width: 760px;
  margin-top: 10px;
}

.hero-copy .section-subtitle {
  max-width: 680px;
  margin-top: 14px;
  font-size: 15px;
  line-height: 1.8;
}

.hero-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 16px;
  margin-top: 26px;
}

.hero-note {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  color: var(--text-sub);
  font-weight: 600;
}

.pulse-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: var(--accent-cyan);
  box-shadow: 0 0 0 8px rgba(62, 216, 255, 0.14);
}

.hero-aside {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.signal-card,
.signal-item {
  background: var(--bg-elevated);
  border: 1px solid var(--border-soft);
  border-radius: 24px;
}

.signal-card {
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-height: 150px;
  justify-content: center;
}

.signal-card span,
.signal-item span {
  color: var(--text-sub);
  font-size: 13px;
}

.signal-card strong,
.signal-item strong {
  font-family: var(--font-display);
  font-size: 42px;
  color: var(--text-title);
}

.signal-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 16px;
}

.signal-item {
  padding: 18px;
  min-height: 110px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

.metrics-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 18px;
}

.metric-card {
  border-radius: 24px;
  padding: 20px;
  display: flex;
  align-items: center;
  gap: 16px;
}

.metric-icon {
  width: 56px;
  height: 56px;
  border-radius: 18px;
  display: grid;
  place-items: center;
  font-size: 24px;
}

.metric-copy {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.metric-copy span,
.card-hint {
  color: var(--text-sub);
  font-size: 13px;
}

.metric-copy strong {
  font-family: var(--font-display);
  font-size: 30px;
  color: var(--text-title);
}

.metric-copy small {
  color: var(--text-faint);
}

.dashboard-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.05fr) minmax(320px, 0.95fr);
  gap: 18px;
}

.card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
}

.card-head strong {
  display: block;
  margin-top: 6px;
  color: var(--text-title);
  font-size: 18px;
}

.chart-container {
  height: 360px;
}

.test-list {
  display: grid;
  gap: 12px;
}

.test-row {
  display: grid;
  grid-template-columns: 44px minmax(0, 1fr) auto;
  align-items: center;
  gap: 14px;
  padding: 14px 0;
  border-bottom: 1px solid var(--border-soft);
}

.test-row:last-child {
  border-bottom: none;
  padding-bottom: 0;
}

.test-status {
  width: 40px;
  height: 40px;
  border-radius: 14px;
  display: grid;
  place-items: center;
  font-size: 18px;
}

.test-status.success {
  background: rgba(23, 178, 106, 0.12);
  color: #17b26a;
}

.test-status.warning {
  background: rgba(255, 159, 67, 0.12);
  color: #ff9f43;
}

.test-status.error {
  background: rgba(255, 93, 115, 0.12);
  color: #ff5d73;
}

.test-copy,
.test-value {
  display: flex;
  flex-direction: column;
}

.test-copy strong,
.test-value strong {
  color: var(--text-title);
}

.test-copy span,
.test-value span {
  color: var(--text-sub);
  font-size: 13px;
}

.fleet-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
}

.fleet-item {
  padding: 18px;
  border-radius: 22px;
  border: 1px solid var(--border-soft);
  background: var(--bg-panel-muted);
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.fleet-top,
.fleet-bottom {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.fleet-top strong {
  color: var(--text-title);
  font-size: 16px;
}

.fleet-top span,
.fleet-bottom span {
  color: var(--text-sub);
  font-size: 13px;
}

.empty-wrap {
  padding: 30px 0;
}

@media (max-width: 1200px) {
  .metrics-grid,
  .fleet-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .dashboard-grid,
  .hero-panel {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 720px) {
  .hero-panel,
  .metric-card {
    padding: 20px;
  }

  .metrics-grid,
  .fleet-grid,
  .signal-grid {
    grid-template-columns: 1fr;
  }

  .test-row {
    grid-template-columns: 40px 1fr;
  }

  .test-value {
    grid-column: 2;
  }
}
</style>
