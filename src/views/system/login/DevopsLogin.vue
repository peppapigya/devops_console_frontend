<template>
  <div class="login-page">
    <section class="login-left">
      <span class="section-kicker">DevOps Platform</span>
      <h1>统一交付、监控、调度与自愈的运维控制台</h1>
      <p>
        面向云原生场景构建的一体化 DevOps 系统，覆盖集群可观测、CI/CD、任务调度、故障分析与智能恢复。
      </p>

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
  min-height: 100vh;
  width: 100vw;
  max-width: 100vw;
  padding: 28px;
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) 420px;
  gap: 32px;
  align-items: center;
  overflow: hidden;
  background:
    radial-gradient(circle at top right, rgba(31, 111, 235, 0.12), transparent 24%),
    linear-gradient(135deg, #0f1b2d 0%, #16253a 100%);
}

.login-left {
  color: #edf4fb;
  padding-left: 24px;
}

.login-left h1 {
  margin-top: 12px;
  max-width: 720px;
  font-size: clamp(34px, 4vw, 56px);
  line-height: 1.08;
}

.login-left p {
  margin-top: 18px;
  max-width: 680px;
  font-size: 16px;
  line-height: 1.8;
  color: rgba(237, 244, 251, 0.76);
}

.feature-list {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
  margin-top: 28px;
}

.feature-item {
  border-radius: 16px;
  padding: 16px;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.08);
}

.feature-item strong {
  display: block;
  font-size: 15px;
}

.feature-item span {
  display: block;
  margin-top: 8px;
  font-size: 13px;
  line-height: 1.7;
  color: rgba(237, 244, 251, 0.68);
}

.login-panel {
  border-radius: 22px;
  background: rgba(255, 255, 255, 0.94);
  border: 1px solid rgba(26, 53, 84, 0.1);
  box-shadow: 0 16px 40px rgba(8, 18, 31, 0.16);
  padding: 28px;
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
  font-size: 28px;
  color: #172b45;
}

.panel-head p {
  margin-top: 8px;
  color: #70839a;
}

.login-form {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.login-button {
  width: 100%;
  min-height: 44px;
  font-size: 15px;
  border-radius: 12px;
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
  }

  .login-left {
    padding-left: 0;
  }
}

@media (max-width: 720px) {
  .login-page {
    padding: 16px;
  }

  .feature-list {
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
