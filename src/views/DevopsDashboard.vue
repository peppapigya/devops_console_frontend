<template>
  <div class="dashboard-page">
    <section class="overview-hero">
      <div class="overview-copy">
        <span class="section-kicker">Platform Overview</span>
        <h2 class="section-title">面向云原生运维场景的统一 DevOps 控制台</h2>
        <p class="section-subtitle">
          聚焦 Kubernetes 集群、监控告警、任务调度、CI/CD 与智能诊断，减少多系统切换带来的排障成本。
        </p>
      </div>

      <div class="overview-actions">
        <el-button type="primary" @click="refreshData">
          <el-icon><Refresh /></el-icon>
          刷新数据
        </el-button>
        <div class="hero-status">
          <span class="hero-status-dot"></span>
          告警链路与测试数据同步中
        </div>
      </div>
    </section>

    <section class="metrics-row">
      <article v-for="card in statCards" :key="card.label" class="metric-card">
        <div :style="{ color: card.color, background: card.background }" class="metric-icon">
          <el-icon><component :is="card.icon" /></el-icon>
        </div>
        <div class="metric-content">
          <span>{{ card.label }}</span>
          <strong>{{ card.value }}</strong>
          <small>{{ card.tip }}</small>
        </div>
      </article>
    </section>

    <section class="summary-grid">
      <el-card>
        <template #header>
          <div class="card-header">
            <div>
              <span class="section-kicker">Capability Map</span>
              <strong>平台能力视图</strong>
            </div>
          </div>
        </template>

        <div class="capability-grid">
          <article v-for="item in capabilities" :key="item.title" class="capability-card">
            <h3>{{ item.title }}</h3>
            <p>{{ item.desc }}</p>
          </article>
        </div>
      </el-card>

      <el-card>
        <template #header>
          <div class="card-header">
            <div>
              <span class="section-kicker">Run State</span>
              <strong>运行态摘要</strong>
            </div>
          </div>
        </template>

        <div class="state-list">
          <div class="state-item">
            <span>实例在线率</span>
            <strong>{{ onlineRate }}%</strong>
          </div>
          <div class="state-item">
            <span>今日测试次数</span>
            <strong>{{ stats.todayTests || 0 }}</strong>
          </div>
          <div class="state-item">
            <span>异常实例数</span>
            <strong>{{ stats.errorInstances || 0 }}</strong>
          </div>
        </div>
      </el-card>
    </section>

    <section class="content-grid">
      <el-card>
        <template #header>
          <div class="card-header">
            <div>
              <span class="section-kicker">Resource Mix</span>
              <strong>实例类型分布</strong>
            </div>
          </div>
        </template>
        <div ref="typeChartRef" class="chart-container"></div>
      </el-card>

      <el-card>
        <template #header>
          <div class="card-header">
            <div>
              <span class="section-kicker">Recent Checks</span>
              <strong>最近测试记录</strong>
            </div>
          </div>
        </template>

        <div v-if="!recentTests.length" class="empty-wrap">
          <el-empty description="暂无测试记录" />
        </div>

        <div v-else class="timeline-list">
          <article v-for="test in recentTests" :key="test.id" class="timeline-item">
            <span :class="test.result" class="timeline-dot"></span>
            <div class="timeline-copy">
              <strong>{{ test.instanceName || '未知实例' }}</strong>
              <span>{{ formatTime(test.testedAt) }}</span>
            </div>
            <div class="timeline-value">
              <strong v-if="test.responseTime">{{ test.responseTime }}ms</strong>
              <span v-else>{{ test.errorMessage || '连接失败' }}</span>
            </div>
          </article>
        </div>
      </el-card>
    </section>

    <el-card>
      <template #header>
        <div class="card-header">
          <div>
            <span class="section-kicker">Instance Snapshot</span>
            <strong>实例状态概览</strong>
          </div>
        </div>
      </template>

      <div v-if="!instances.length" class="empty-wrap">
        <el-empty description="暂无实例数据" />
      </div>

      <div v-else class="instance-grid">
        <article v-for="instance in instances" :key="instance.id" class="instance-card">
          <div class="instance-top">
            <div>
              <strong>{{ instance.name || '未命名实例' }}</strong>
              <span>{{ instance.address || '未提供地址' }}</span>
            </div>
            <el-tag :type="getInstanceTagType(instance.status)" effect="plain">
              {{ getInstanceStatusLabel(instance.status) }}
            </el-tag>
          </div>
          <div class="instance-bottom">
            <span>类型: {{ instance.instance_type || 'other' }}</span>
            <span>用途: 平台接入资源</span>
          </div>
        </article>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import {computed, nextTick, onBeforeUnmount, onMounted, ref} from 'vue'
