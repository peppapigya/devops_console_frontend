import {createRouter, createWebHistory} from 'vue-router'

// ============================================================
// 静态路由（无需登录/鉴权的基础路由）
// 所有业务路由通过动态路由 (router.addRoute) 在登录后按权限注册
// ============================================================
const routes = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('../views/system/login/DevopsLogin.vue'),
    meta: { title: '登录', hidden: true }
  },
  {
    // 已认证用户的根布局，name='AppLayout' 供 addRoute 使用
    path: '/',
    name: 'AppLayout',
    component: () => import('../layouts/DevopsConsoleLayout.vue'),
    children: [
      {
        path: '',
        name: 'Dashboard',
        component: () => import('../views/DevopsDashboard.vue'),
        meta: { title: '首页', icon: 'House' }
      },
      // CI/CD pipelines 隐藏/参数化路由
      {
        path: 'cicd/pipelines/create',
        name: 'PipelineCreate',
        component: () => import('../views/cicd/PipelineEditor.vue'),
        meta: { title: '新建流水线', hidden: true }
      },
      {
        path: 'cicd/pipelines/:id/edit',
        name: 'PipelineEdit',
        component: () => import('../views/cicd/PipelineEditor.vue'),
        meta: { title: '编辑流水线', hidden: true }
      },
      {
        path: 'cicd/pipelines/:id/runs',
        name: 'PipelineRunList',
        component: () => import('../views/cicd/PipelineRunList.vue'),
        meta: { title: '运行历史', hidden: true }
      },
      {
        path: 'cicd/pipelines/:id/runs/:runId',
        name: 'PipelineRunDetail',
        component: () => import('../views/cicd/PipelineRunDetail.vue'),
        meta: { title: '运行详情', hidden: true }
      },
      // Elasticsearch 实例隐藏路由
      {
        path: 'es/instances/add',
        name: 'InstanceAdd',
        component: () => import('../views/es/InstanceForm.vue'),
        meta: { title: '新增实例', hidden: true }
      },
      {
        path: 'es/instances/edit/:id',
        name: 'InstanceEdit',
        component: () => import('../views/es/InstanceForm.vue'),
        meta: { title: '编辑实例', hidden: true }
      },
      {
        path: 'es/instances/:id',
        name: 'InstanceDetail',
        component: () => import('../views/es/InstanceDetail.vue'),
        meta: { title: '实例详情', hidden: true }
      },
      // 任务调度隐藏路由
      {
        path: 'task-scheduler/workflows/new',
        name: 'WorkflowCreate',
        component: () => import('../views/task-scheduler/WorkflowEditor.vue'),
        meta: { title: '新建工作流', hidden: true }
      },
      {
        path: 'task-scheduler/workflows/:id/edit',
        name: 'WorkflowEdit',
        component: () => import('../views/task-scheduler/WorkflowEditor.vue'),
        meta: { title: '编辑工作流', hidden: true }
      },
      {
        path: 'task-scheduler/executions',
        name: 'ExecutionHistory',
        component: () => import('../views/task-scheduler/ExecutionHistory.vue'),
        meta: { title: '执行历史', icon: 'Document' }
      },
      {
        path: 'task-scheduler/executions/:id/logs',
        name: 'ExecutionLog',
        component: () => import('../views/task-scheduler/ExecutionLog.vue'),
        meta: { title: '执行日志', hidden: true }
      },
      {
        path: 'monitor/rca',
        name: 'RootCauseAnalysis',
        component: () => import('../views/monitor/RootCauseAnalysis.vue'),
        meta: { title: 'AI 根因分析' }
      }
    ]
  },
  // 不匹配时的 404
  {
    path: '/:pathMatch(.*)*',
    name: 'NotFound',
    component: () => import('../views/404.vue'),
    meta: { hidden: true }
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior: () => ({ top: 0 })
})

// ============================================================
// 路由守卫 —— 动态路由核心入口
// ============================================================
router.beforeEach(async (to, from, next) => {
  // 设置页面标题
  if (to.meta?.title) {
    document.title = `${to.meta.title} - DevOps Console`
  }

  const token = localStorage.getItem('access_token')

  // 未登录
  if (!token) {
    if (to.path === '/login') {
      next()
    } else {
      next(`/login?redirect=${encodeURIComponent(to.fullPath)}`)
    }
    return
  }

  // 已登录访问登录页，直接去首页
  if (to.path === '/login') {
    next('/')
    return
  }

  // 动态路由是否已加载
  const { usePermissionStore } = await import('../stores/permissionStore.js')
  const permStore = usePermissionStore()

  if (!permStore.isLoaded) {
    try {
      await permStore.loadUserAndRoutes(router)
      // 路由刚刚动态添加，需要重新导航让路由匹配生效 (避免使用 name: 'NotFound' 导致再次404)
      next({ path: to.path, query: to.query, hash: to.hash, replace: true })
    } catch (err) {
      console.error('动态路由加载故障:', err)
      // token 失效等场景，清除并跳登录
      localStorage.removeItem('access_token')
      localStorage.removeItem('refresh_token')
      next('/login')
    }
  } else {
    next()
  }
})

// 路由错误处理
router.onError((error) => {
  console.error('Router error:', error)
})

export default router
