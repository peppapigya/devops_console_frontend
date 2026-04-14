<template>
  <div class="login-shell">
    <div class="login-backdrop"></div>

    <section class="login-stage">
      <div class="login-copy">
        <span class="section-kicker">MCP DevOps System</span>
        <h1>让运维控制台像指挥中心一样清晰、有秩序。</h1>
        <p>
          集中连接 MCP 服务、实例注册、链路测试与日常运维动作，让平台入口从登录页就建立专业的系统气质。
        </p>

        <div class="login-highlights">
          <article class="highlight-card">
            <strong>连接治理</strong>
            <span>统一管理 MCP 实例与服务入口</span>
          </article>
          <article class="highlight-card">
            <strong>流程编排</strong>
            <span>面向流水线、任务调度与运维自动化</span>
          </article>
          <article class="highlight-card">
            <strong>运行可观测</strong>
            <span>从测试记录到故障分析一体呈现</span>
          </article>
        </div>
      </div>

      <div class="login-panel glass-panel">
        <div class="panel-head">
          <div class="panel-badge">Console Access</div>
          <h2>登录 MCP DevOps 控制台</h2>
          <p>请输入账号信息以继续访问平台。</p>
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
              {{ loading ? '登录中...' : '进入控制台' }}
            </el-button>
          </el-form-item>
        </el-form>

        <div class="panel-footer">
          <span>Secure entry for platform operators</span>
          <span>&copy; 2026 MCP DevOps</span>
        </div>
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

    if (refreshToken) {
      localStorage.setItem('refresh_token', refreshToken)
    }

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
.login-shell {
  min-height: 100vh;
  position: relative;
  overflow: hidden;
  background:
    radial-gradient(circle at top left, rgba(62, 216, 255, 0.14), transparent 24%),
    radial-gradient(circle at bottom right, rgba(15, 140, 255, 0.16), transparent 28%),
    linear-gradient(135deg, #030c17 0%, #08192b 48%, #0b2137 100%);
  padding: 28px;
  display: grid;
  place-items: center;
}

.login-backdrop {
  position: absolute;
  inset: 0;
  background:
    linear-gradient(rgba(255, 255, 255, 0.03) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255, 255, 255, 0.03) 1px, transparent 1px);
  background-size: 36px 36px;
  mask-image: radial-gradient(circle at center, black 40%, transparent 88%);
  pointer-events: none;
}

.login-stage {
  position: relative;
  z-index: 1;
  width: min(1180px, 100%);
  display: grid;
  grid-template-columns: minmax(0, 1.05fr) minmax(360px, 430px);
  gap: 28px;
  align-items: stretch;
}

.login-copy {
  padding: 42px 12px 42px 18px;
  color: #eef6ff;
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.login-copy h1 {
  margin-top: 14px;
  max-width: 620px;
  font-family: var(--font-display);
  font-size: clamp(38px, 5vw, 64px);
  line-height: 1.02;
}

.login-copy p {
  max-width: 560px;
  margin-top: 18px;
  color: rgba(238, 246, 255, 0.74);
  font-size: 16px;
  line-height: 1.8;
}

.login-highlights {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
  margin-top: 32px;
}

.highlight-card {
  min-height: 132px;
  padding: 18px;
  border-radius: 22px;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.08);
  backdrop-filter: blur(18px);
}

.highlight-card strong {
  display: block;
  color: #f6fbff;
  font-size: 17px;
  margin-bottom: 10px;
}

.highlight-card span {
  color: rgba(238, 246, 255, 0.66);
  line-height: 1.7;
}

.login-panel {
  align-self: center;
  border-radius: 32px;
  padding: 30px;
  background: rgba(247, 250, 255, 0.9);
}

.panel-head {
  margin-bottom: 26px;
}

.panel-badge {
  display: inline-flex;
  padding: 7px 12px;
  border-radius: 999px;
  background: rgba(15, 140, 255, 0.1);
  color: var(--primary-color);
  font-weight: 700;
  font-size: 12px;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}

.panel-head h2 {
  margin-top: 16px;
  color: var(--text-title);
  font-family: var(--font-display);
  font-size: 30px;
  line-height: 1.15;
}

.panel-head p {
  margin-top: 8px;
  color: var(--text-sub);
}

.login-form {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.login-button {
  width: 100%;
  min-height: 48px;
  font-size: 15px;
}

.panel-footer {
  margin-top: 8px;
  padding-top: 18px;
  display: flex;
  justify-content: space-between;
  gap: 12px;
  color: var(--text-faint);
  font-size: 12px;
  border-top: 1px solid var(--border-soft);
}

@media (max-width: 980px) {
  .login-stage {
    grid-template-columns: 1fr;
  }

  .login-copy {
    padding: 24px 0 0;
  }
}

@media (max-width: 720px) {
  .login-shell {
    padding: 16px;
  }

  .login-highlights {
    grid-template-columns: 1fr;
  }

  .login-panel {
    padding: 22px;
  }

  .panel-footer {
    flex-direction: column;
  }
}
</style>
