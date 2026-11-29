import request from '@/api/http'
import {readStudyStream} from './studyEventStream'

/** Halo 学习搭子 Agent API。普通请求由 Axios 注入 satoken。 */
export const createHaloStudySession = (payload = {}) => request({
    url: '/ai/agent/halo-study/session/create',
    method: 'POST',
    data: payload
})

export const getHaloStudySessions = () => request({
    url: '/ai/agent/halo-study/session/list',
    method: 'GET'
})

export const getHaloStudySession = (sessionId) => request({
    url: `/ai/agent/halo-study/session/${sessionId}`,
    method: 'GET'
})

export const getHaloStudyCapabilities = () => request({
    url: '/ai/agent/halo-study/capabilities',
    method: 'GET'
})

export const confirmHaloStudyWeb = (payload, signal) => request({
    url: '/ai/agent/halo-study/web/confirm',
    method: 'POST',
    data: payload,
    signal,
    timeout: 10000
})

export const runHaloStudy = (payload) => request({
    url: '/ai/agent/halo-study/run',
    method: 'POST',
    data: payload
})

export const getHaloStudyRunSteps = (runId) => request({
    url: `/ai/agent/halo-study/run/${runId}/steps`,
    method: 'GET'
})

export const runHaloStudyStream = (payload, onEvent, options) =>
    readStudyStream(payload, localStorage.getItem('halo_token'), onEvent, options)

export const updateHaloStudySessionTitle = (sessionId, title) => request({
    url: `/ai/agent/halo-study/session/${sessionId}/title`,
    method: 'PATCH',
    data: {title}
})

export const deleteHaloStudySession = (sessionId) => request({
    url: `/ai/agent/halo-study/session/${sessionId}`,
    method: 'DELETE'
})
