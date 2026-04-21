<template>
  <div class="rca-page">
    <!-- ========== 顶部信息栏 ========== -->
    <div class="rca-header">
      <div class="header-left">
        <el-icon class="header-icon"><MagicStick /></el-icon>
        <div>
          <div class="header-title">AI 根因分析与修复</div>
          <div class="header-sub">基于 MCP 协议的智能诊断引擎</div>
        </div>
      </div>
      <div class="header-right">
        <el-tag v-if="session" :type="statusTagType" effect="dark" round size="large">
          {{ statusLabel }}
        </el-tag>
        <el-button v-if="session && ['analyzing', 'executing', 'waiting_approval'].includes(session.status)" :icon="VideoPause" type="warning" @click="handlePause">暂停</el-button>
        <el-button v-if="!session" :icon="Lightning" type="primary" @click="drawerVisible = true">发起分析</el-button>
        <el-button :icon="List" @click="handleOpenHistory">历史记录</el-button>
      </div>
    </div>

    <!-- ========== 主内容区 ========== -->
    <div v-if="session" class="rca-body">
      <!-- 左侧：Session 元信息卡片 -->
      <div class="rca-meta">
        <div class="meta-card">
          <div class="meta-title">📋 告警信息</div>
          <div class="meta-row"><span class="ml">来源</span><span class="mv">{{ session.log_source || '-' }}</span></div>
          <div class="meta-row"><span class="ml">主机</span><span class="mv">{{ session.log_host || '-' }}</span></div>
          <div class="meta-row"><span class="ml">服务</span><span class="mv">{{ session.log_service || '-' }}</span></div>
          <div class="meta-row"><span class="ml">级别</span>
            <el-tag :type="levelTag(session.log_level)" size="small">{{ session.log_level || '-' }}</el-tag>
          </div>
          <div class="meta-msg">{{ session.log_message }}</div>
        </div>
        <div v-if="session.analysis" class="meta-card">
          <div class="meta-title">🔍 分析结果</div>
          <div class="meta-row"><span class="ml">严重程度</span>
            <el-tag :type="severityTag(session.severity)" effect="dark" size="small">{{ session.severity }}</el-tag>
          </div>
          <div class="meta-row"><span class="ml">置信度</span>
            <el-progress :percentage="Math.round((session.confidence || 0) * 100)"
              :stroke-width="8" style="flex:1;margin-left:8px" />
          </div>
          <div class="meta-section-label">根因判断</div>
          <div class="meta-text">{{ session.root_cause }}</div>
          <div class="meta-section-label">问题分析</div>
          <div class="meta-text">{{ session.analysis }}</div>
        </div>
        <div class="meta-card">
          <div class="meta-title">📊 执行进度</div>
          <el-progress
            :percentage="progressPercent"
            :status="progressStatus"
            :width="90"
            style="margin: 12px auto;display:flex;justify-content:center"
            type="circle"
          />
          <div class="meta-row" style="justify-content:center;font-size:13px;color:#666">
            {{ session.completed_actions || 0 }} / {{ session.total_actions || 0 }} 步完成
          </div>
        </div>
      </div>

      <!-- 中部：过程可视化 -->
      <div class="rca-main">
        <!-- AI 思考过程 -->
        <div v-if="thinkingContent" class="process-card">
          <div class="card-title"><el-icon><Loading /></el-icon> AI 推理过程</div>
          <div class="thinking-box">
            <span class="thinking-text">{{ thinkingContent }}</span>
            <span v-if="isThinking" class="cursor-blink">|</span>
          </div>
        </div>

        <!-- 修复计划 Timeline -->
        <div class="process-card">
          <div class="card-title"><el-icon><Operation /></el-icon> 修复执行计划</div>
          <div v-if="actions.length === 0" class="empty-plan">
            <el-icon color="#c0c4cc" size="32"><Clock /></el-icon>
            <div>等待 AI 生成修复计划...</div>
          </div>
          <el-timeline v-else>
            <el-timeline-item
              v-for="action in actions"
              :key="action.id"
              :hollow="action.status === 'pending'"
              :timestamp="`步骤 ${action.action_order}`"
              :type="timelineType(action.status)"
              placement="top"
            >
              <div :class="`action-${action.status}`" class="action-card">
                <!-- 工具与描述 -->
                <div class="action-header">
                  <el-tag :type="riskTag(action.risk_level)" effect="plain" size="small">
                    {{ riskLabel(action.risk_level) }}
                  </el-tag>
                  <el-tag v-if="action.tool_name" effect="plain" size="small" style="margin-left: 4px;" type="info">
                    <el-icon><MagicStick /></el-icon> {{ action.tool_name }}
                  </el-tag>
                  <span class="action-desc" style="margin-left: 8px;">{{ action.description }}</span>
                  <el-tag :type="actionStatusTag(action.status)" size="small">
                    {{ actionStatusLabel(action.status) }}
                  </el-tag>
                </div>
                <!-- 思考过程 (Chain of Thought) -->
                <div v-if="action.thought" class="action-thought">
                  <div class="thought-header"><el-icon><ChatDotRound /></el-icon> AI 推理:</div>
                  <div class="thought-content">{{ action.thought }}</div>
                </div>
                <!-- 命令行 -->
                <div class="action-cmd">
                  <el-icon><Monitor /></el-icon>
                  <code>{{ action.command }}</code>
                  <span v-if="action.target" class="action-target">@ {{ action.target }}</span>
                </div>
                <!-- 风险说明 -->
                <div v-if="action.risk_reason" class="action-risk">
                  ⚠️ {{ action.risk_reason }}
                </div>
                <!-- 执行输出 -->
                <div v-if="action.output || streamOutputs[action.id]" class="action-output">
                  <pre>{{ streamOutputs[action.id] || action.output }}</pre>
                </div>
                <!-- 错误信息 -->
                <div v-if="action.error_msg" class="action-error">
                  ❌ {{ action.error_msg }}
                </div>
                <!-- 高风险确认按钮 -->
                <div v-if="action.status === 'waiting_confirm'" class="action-confirm">
                  <div class="confirm-tip">⚠️ 此操作风险较高，请确认后执行</div>
                  <el-button size="small" type="danger" @click="handleApprove(action.id, true)">
                    <el-icon><Check /></el-icon> 确认执行
                  </el-button>
                  <el-button plain size="small" type="info" @click="handleApprove(action.id, false)">
                    <el-icon><Close /></el-icon> 跳过此步
                  </el-button>
                </div>
                <!-- 执行时间 -->
                <div v-if="action.duration_ms > 0" class="action-footer">
                  耗时 {{ action.duration_ms }}ms · 退出码 {{ action.exit_code }}
                </div>
              </div>
            </el-timeline-item>
          </el-timeline>
        </div>
      </div>

      <!-- 右侧：实时日志流 -->
      <div class="rca-log">
        <div class="log-card">
          <div class="card-title"><el-icon><Document /></el-icon> 实时日志</div>
          <div ref="logBoxRef" class="log-box">
            <div v-for="(line, i) in logLines" :key="i" class="log-line">
              <span class="log-time">{{ line.time }}</span>
              <span :class="['log-content', line.level]">{{ line.text }}</span>
            </div>
            <div v-if="logLines.length === 0" class="log-line">
              <span class="log-content" style="color:#888">等待日志输出...</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 未开始状态：引导卡片 -->
    <div v-else class="rca-empty">
      <div class="empty-card">
        <div class="empty-icon">🤖</div>
        <div class="empty-title">开始根因分析</div>
        <div class="empty-desc">选择一条告警事件，AI 将自动分析根因、生成修复计划并逐步执行</div>
        <el-button :icon="Lightning" size="large" type="primary" @click="drawerVisible = true">
          发起 AI 分析
        </el-button>
      </div>
    </div>

    <!-- ========== 发起分析 Drawer ========== -->
    <el-drawer v-model="drawerVisible" destroy-on-close direction="rtl" size="460px" title="发起根因分析">
      <el-form ref="analyzeFormRef" :model="analyzeForm" :rules="analyzeRules" label-width="90px">
        <el-divider content-position="left">告警信息</el-divider>
        <el-form-item label="日志来源" prop="source">
          <el-input v-model="analyzeForm.source" placeholder="如: nginx, mysql-pod" />
        </el-form-item>
        <el-form-item label="目标主机" prop="host">
          <el-input v-model="analyzeForm.host" placeholder="如: 192.168.1.100" />
        </el-form-item>
        <el-form-item label="服务名称">
          <el-input v-model="analyzeForm.service" placeholder="如: order-service" />
        </el-form-item>
        <el-form-item label="日志级别">
          <el-select v-model="analyzeForm.level" style="width:100%">
            <el-option label="ERROR" value="ERROR" />
            <el-option label="WARN" value="WARN" />
            <el-option label="INFO" value="INFO" />
          </el-select>
        </el-form-item>
        <el-form-item label="告警描述" prop="message">
          <el-input v-model="analyzeForm.message" :rows="4" placeholder="描述具体的错误信息或告警内容..."
            type="textarea" />
        </el-form-item>
        <el-divider content-position="left">SSH 连接配置</el-divider>
        <el-form-item label="SSH 用户名" prop="sshUser">
          <el-input v-model="analyzeForm.sshUser" placeholder="root" />
        </el-form-item>
        <el-form-item label="SSH 密码" prop="sshPass">
          <el-input v-model="analyzeForm.sshPass" placeholder="SSH 登录密码" show-password type="password" />
        </el-form-item>
        <el-form-item label="SSH 端口">
          <el-input-number v-model="analyzeForm.sshPort" :max="65535" :min="1" style="width:100%" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="drawerVisible = false">取消</el-button>
        <el-button :loading="starting" type="primary" @click="handleStart">
          🚀 开始分析
        </el-button>
      </template>
    </el-drawer>

    <!-- ========== 历史记录 Dialog ========== -->
    <el-dialog v-model="historyVisible" destroy-on-close title="历史分析记录" width="760px">
      <el-table v-loading="historyLoading" :data="historyList" border stripe>
        <el-table-column label="ID" prop="id" show-overflow-tooltip width="80" />
        <el-table-column label="服务" prop="log_service" show-overflow-tooltip width="120" />
        <el-table-column label="主机" prop="log_host" show-overflow-tooltip width="140" />
        <el-table-column label="严重度" prop="severity" width="80">
          <template #default="{ row }">
            <el-tag :type="severityTag(row.severity)" effect="dark" size="small">{{ row.severity || '-' }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="statusMap[row.status]?.type" size="small">{{ statusMap[row.status]?.label || row.status }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="完成步数" prop="completed_actions" width="90">
          <template #default="{ row }">{{ row.completed_actions }}/{{ row.total_actions }}</template>
        </el-table-column>
        <el-table-column label="创建时间" min-width="160" show-overflow-tooltip>
          <template #default="{ row }">{{ formatTime(row.created_at) }}</template>
        </el-table-column>
        <el-table-column fixed="right" label="操作" width="80">
          <template #default="{ row }">
            <el-button link size="small" type="primary" @click="loadHistorySession(row.id)">查看</el-button>
          </template>
        </el-table-column>
      </el-table>
      <el-pagination
        v-model:current-page="historyPage"
        :page-size="10"
        :total="historyTotal"
        class="his-pager"
        layout="total, prev, pager, next"
        @current-change="loadHistory"
      />
    </el-dialog>
  </div>
</template>

<script setup>
import {computed, nextTick, onMounted, onUnmounted, reactive, ref, watch} from 'vue'
import {
  Check,
  Clock,
  Close,
  Document,
  Lightning,
  List,
  Loading,
  MagicStick,
  Monitor,
  Operation,
  VideoPause
} from '@element-plus/icons-vue'
import {ElMessage, ElMessageBox} from 'element-plus'
import {approveAction, createRepairSession, getSessionDetail, getSessionList, pauseSession} from '@/api/mcp.js'
import {createSSEStream} from '@/components/SSEStream.js'
import {useRoute} from 'vue-router'

const route = useRoute()

// ======================== 状态 ========================
const session = ref(null)
const actions = ref([])
const streamOutputs = reactive({})  // actionId -> 实时输出文本
const thinkingContent = ref('')
const isThinking = ref(false)
const logLines = ref([])
const logBoxRef = ref(null)
const starting = ref(false)
const drawerVisible = ref(false)
const historyVisible = ref(false)
const historyLoading = ref(false)
const historyList = ref([])
const historyTotal = ref(0)
const historyPage = ref(1)
let sseStream = null

// 表单
const analyzeFormRef = ref(null)
const analyzeForm = reactive({
  source: '',
  host: '',
  service: '',
  level: 'ERROR',
  message: '',
  sshUser: 'root',
  sshPass: '',
  sshPort: 22,
})
const analyzeRules = {
  source: [{ required: true, message: '请填写日志来源', trigger: 'blur' }],
  host: [{ required: true, message: '请填写目标主机', trigger: 'blur' }],
  message: [{ required: true, message: '请填写告警描述', trigger: 'blur' }],
  sshUser: [{ required: true, message: '请填写 SSH 用户名', trigger: 'blur' }],
  sshPass: [{ required: true, message: '请填写 SSH 密码', trigger: 'blur' }],
}

// ======================== 计算属性 ========================
const statusMap = {
  created: { label: '已创建', type: 'info' },
  pending: { label: '等待中', type: 'info' },
  analyzing: { label: '分析中', type: 'warning' },
  executing: { label: '执行中', type: 'warning' },
  waiting_approval: { label: '等待确认', type: 'danger' },
  running: { label: '执行中', type: 'warning' },
  waiting_confirm: { label: '等待确认', type: 'danger' },
  completed: { label: '已完成', type: 'success' },
  success: { label: '已完成', type: 'success' },
  partial: { label: '部分完成', type: 'warning' },
  failed: { label: '执行失败', type: 'danger' },
  paused: { label: '已暂停', type: 'info' },
}

const statusLabel = computed(() => statusMap[session.value?.status]?.label || session.value?.status || '')
const statusTagType = computed(() => statusMap[session.value?.status]?.type || 'info')

const progressPercent = computed(() => {
  if (!session.value || !session.value.total_actions) return 0
  return Math.round((session.value.completed_actions / session.value.total_actions) * 100)
})

const progressStatus = computed(() => {
  const s = session.value?.status
  if (s === 'success' || s === 'completed') return 'success'
  if (s === 'failed') return 'exception'
  return ''
})

// ======================== 生命周期 ========================
onMounted(() => {
  if (route.query.session_id) {
    loadHistorySession(route.query.session_id)
  }
  // 支持从路由 query 参数自动填充告警信息
  if (route.query.host) {
    Object.assign(analyzeForm, {
      source: route.query.source || '',
      host: route.query.host || '',
      service: route.query.service || '',
      level: route.query.level || 'ERROR',
      message: route.query.message || '',
    })
    drawerVisible.value = true
  }
  loadHistory()
})

onUnmounted(() => {
  if (sseStream) sseStream.close()
})

watch(historyVisible, (visible) => {
  if (visible) loadHistory()
})

// ======================== 操作方法 ========================
async function handleStart() {
  await analyzeFormRef.value?.validate()
  starting.value = true
  try {
    const payload = {
      log_event: {
        id: `manual-${Date.now()}`,
        timestamp: new Date().toISOString(),
        source: analyzeForm.source,
        host: analyzeForm.host,
        service: analyzeForm.service,
        level: analyzeForm.level,
        message: analyzeForm.message,
        metadata: {},
      },
      ssh_user: analyzeForm.sshUser,
      ssh_pass: analyzeForm.sshPass,
      ssh_port: analyzeForm.sshPort,
    }
    const res = await createRepairSession(payload)
    const sessionId = res?.data?.session_id
    if (!sessionId) throw new Error('未获取到 session_id')
    ElMessage.success('分析任务已创建，正在连接实时流...')
    drawerVisible.value = false

    // 初始化 session 显示
    session.value = {
      id: sessionId,
      status: 'created',
      log_source: analyzeForm.source,
      log_host: analyzeForm.host,
      log_service: analyzeForm.service,
      log_level: analyzeForm.level,
      log_message: analyzeForm.message,
      total_actions: 0,
      completed_actions: 0,
    }
    actions.value = []
    thinkingContent.value = ''
    logLines.value = []

    // 连接 SSE
    connectSSE(sessionId)
  } catch (e) {
    ElMessage.error(e.message || '创建失败')
  } finally {
    starting.value = false
  }
}

function connectSSE(sessionId) {
  if (sseStream) sseStream.close()
  const token = localStorage.getItem('access_token')
  sseStream = createSSEStream(sessionId, token)

  // AI 思考过程（流式）
  sseStream.on('thinking', (e) => {
    isThinking.value = true
    thinkingContent.value += e.payload?.content || ''
    addLog(e.payload?.content || '', 'info')
  })

  // 最终诊断报告下发（原为修复计划下发）
  sseStream.on('plan', (e) => {
    isThinking.value = false
    const p = e.payload
    if (session.value) {
      session.value.analysis = p.analysis
      session.value.root_cause = p.root_cause
      session.value.severity = p.severity
      session.value.confidence = p.confidence
    }
    // 不再覆盖 actions 列表，因为现在是动态追加的
    addLog(`📋 诊断结束，已生成最终报告`, 'success')
  })

  // 动作开始执行
  sseStream.on('action_start', (e) => {
    const p = e.payload
    updateAction(p.action_id, {
      status: 'running',
      action_order: p.action_order,
      description: p.description,
      tool_name: p.tool_name,
      thought: p.thought,
      command: p.command,
      target: p.target
    })
    streamOutputs[p.action_id] = ''
    addLog(`▶ 步骤${p.action_order}: ${p.description}`, 'warning')
    addLog(`  $ ${p.command}`, 'cmd')
  })

  // 实时输出
  sseStream.on('action_output', (e) => {
    const p = e.payload
    if (!streamOutputs[p.action_id]) streamOutputs[p.action_id] = ''
    streamOutputs[p.action_id] += p.line + '\n'
    addLog(p.line, 'output')
  })

  // 动作完成
  sseStream.on('action_result', (e) => {
    const p = e.payload
    updateAction(p.action_id, {
      status: p.status,
      output: p.output,
      error_msg: p.error_msg,
      exit_code: p.exit_code,
      duration_ms: p.duration_ms,
    })
    const icon = p.status === 'success' ? '✅' : '❌'
    addLog(`${icon} 步骤完成: ${p.status}（退出码 ${p.exit_code}）`, p.status === 'success' ? 'success' : 'error')
  })

  // 等待确认
  sseStream.on('wait_confirm', (e) => {
    const p = e.payload
    updateAction(p.action_id, {
      status: 'waiting_confirm',
      action_order: p.action_order,
      description: p.description,
      command: p.command,
      risk_reason: p.risk_reason
    })
    if (session.value) session.value.status = 'waiting_approval'
    addLog(`⚠️ 步骤${p.action_order}需要手动确认: ${p.description}`, 'warning')
  })

  // Session 进度更新
  sseStream.on('session_update', (e) => {
    const p = e.payload
    if (session.value) {
      session.value.status = p.status
      session.value.completed_actions = p.completed_actions
      session.value.total_actions = p.total_actions
    }
  })

  // 全部完成
  sseStream.on('done', (e) => {
    const p = e.payload
    if (session.value) {
      session.value.status = p.status
      session.value.completed_actions = p.completed_actions
    }
    addLog(`🎉 所有步骤执行完毕，状态: ${p.status}`, ['success', 'completed'].includes(p.status) ? 'success' : 'warning')
    // 刷新 session 详情
    if (session.value?.id) refreshSession(session.value.id)
  })

  // 错误
  sseStream.on('error', (e) => {
    const msg = e.payload?.message || '未知错误'
    if (session.value) session.value.status = 'failed'
    addLog(`❌ 执行出错: ${msg}`, 'error')
    ElMessage.error(`AI 分析出错: ${msg}`)
  })
}

async function handleApprove(actionId, approved) {
  if (!session.value) return
  try {
    await approveAction(session.value.id, actionId, approved)
    ElMessage.success(approved ? '已确认执行' : '已跳过该步骤')
    if (session.value) session.value.status = 'executing'
  } catch (e) {
    ElMessage.error(e.message || '操作失败')
  }
}

async function handlePause() {
  if (!session.value) return
  try {
    await ElMessageBox.confirm('确认暂停当前执行任务？', '提示', { type: 'warning' })
    await pauseSession(session.value.id)
    if (session.value) session.value.status = 'paused'
    ElMessage.success('已请求暂停')
    if (sseStream) sseStream.close()
  } catch (e) {
    if (e !== 'cancel') ElMessage.error(e.message || '操作失败')
  }
}

async function refreshSession(id) {
  try {
    const res = await getSessionDetail(id)
    const d = res?.data
    if (d?.session) session.value = { ...session.value, ...d.session }
    if (d?.actions?.length) actions.value = d.actions
  } catch {}
}

function handleOpenHistory() {
  historyPage.value = 1
  historyVisible.value = true
}

async function loadHistory() {
  historyLoading.value = true
  try {
    const res = await getSessionList({ page: historyPage.value, pageSize: 10 })
    const data = res?.data?.data
    const fallbackData = res?.data
    const list = data?.list ?? fallbackData?.list ?? []
    const total = data?.total ?? fallbackData?.total ?? 0
    historyList.value = Array.isArray(list) ? list : []
    historyTotal.value = Number(total) || 0
  } catch {} finally {
    historyLoading.value = false
  }
}

async function loadHistorySession(id) {
  historyVisible.value = false
  const res = await getSessionDetail(id)
  const d = res?.data
  if (d?.session) {
    session.value = d.session
    actions.value = d.actions || []
    thinkingContent.value = ''
    logLines.value = []
    addLog('已加载历史 Session 记录', 'info')
  }
}

// ======================== 工具方法 ========================
function updateAction(actionId, fields) {
  const idx = actions.value.findIndex(a => a.id === actionId)
  if (idx >= 0) {
    actions.value[idx] = { ...actions.value[idx], ...fields }
  } else {
    // 动态追加新的动作（因为后端现在是动态生成动作并执行）
    const newOrder = actions.value.length + 1
    actions.value.push({
      id: actionId,
      status: 'pending',
      action_order: fields.action_order || newOrder,
      description: fields.description || '',
      command: fields.command || '',
      target: fields.target || '',
      risk_level: fields.risk_level || 'low',
      risk_reason: fields.risk_reason || '',
      thought: fields.thought || '',
      output: fields.output || '',
      error_msg: fields.error_msg || '',
      duration_ms: fields.duration_ms || 0,
      exit_code: fields.exit_code || 0,
      ...fields
    })
  }
}

function addLog(text, level = 'info') {
  const now = new Date()
  const time = `${now.getHours().toString().padStart(2,'0')}:${now.getMinutes().toString().padStart(2,'0')}:${now.getSeconds().toString().padStart(2,'0')}`
  logLines.value.push({ time, text, level })
  // 自动滚动到底部
  nextTick(() => {
    if (logBoxRef.value) {
      logBoxRef.value.scrollTop = logBoxRef.value.scrollHeight
    }
  })
}

function formatTime(t) {
  if (!t) return '-'
  return new Date(t).toLocaleString('zh-CN')
}

const levelTag = (l) => ({ ERROR: 'danger', WARN: 'warning', INFO: 'info' }[l] || 'info')
const severityTag = (s) => ({ critical: 'danger', high: 'danger', medium: 'warning', low: 'success' }[s] || 'info')
const riskTag = (r) => ({ high: 'danger', medium: 'warning', low: 'success' }[r] || 'info')
const riskLabel = (r) => ({ high: '高风险', medium: '中风险', low: '低风险' }[r] || r)
const timelineType = (s) => ({ running: 'primary', success: 'success', failed: 'danger', waiting_confirm: 'warning', skipped: 'info' }[s] || '')
const actionStatusTag = (s) => ({ running: 'warning', success: 'success', failed: 'danger', waiting_confirm: 'danger', skipped: 'info', pending: '' }[s] || '')
const actionStatusLabel = (s) => ({ pending: '待执行', running: '执行中', success: '成功', failed: '失败', waiting_confirm: '待确认', skipped: '已跳过' }[s] || s)
</script>

<style scoped>
.rca-page {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: #f5f7fa;
  gap: 16px;
}

/* ===== 顶部 Header ===== */
.rca-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%);
  border-radius: 12px;
  padding: 18px 24px;
  box-shadow: 0 4px 20px rgba(15, 52, 96, 0.3);
}
.header-left { display: flex; align-items: center; gap: 14px; }
.header-icon {
  font-size: 32px;
  color: #e94560;
  background: rgba(233,69,96,0.15);
  border-radius: 10px;
  padding: 8px;
}
.header-title { font-size: 20px; font-weight: 700; color: #fff; }
.header-sub { font-size: 12px; color: #8892b0; margin-top: 2px; }
.header-right { display: flex; align-items: center; gap: 10px; }

/* ===== 主体三栏布局 ===== */
.rca-body {
  display: grid;
  grid-template-columns: 280px 1fr 260px;
  gap: 16px;
  flex: 1;
  min-height: 0;
  overflow: hidden;
}

/* ===== 左侧 Meta ===== */
.rca-meta {
  display: flex;
  flex-direction: column;
  gap: 12px;
  overflow-y: auto;
}
.meta-card {
  background: #fff;
  border-radius: 10px;
  padding: 16px;
  border: 1px solid #e4e7ed;
  box-shadow: 0 2px 8px rgba(0,0,0,0.04);
}
.meta-title {
  font-size: 13px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 12px;
  padding-bottom: 8px;
  border-bottom: 1px solid #f0f0f0;
}
.meta-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 6px;
  font-size: 13px;
}
.ml { color: #909399; min-width: 56px; }
.mv { color: #303133; font-weight: 500; }
.meta-msg {
  margin-top: 8px;
  font-size: 12px;
  color: #606266;
  line-height: 1.6;
  background: #f8f9fa;
  border-radius: 6px;
  padding: 8px;
  word-break: break-all;
}
.meta-section-label {
  font-size: 12px;
  color: #909399;
  margin: 10px 0 4px;
}
.meta-text {
  font-size: 12px;
  color: #303133;
  line-height: 1.6;
  background: #f8f9fa;
  border-radius: 6px;
  padding: 8px;
}

/* ===== 中部主区域 ===== */
.rca-main {
  display: flex;
  flex-direction: column;
  gap: 12px;
  overflow-y: auto;
}
.process-card {
  background: #fff;
  border-radius: 10px;
  padding: 18px;
  border: 1px solid #e4e7ed;
  box-shadow: 0 2px 8px rgba(0,0,0,0.04);
}
.card-title {
  font-size: 14px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 14px;
  display: flex;
  align-items: center;
  gap: 6px;
}
.empty-plan {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 30px 0;
  color: #c0c4cc;
  font-size: 13px;
}

/* ===== 思考过程 ===== */
.thinking-box {
  background: #0d1117;
  border-radius: 8px;
  padding: 14px 16px;
  font-size: 13px;
  color: #79c0ff;
  line-height: 1.7;
  max-height: 120px;
  overflow-y: auto;
  font-family: 'JetBrains Mono', 'Fira Code', monospace;
}
.cursor-blink {
  display: inline-block;
  animation: blink 1s infinite;
  color: #58a6ff;
}
@keyframes blink { 0%, 50% { opacity: 1 } 51%, 100% { opacity: 0 } }

/* ===== Action 卡片 ===== */
.action-card {
  background: #fafafa;
  border: 1px solid #e4e7ed;
  border-radius: 8px;
  padding: 12px 14px;
  transition: all 0.3s;
}
.action-running { border-color: #409eff; background: #ecf5ff; box-shadow: 0 0 0 3px rgba(64,158,255,0.12); }
.action-success { border-color: #67c23a; background: #f0f9eb; }
.action-failed { border-color: #f56c6c; background: #fef0f0; }
.action-waiting_confirm { border-color: #e6a23c; background: #fdf6ec; box-shadow: 0 0 0 3px rgba(230,162,60,0.2); animation: pulse-confirm 2s infinite; }
@keyframes pulse-confirm { 0%, 100% { box-shadow: 0 0 0 3px rgba(230,162,60,0.2) } 50% { box-shadow: 0 0 0 6px rgba(230,162,60,0.05) } }

.action-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
  flex-wrap: wrap;
}
.action-desc {
  flex: 1;
  font-size: 13px;
  font-weight: 600;
  color: #303133;
}
.action-thought {
  background: rgba(240, 242, 245, 0.7);
  border-radius: 6px;
  padding: 8px 12px;
  margin-bottom: 8px;
  border-left: 3px solid #6b7280;
}
.thought-header {
  font-size: 12px;
  font-weight: 600;
  color: #4b5563;
  margin-bottom: 4px;
  display: flex;
  align-items: center;
  gap: 4px;
}
.thought-content {
  font-size: 12px;
  color: #6b7280;
  line-height: 1.5;
  white-space: pre-wrap;
}
.action-cmd {
  display: flex;
  align-items: center;
  gap: 6px;
  background: #1e1e1e;
  border-radius: 6px;
  padding: 8px 12px;
  margin-bottom: 6px;
}
.action-cmd code {
  flex: 1;
  color: #d4d4d4;
  font-family: 'JetBrains Mono', monospace;
  font-size: 12px;
  word-break: break-all;
}
.action-target { color: #6A9955; font-size: 12px; white-space: nowrap; }
.action-risk {
  font-size: 12px;
  color: #e6a23c;
  margin-bottom: 6px;
  background: rgba(230,162,60,0.08);
  border-radius: 4px;
  padding: 4px 8px;
}
.action-output {
  background: #0d1117;
  border-radius: 6px;
  padding: 10px;
  margin-top: 6px;
  max-height: 160px;
  overflow-y: auto;
}
.action-output pre {
  margin: 0;
  font-size: 11px;
  color: #c9d1d9;
  font-family: monospace;
  white-space: pre-wrap;
  word-break: break-all;
}
.action-error {
  font-size: 12px;
  color: #f56c6c;
  margin-top: 6px;
  padding: 4px 8px;
  background: rgba(245,108,108,0.08);
  border-radius: 4px;
}
.action-confirm {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px dashed #e6a23c;
  flex-wrap: wrap;
}
.confirm-tip { font-size: 12px; color: #e6a23c; flex: 1; min-width: 200px; }
.action-footer {
  font-size: 11px;
  color: #c0c4cc;
  margin-top: 6px;
  text-align: right;
}

/* ===== 右侧日志 ===== */
.rca-log { display: flex; flex-direction: column; overflow: hidden; }
.log-card {
  background: #0d1117;
  border-radius: 10px;
  padding: 16px;
  flex: 1;
  display: flex;
  flex-direction: column;
  border: 1px solid #30363d;
  overflow: hidden;
}
.log-card .card-title { color: #c9d1d9; }
.log-box {
  flex: 1;
  overflow-y: auto;
  font-family: 'JetBrains Mono', monospace;
  font-size: 11px;
}
.log-line {
  display: flex;
  gap: 8px;
  padding: 2px 0;
  border-bottom: 1px solid rgba(255,255,255,0.02);
}
.log-time { color: #6e7681; min-width: 56px; flex-shrink: 0; }
.log-content { word-break: break-all; line-height: 1.6; }
.log-content.info { color: #c9d1d9; }
.log-content.success { color: #3fb950; }
.log-content.warning { color: #d29922; }
.log-content.error { color: #f85149; }
.log-content.cmd { color: #79c0ff; font-style: italic; }
.log-content.output { color: #8b949e; }

/* ===== 空状态引导 ===== */
.rca-empty {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
}
.empty-card {
  text-align: center;
  padding: 60px 40px;
  background: #fff;
  border-radius: 16px;
  border: 1px solid #e4e7ed;
  box-shadow: 0 4px 20px rgba(0,0,0,0.05);
  max-width: 460px;
}
.empty-icon { font-size: 64px; margin-bottom: 16px; }
.empty-title { font-size: 20px; font-weight: 700; color: #303133; margin-bottom: 10px; }
.empty-desc { font-size: 14px; color: #909399; line-height: 1.7; margin-bottom: 24px; }

/* ===== 历史弹窗 ===== */
.his-pager { margin-top: 12px; display: flex; justify-content: flex-end; }
</style>
