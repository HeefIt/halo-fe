import request from '@/api/http'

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

export const runHaloStudy = (payload) => request({
    url: '/ai/agent/halo-study/run',
    method: 'POST',
    data: payload
})

export const getHaloStudyRunSteps = (runId) => request({
    url: `/ai/agent/halo-study/run/${runId}/steps`,
    method: 'GET'
})

export const runHaloStudyStream = async (payload, onEvent, {signal} = {}) => {
    const headers = {
        'Content-Type': 'application/json',
        Accept: 'text/event-stream'
    }
    const token = localStorage.getItem('halo_token')
    if (token) headers.satoken = token

    const response = await fetch('/api/ai/agent/halo-study/run/stream', {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
        signal
    })
    if (!response.ok || !response.body) throw new Error(`学习搭子流式请求失败（HTTP ${response.status}）`)

    const reader = response.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''
    try {
        while (true) {
            const {done, value} = await reader.read()
            buffer += done ? decoder.decode() : decoder.decode(value, {stream: true})
            const frames = buffer.split(/\r?\n\r?\n/)
            buffer = frames.pop() || ''
            for (const frame of frames) {
                const data = frame.split(/\r?\n/)
                    .filter(line => line.startsWith('data:'))
                    .map(line => line.slice(5).replace(/^ /, ''))
                    .join('\n')
                if (data.trim()) onEvent(JSON.parse(data))
            }
            if (done) break
        }
    } finally {
        reader.releaseLock()
    }
}

export const updateHaloStudySessionTitle = (sessionId, title) => request({
    url: `/ai/agent/halo-study/session/${sessionId}/title`,
    method: 'PATCH',
    data: {title}
})

export const deleteHaloStudySession = (sessionId) => request({
    url: `/ai/agent/halo-study/session/${sessionId}`,
    method: 'DELETE'
})
