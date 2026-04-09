import request from './index.js'

/**
 * MCP 根因分析与修复 API
 */

/**
 * 创建根因分析 Session
 * @param {Object} data - { log_event, ssh_user, ssh_pass, ssh_port }
 */
export const createRepairSession = (data) =>
  request.post('/mcp/session', data)

/**
 * 获取 Session 列表（分页）
 */
export const getSessionList = (params) =>
  request.get('/mcp/session/list', { params })

/**
 * 获取 Session 详情（含 actions）
 */
export const getSessionDetail = (id) =>
  request.get(`/mcp/session/${id}`)

/**
 * 用户确认高风险动作
 * @param {string} sessionId
 * @param {number} actionId
 * @param {boolean} approved
 */
export const approveAction = (sessionId, actionId, approved = true) =>
  request.post(`/mcp/session/${sessionId}/action/${actionId}/approve`, { approved })

/**
 * 暂停 Session
 */
export const pauseSession = (id) =>
  request.post(`/mcp/session/${id}/pause`)