import {ElMessage} from 'element-plus'
import {CircleCheck, CircleClose, Monitor, Refresh, Timer} from '@element-plus/icons-vue'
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

const capabilities = [
  { title: '可观测监控', desc: '统一查看实例健康度、测试记录与状态分布。' },
  { title: '交付与编排', desc: '覆盖流水线、任务调度与自动化执行流程。' },
  { title: 'K8s 运维', desc: '面向集群、工作负载与资源对象的图形化操作。' },
  { title: '智能分析', desc: '结合告警上下文给出诊断与恢复建议。' }
]

const onlineRate = computed(() => {
  if (!stats.value.totalInstances) return 0
  return Math.round((stats.value.activeInstances / stats.value.totalInstances) * 100)
})

const statCards = computed(() => [
  {
    label: '总实例数',
    value: stats.value.totalInstances || 0,
    tip: '已纳入平台的资源实例',
    icon: Monitor,
    color: '#1f6feb',
    background: 'rgba(31, 111, 235, 0.08)'
  },
  {
    label: '在线实例',
    value: stats.value.activeInstances || 0,
    tip: '当前可用的连接目标',
    icon: CircleCheck,
    color: '#169b62',
    background: 'rgba(22, 155, 98, 0.08)'
  },
  {
    label: '异常实例',
    value: stats.value.errorInstances || 0,
    tip: '需要重点排查的对象',
    icon: CircleClose,
    color: '#d94f5c',
    background: 'rgba(217, 79, 92, 0.08)'
  },
  {
    label: '今日测试',
    value: stats.value.todayTests || 0,
    tip: '当日累计检测次数',
    icon: Timer,
    color: '#d98a1a',
    background: 'rgba(217, 138, 26, 0.08)'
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
  ElMessage.info('正在刷新首页数据')
  try {
    await fetchDashboardData()
    ElMessage.success('数据已更新')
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
    recentTests.value = []
  }
}

const updateTypeChart = (allInstances) => {
  if (!typeChart) return

  const counts = {}
  const colors = {
    elasticsearch: '#1f6feb',
    kubernetes: '#326ce5',
    kibana: '#169b62',
    logstash: '#d98a1a',
    filebeat: '#14b8a6',
    metricbeat: '#3b82f6',
    apm: '#d94f5c',
    other: '#98a8b8'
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

  typeChart.setOption({
    tooltip: { trigger: 'item' },
    legend: {
      bottom: 0,
      icon: 'circle',
      textStyle: { color: '#7b8fa3' }
    },
    series: [
      {
        type: 'pie',
        radius: ['58%', '76%'],
        center: ['50%', '43%'],
        label: { color: '#7b8fa3', fontSize: 11 },
        labelLine: { lineStyle: { color: '#c5d0db' } },
        itemStyle: { borderColor: '#fff', borderWidth: 3 },
        data: data.length ? data : [{ value: 1, name: 'no-data', itemStyle: { color: '#d8e0e8' } }]
      }
    ]
  })
}

const getInstanceTagType = (status) => ({ active: 'success', online: 'success', warning: 'warning', error: 'danger' }[status] || 'info')
const getInstanceStatusLabel = (status) => ({ active: '在线', online: '在线', warning: '告警', offline: '离线', inactive: '停用', error: '异常' }[status] || status || '未知')

const handleResize = () => {
  if (typeChart) typeChart.resize()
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
  gap: 16px;
  padding-bottom: 12px;
}

.overview-hero {
  border-radius: 18px;
  background: var(--devops-bg-panel);
  border: 1px solid var(--devops-border);
  box-shadow: var(--devops-shadow-sm);
  padding: 20px 22px;
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 20px;
}

.overview-copy {
  max-width: 780px;
}

.overview-actions {
  display: flex;
  align-items: center;
  gap: 12px;
}

.hero-status {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: var(--devops-text-sub);
  font-size: 12px;
}

.hero-status-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--devops-success);
}

.metrics-row {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
}

.metric-card {
  border-radius: 16px;
  background: var(--devops-bg-panel);
  border: 1px solid var(--devops-border);
  box-shadow: var(--devops-shadow-sm);
  padding: 16px;
  display: flex;
  gap: 12px;
  align-items: center;
}

.metric-icon {
  width: 34px;
  height: 34px;
  border-radius: 10px;
  display: grid;
  place-items: center;
  font-size: 16px;
}

.metric-content span,
.metric-content small {
  display: block;
}

.metric-content span {
  font-size: 12px;
  color: var(--devops-text-sub);
}

.metric-content strong {
  display: block;
  margin-top: 4px;
  font-size: 24px;
  line-height: 1.1;
  color: var(--devops-text-title);
}

.metric-content small {
  margin-top: 4px;
  font-size: 12px;
  color: var(--devops-text-faint);
}

.summary-grid,
.content-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}

