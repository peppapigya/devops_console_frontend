<template>
  <div class="login-page">
    <section class="login-left">
      <span class="section-kicker">DevOps Platform</span>
      <h1>统一交付、监控、调度与自愈的运维控制台</h1>
      <p>
        面向云原生场景构建的一体化 DevOps 系统，覆盖集群可观测、CI/CD、任务调度、故障分析与智能恢复。
      </p>

      <div class="stat-strip">
        <div class="stat-item">
          <span class="stat-value">24/7</span>
          <span class="stat-label">Service Guard</span>
        </div>
        <div class="stat-item">
          <span class="stat-value">99.95%</span>
          <span class="stat-label">SLA Target</span>
        </div>
        <div class="stat-item">
          <span class="stat-value">AI + SRE</span>
          <span class="stat-label">Joint Analysis</span>
        </div>
      </div>

      <div class="feature-list">
        <article class="feature-item">
          <strong>可观测监控</strong>
          <span>汇聚实例状态、测试记录和告警上下文。</span>
        </article>
        <article class="feature-item">
          <strong>交付与编排</strong>
          <span>连接流水线、工作流与自动化执行链路。</span>
        </article>
        <article class="feature-item">
          <strong>智能诊断</strong>
          <span>辅助异常定位、恢复建议与自愈处理。</span>
        </article>
      </div>
    </section>

    <section class="login-panel">
      <div class="panel-head">
        <span class="panel-tag">Console Access</span>
        <h2>登录 DevOps 控制台</h2>
        <p>请输入账号信息继续访问系统。</p>
      </div>

      <el-form
        ref="loginFormRef"
        :model="loginForm"
        :rules="loginRules"
        class="login-form"
        @keyup.enter="handleLogin"
      >
        <el-form-item prop="username">
          <el-input v-model="loginForm.username" placeholder="用户名" size="large">
            <template #prefix>
              <el-icon><User /></el-icon>
            </template>
          </el-input>
        </el-form-item>

        <el-form-item prop="password">
          <el-input v-model="loginForm.password" placeholder="密码" show-password size="large" type="password">
            <template #prefix>
              <el-icon><Lock /></el-icon>
            </template>
          </el-input>
        </el-form-item>

        <el-form-item>
          <el-button :loading="loading" class="login-button" size="large" type="primary" @click="handleLogin">
            {{ loading ? '登录中...' : '进入系统' }}
          </el-button>
        </el-form-item>
      </el-form>

      <div class="panel-footer">
        <span>Cloud-native DevOps Console</span>
        <span>&copy; 2026 DevOps Platform</span>
      </div>
    </section>
  </div>
</template>

<script setup>
import {reactive, ref} from 'vue'
import {useRouter} from 'vue-router'
import {ElMessage} from 'element-plus'
import {Lock, User} from '@element-plus/icons-vue'
import {SHA256} from 'crypto-js'
import {login} from '@/api/system/user.js'

const router = useRouter()
const loginFormRef = ref(null)
const loading = ref(false)

const loginForm = reactive({
  username: '',
  password: ''
})

const loginRules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }]
}

