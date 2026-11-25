// The server's decision budget is capped at 120 s. Also bound the handshake and a stalled proxy.
const STREAM_TIMEOUT_MS = 150_000

export class StudyStreamError extends Error {}

export async function readStudyStream(payload, token, onEvent, {signal, timeoutMs = STREAM_TIMEOUT_MS} = {}) {
    const controller = new AbortController()
    const cancel = () => controller.abort()
    if (signal?.aborted) cancel()
    signal?.addEventListener('abort', cancel, {once: true})
    let timedOut = false
    const timer = setTimeout(() => {
        timedOut = true
        cancel()
    }, timeoutMs)
    let reader
    try {
        const headers = {'Content-Type': 'application/json', Accept: 'text/event-stream'}
        if (token) headers.satoken = token
        const response = await fetch('/api/ai/agent/halo-study/run/stream', {
            method: 'POST', headers, body: JSON.stringify(payload), signal: controller.signal
        })
        if (response.status === 401) throw new StudyStreamError('登录已失效，请重新登录后提问。')
        if (!response.ok) throw new StudyStreamError(`学习搭子请求失败（HTTP ${response.status}）。`)
        if (!response.body || response.headers.get('content-type')?.split(';')[0].trim() !== 'text/event-stream') {
            throw new StudyStreamError('服务未返回回复流，请重试。')
        }
        reader = response.body.getReader()
        const decoder = new TextDecoder()
        let buffer = ''
        while (true) {
            const {done, value} = await reader.read()
            buffer += done ? decoder.decode() : decoder.decode(value, {stream: true})
            const frames = buffer.split(/\r?\n\r?\n/)
            buffer = frames.pop() || ''
            for (const frame of frames) {
                const data = frame.split(/\r?\n/).filter(line => line.startsWith('data:'))
                    .map(line => line.slice(5).replace(/^ /, '')).join('\n')
                if (!data.trim()) continue // SSE heartbeat
                const event = JSON.parse(data)
                onEvent(event)
                if (event.type === 'done' || event.type === 'error') return
            }
            if (done) throw new StudyStreamError('回复连接已中断，未收到完成事件。')
        }
    } catch (error) {
        if (timedOut) throw new StudyStreamError('等待回复超时，可以使用原问题重试。')
        throw error
    } finally {
        clearTimeout(timer)
        signal?.removeEventListener('abort', cancel)
        controller.abort()
        if (reader) {
            reader.cancel().catch(() => {}) // The connection may already have aborted.
            reader.releaseLock()
        }
    }
}
