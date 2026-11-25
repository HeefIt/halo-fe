import test from 'node:test'
import assert from 'node:assert/strict'
import {readStudyStream} from '../src/api/modules/ai/studyEventStream.js'

for (const terminal of ['done', 'error']) {
    test(`${terminal} 事件已到但 HTTP 未关闭时立即结束`, async t => {
        let cancelled = false
        const stream = new ReadableStream({
            start(controller) {
                for (const part of [':heartbeat\r\n\r\n', 'data:{"type":"start"}\n\n', `data:{"type":"${terminal}"}\r\n`, '\r\n']) {
                    controller.enqueue(new TextEncoder().encode(part))
                }
                // Deliberately no close().
            },
            cancel() { cancelled = true }
        })
        t.mock.method(globalThis, 'fetch', async () => new Response(stream, {headers: {'content-type': 'text/event-stream;charset=UTF-8'}}))
        const events = []
        await readStudyStream({}, '', event => events.push(event.type), {timeoutMs: 500})
        assert.deepEqual(events, ['start', terminal])
        assert.equal(cancelled, true)
    })
}

test('提前 EOF 不被当作成功', async t => {
    t.mock.method(globalThis, 'fetch', async () => new Response('data:{"type":"chunk"}\n\n', {headers: {'content-type': 'text/event-stream'}}))
    await assert.rejects(readStudyStream({}, '', () => {}), /未收到完成事件/)
})

test('握手不返回时超时，不会一直占用输入框', async t => {
    t.mock.method(globalThis, 'fetch', (_, {signal}) => new Promise((_, reject) => {
        signal.addEventListener('abort', () => reject(signal.reason), {once: true})
    }))
    await assert.rejects(readStudyStream({}, '', () => {}, {timeoutMs: 15}), /超时/)
})

test('认证失败的 JSON 不作为流读取', async t => {
    t.mock.method(globalThis, 'fetch', async () => Response.json({success: false}, {status: 401}))
    await assert.rejects(readStudyStream({}, '', () => {}), /登录已失效/)
})
