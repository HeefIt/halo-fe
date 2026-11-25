import test from 'node:test'
import assert from 'node:assert/strict'
import {
    readStudyReport,
    readStudySubjectContext,
    readStudyResourceId,
    runResultBody
} from '../src/pages/ai/agentPresentation.js'

test('同步、SSE done 和持久化历史共用正文；未知块不触发报告栏目', () => {
    const message = {version: 2, text: '只有一句提示。', blocks: [{type: 'future', items: [{}]}]}
    const history = readStudyReport(JSON.stringify(message))
    for (const packet of [{structuredResult: message}, {
        type: 'done',
        content: 'fallback',
        structuredResult: message
    }]) {
        assert.deepEqual(readStudyReport(runResultBody(packet)), history)
    }
    assert.equal(history.reply, message.text)
    assert.deepEqual([...history.questions, ...history.knowledge, ...history.plan, ...history.evidence], [])
})

test('仅正 Long 题卡可导航，链接由 ID 生成，来源不接受自定义地址', () => {
    const id = '9223372036854775807'
    const r = readStudyReport({
        version: 2, text: '试试这题', blocks: [
            {type: 'subjects', items: [{questionId: id, path: '/admin', title: '题目'}, {questionId: '../admin'}]},
            {type: 'references', items: [{title: '讲义', path: '/admin'}]}
        ]
    })
    assert.deepEqual(r.questions.map(q => q.path), [`/practice/${id}`])
    assert.equal(r.knowledge[0].path, '')
    assert.deepEqual(readStudySubjectContext({sourceType: 'subject', resourceId: id}), {
        sourceType: 'subject',
        resourceId: id
    })
    assert.equal(readStudyResourceId('9223372036854775808'), '')
    assert.equal(readStudySubjectContext({resourceId: id}), null)
})

test('旧报告 JSON 保持可读', () => {
    const r = readStudyReport('{"reply":"旧报告","overview":"概览","plan":[{"day":1,"title":"复习","tasks":["阅读"]}]}')
    assert.equal(r.reply, '旧报告')
    assert.deepEqual(r.plan[0].tasks, ['阅读'])
})