const handleLogin = async () => {
  if (!loginFormRef.value) return
  const valid = await loginFormRef.value.validate().catch(() => false)
  if (!valid) return

  loading.value = true
  try {
    const res = await login({
      ...loginForm,
      password: SHA256(loginForm.password).toString()
    })

    let accessToken = res.accessToken
    let refreshToken = res.refreshToken

    if (res.data) {
      accessToken = accessToken || res.data.accessToken || res.data.access_token
      refreshToken = refreshToken || res.data.refreshToken || res.data.refresh_token
      if (res.data.data) {
        accessToken = accessToken || res.data.data.accessToken || res.data.data.access_token
        refreshToken = refreshToken || res.data.data.refreshToken || res.data.data.refresh_token
      }
    }

    if (!accessToken) {
      localStorage.removeItem('access_token')
      localStorage.removeItem('refresh_token')
      ElMessage.error('登录失败，未获取到访问令牌')
      return
    }

    localStorage.setItem('access_token', accessToken)
    if (refreshToken) localStorage.setItem('refresh_token', refreshToken)
    ElMessage.success('登录成功')
    router.push('/')
  } catch (error) {
    ElMessage.error(error.message || '登录失败')
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.login-page {
  min-height: 100dvh;
  width: min(1480px, 100%);
  padding: clamp(18px, 2.4vw, 34px);
  margin: 0 auto;
  display: grid;
  grid-template-columns: minmax(560px, 760px) minmax(360px, 420px);
  justify-content: space-between;
  gap: clamp(28px, 4vw, 72px);
  align-items: center;
  overflow: hidden;
  position: relative;
  background:
    radial-gradient(circle at 8% 10%, rgba(52, 114, 224, 0.26), transparent 34%),
    radial-gradient(circle at 88% 84%, rgba(46, 208, 174, 0.14), transparent 30%),
    linear-gradient(132deg, #08152a 0%, #0f2344 58%, #112849 100%);
}

.login-page::before {
  content: '';
  position: absolute;
  inset: -22% -8% auto;
  height: 72%;
  background:
    radial-gradient(circle at 22% 18%, rgba(118, 169, 255, 0.2), transparent 40%),
    radial-gradient(circle at 78% 64%, rgba(58, 226, 185, 0.16), transparent 34%);
  pointer-events: none;
  filter: blur(24px);
}

.login-left {
  color: #edf4fb;
  padding-left: clamp(4px, 1vw, 16px);
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  justify-content: center;
  max-width: min(760px, 100%);
}

.section-kicker {
  display: inline-flex;
  width: fit-content;
  padding: 6px 12px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: rgba(238, 246, 255, 0.9);
  border: 1px solid rgba(173, 205, 255, 0.3);
  background: rgba(255, 255, 255, 0.08);
  backdrop-filter: blur(8px);
}

.login-left h1 {
  margin-top: 12px;
  max-width: 680px;
  font-family: "Bahnschrift", "Segoe UI Variable Display", "Microsoft YaHei", sans-serif;
  font-size: clamp(40px, 4.3vw, 62px);
  letter-spacing: 0.01em;
  line-height: 1.1;
  text-wrap: balance;
  text-shadow: 0 12px 30px rgba(0, 0, 0, 0.25);
}

.login-left p {
  margin-top: 18px;
  max-width: 620px;
  font-size: 15px;
  line-height: 1.9;
  color: rgba(237, 244, 251, 0.82);
  text-wrap: pretty;
}

.stat-strip {
  margin-top: 22px;
  max-width: 520px;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}

.stat-item {
  border-radius: 12px;
  padding: 10px 12px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  background: linear-gradient(145deg, rgba(255, 255, 255, 0.1), rgba(255, 255, 255, 0.04));
  border: 1px solid rgba(171, 203, 255, 0.22);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.16);
}

.stat-value {
  font-size: 16px;
  font-weight: 700;
  color: #f4f8ff;
  letter-spacing: 0.01em;
}

.stat-label {
  font-size: 12px;
  color: rgba(237, 244, 251, 0.74);
}

.feature-list {
  display: grid;
  grid-template-columns: repeat(2, minmax(220px, 1fr));
  gap: 12px;
  margin-top: 18px;
  max-width: 560px;
}

.feature-item {
  border-radius: 14px;
  padding: 14px 14px 13px;
  background: linear-gradient(145deg, rgba(255, 255, 255, 0.08), rgba(255, 255, 255, 0.03));
  border: 1px solid rgba(165, 197, 255, 0.2);
  backdrop-filter: blur(8px);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.14);
}

.feature-item:last-child {
  grid-column: 1 / -1;
}

.feature-item strong {
  display: block;
  font-size: 14px;
  color: rgba(240, 247, 255, 0.94);
  letter-spacing: 0.01em;
}

.feature-item span {
  display: block;
  margin-top: 7px;
  font-size: 12px;
  line-height: 1.65;
  color: rgba(237, 244, 251, 0.74);
}

.login-panel {
  position: relative;
  z-index: 1;
  border-radius: 24px;
  background: linear-gradient(165deg, rgba(255, 255, 255, 0.96), rgba(245, 250, 255, 0.92));
  border: 1px solid rgba(157, 189, 236, 0.42);
  box-shadow:
    0 22px 56px rgba(4, 17, 35, 0.24),
    inset 0 1px 0 rgba(255, 255, 255, 0.86);
  padding: 30px 28px 24px;
}

.panel-head {
  margin-bottom: 20px;
}

.panel-tag {
  display: inline-flex;
  padding: 6px 10px;
  border-radius: 999px;
  background: rgba(31, 111, 235, 0.1);
  color: #1f6feb;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.panel-head h2 {
  margin-top: 14px;
  font-size: 36px;
  line-height: 1.05;
  letter-spacing: -0.01em;
  color: #172b45;
}

.panel-head p {
  margin-top: 8px;
  color: #647b95;
  font-size: 14px;
}

.login-form {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.login-button {
  width: 100%;
  min-height: 46px;
  font-size: 15px;
  border-radius: 12px;
  font-weight: 700;
  letter-spacing: 0.02em;
  box-shadow: 0 10px 24px rgba(31, 111, 235, 0.28);
}

.panel-footer {
  margin-top: 8px;
  padding-top: 16px;
  border-top: 1px solid rgba(26, 53, 84, 0.08);
  display: flex;
  justify-content: space-between;
  gap: 10px;
  font-size: 12px;
  color: #95a4b4;
}

@media (max-width: 980px) {
  .login-page {
    grid-template-columns: 1fr;
    width: 100%;
    align-content: center;
    justify-content: stretch;
  }

  .login-left {
    padding-left: 0;
    max-width: 100%;
  }
}

@media (max-width: 720px) {
  .login-page {
    padding: 16px;
  }

  .stat-strip {
    max-width: 100%;
    grid-template-columns: 1fr;
  }

  .feature-list {
    max-width: 100%;
    grid-template-columns: 1fr;
  }

  .feature-item:last-child {
    grid-column: auto;
  }

  .login-panel {
    padding: 22px;
  }

  .panel-footer {
    flex-direction: column;
  }
}

</style>