.card-header strong {
  display: block;
  margin-top: 4px;
  font-size: 16px;
  color: var(--devops-text-title);
}

.capability-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.capability-card,
.instance-card {
  border: 1px solid var(--devops-border);
  background: var(--devops-bg-soft);
  border-radius: 14px;
  padding: 14px;
}

.capability-card h3 {
  font-size: 14px;
  color: var(--devops-text-title);
}

.capability-card p {
  margin-top: 8px;
  font-size: 13px;
  line-height: 1.6;
  color: var(--devops-text-sub);
}

.state-list {
  display: grid;
  gap: 12px;
}

.state-item {
  border-radius: 12px;
  background: var(--devops-bg-soft);
  padding: 14px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.state-item span {
  color: var(--devops-text-sub);
  font-size: 13px;
}

.state-item strong {
  color: var(--devops-text-title);
  font-size: 20px;
}

.chart-container {
  height: 320px;
}

.timeline-list {
  display: grid;
  gap: 10px;
}

.timeline-item {
  display: grid;
  grid-template-columns: 12px minmax(0, 1fr) auto;
  gap: 12px;
  align-items: center;
  padding: 10px 0;
  border-bottom: 1px solid var(--devops-border);
}

.timeline-item:last-child {
  border-bottom: none;
  padding-bottom: 0;
}

.timeline-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}

.timeline-dot.success {
  background: var(--devops-success);
}

.timeline-dot.warning {
  background: var(--devops-warning);
}

.timeline-dot.error {
  background: var(--devops-danger);
}

.timeline-copy strong,
.timeline-value strong,
.instance-top strong {
  color: var(--devops-text-title);
  font-size: 13px;
}

.timeline-copy span,
.timeline-value span,
.instance-top span,
.instance-bottom span {
  color: var(--devops-text-sub);
  font-size: 12px;
}

.instance-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}

.instance-top,
.instance-bottom {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: center;
}

.instance-bottom {
  margin-top: 12px;
}

.empty-wrap {
  padding: 24px 0;
}

@media (max-width: 1100px) {
  .metrics-row,
  .summary-grid,
  .content-grid,
  .instance-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .overview-hero {
    flex-direction: column;
    align-items: flex-start;
  }
}

@media (max-width: 720px) {
  .metrics-row,
  .summary-grid,
  .content-grid,
  .instance-grid,
  .capability-grid {
    grid-template-columns: 1fr;
  }

  .overview-hero {
    padding: 18px;
  }
}
</style>
