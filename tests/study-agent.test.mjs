import test from 'node:test'
import assert from 'node:assert/strict'
import {
    readStudyAnswerReport,
    readStudyReport,
    readStudySubjectContext,
    readStudyResourceId,
    runResultBody
} from '../src/pages/ai/agentPresentation.js'
import {buildStudyWebQuery, readStudyWebConfirmationId, readStudyWebScope} from '../src/pages/ai/studyWeb.js'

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

const blogReference = {
    sourceType: 'blog',
    resourceId: '9007199254740993',
    title: ' 二叉树遍历 ',
    evidenceLevel: 'summary'
}
const blogMessage = (items = [blogReference]) => ({
    version: 2,
    text: '[正文中的链接](/admin)',
    blocks: [{type: 'references', items}]
})

test('博客摘要与正文节选在同步、SSE 和历史中使用同一站内路由，忽略任意地址字段', () => {
    const result = blogMessage([
        {...blogReference, path: '/admin', url: 'https://example.invalid/'},
        {...blogReference, resourceId: 42, title: '正文记录', evidenceLevel: 'excerpt', href: '//example.invalid/'}
    ])
    const history = readStudyAnswerReport({content: JSON.stringify(result)})
    for (const packet of [{structuredResult: result}, {type: 'done', structuredResult: result}]) {
        const live = readStudyAnswerReport({
            state: 'complete',
            content: runResultBody(packet),
            structuredResult: packet.structuredResult
        })
        assert.deepEqual(live, history)
    }
    assert.deepEqual(history.knowledge.map(({title, source, path, evidenceLabel}) => ({
        title,
        source,
        path,
        evidenceLabel
    })), [
        {title: '二叉树遍历', source: '站内博客', path: '/blog/article/9007199254740993', evidenceLabel: '摘要'},
        {title: '正文记录', source: '站内博客', path: '/blog/article/42', evidenceLabel: '正文节选'}
    ])
})

test('博客来源缺少合法类型、编号、标题或证据级别时只显示文字', () => {
    const invalid = [
        {sourceType: 'community'}, {sourceType: 'knowledge'}, {sourceType: 'BLOG'}, {sourceType: null},
        ...[null, 0, -1, 1.5, 9007199254740992, '042', '9223372036854775808', '42\n', '../admin', '42?query=x', ['42']]
            .map(resourceId => ({resourceId})),
        ...[null, ' ', 42, ['文章']].map(title => ({title})),
        ...[undefined, 'full', 'Summary', ['excerpt']].map(evidenceLevel => ({evidenceLevel}))
    ]
    const result = blogMessage(invalid.map(overrides => ({
        ...blogReference, path: '/blog/article/42', url: '/blog/article/42', ...overrides
    })))
    const report = readStudyReport(result)
    assert.equal(report.knowledge.length, invalid.length)
    assert.ok(report.knowledge.every(item => item.path === ''))
})

const momentReference = {
    sourceType: 'community', resourceId: '9223372036854775807', circleId: '17',
    title: '遍历讨论', evidenceLevel: 'excerpt'
}

test('社区来源与博客共用 V2 来源块，直达动态而非圈子', () => {
    const result = blogMessage([
        {...momentReference, path: '/community/17', url: 'https://example.invalid/'},
        blogReference
    ])
    const history = readStudyAnswerReport({content: JSON.stringify(result)})
    const live = readStudyAnswerReport({state: 'complete', content: result.text, structuredResult: result})
    assert.deepEqual(live, history)
    const [moment, blog] = live.knowledge
    assert.equal(moment.title, '遍历讨论')
    assert.equal(moment.source, '社区动态')
    assert.equal(moment.evidenceLabel, '正文节选')
    assert.equal(moment.path, '/community/9223372036854775807')
    assert.equal(blog.path, '/blog/article/9007199254740993')
})

test('社区动态缺少合法的动态或圈子 ID、标题或节选时，不接受备用地址', () => {
    const invalid = [
        {sourceType: 'Community'}, {title: '  '}, {title: ['遍历讨论']},
        {evidenceLevel: 'summary'}, {evidenceLevel: null},
        ...[undefined, '0', '17/18', '17#hash', -1, '9223372036854775808'].map(circleId => ({circleId})),
        ...[undefined, '017', '17?x=1', '17\n', '//outside.invalid', 9007199254740992].map(resourceId => ({resourceId}))
    ]
    const report = readStudyReport(blogMessage(invalid.map(overrides => ({
        ...momentReference, ...overrides, path: '/community/17', url: '/community/17'
    }))))
    assert.equal(report.knowledge.length, invalid.length)
    assert.ok(report.knowledge.every(item => item.path === ''))
    assert.equal(readStudyAnswerReport({content: JSON.stringify({citedKnowledge: [momentReference]})}).knowledge[0].path, '')
})

const webScope = 'repo:python/cpython path:Doc/'
const confirmationId = '46cf1803-c5a4-4ce4-b9b0-6fa7265021b6'
const commit = '0123456789abcdef'.repeat(2) + '01234567'
const webReference = {
    sourceType: 'web', title: 'Python 排序文档',
    url: `https://github.com/python/cpython/blob/${commit}/Doc/howto/sorting.rst`,
    domain: 'github.com', readAt: '2026-11-25T03:04:05.001234567Z', evidenceLevel: 'excerpt'
}

test('联网查询只组合手填词的 trim 结果和服务器范围，确认只接受成功的 UUID', () => {
    assert.equal(buildStudyWebQuery('  排序  稳定性 ', webScope), `排序  稳定性 ${webScope}`)
    assert.equal(buildStudyWebQuery(' ', webScope), '')
    assert.equal(buildStudyWebQuery('a\nb', webScope), '')
    assert.equal(buildStudyWebQuery(`a${String.fromCharCode(0x202e)}b`, webScope), '')
    assert.equal(readStudyWebScope('repo:example/project path:docs/reference'), 'repo:example/project path:docs/reference')
    for (const scope of ['', 'https://github.com/', 'repo:python/cpython path:../', `${webScope} OR repo:other/repo`]) {
        assert.equal(buildStudyWebQuery('排序', scope), '')
    }
    assert.equal(readStudyWebConfirmationId({success: true, data: {confirmationId}}), confirmationId)
    assert.equal(readStudyWebConfirmationId({success: false, data: {confirmationId}}), '')
    assert.equal(readStudyWebConfirmationId({success: true, data: {confirmationId: `${confirmationId} `}}), '')
    assert.equal(readStudyWebConfirmationId({success: true, data: {confirmationId: 'opaque'}}), '')
})

test('联网来源在同步、SSE 与历史中保留 URL、访问时间和实际取证层级', () => {
    const summaryUrl = `https://github.com/org/repo/blob/${commit}/docs/topic.md`
    const result = blogMessage([webReference, {
        ...webReference,
        url: summaryUrl,
        evidenceLevel: 'summary'
    }, blogReference])
    const history = readStudyAnswerReport({content: JSON.stringify(result)})
    for (const packet of [{structuredResult: result}, {type: 'done', structuredResult: result}]) {
        const live = readStudyAnswerReport({
            state: 'complete',
            content: runResultBody(packet),
            structuredResult: packet.structuredResult
        })
        assert.deepEqual(live, history)
    }
    assert.deepEqual(history.knowledge.slice(0, 2).map(({externalUrl, source, readAt, evidenceLabel}) => ({
        externalUrl,
        source,
        readAt,
        evidenceLabel
    })), [
        {externalUrl: webReference.url, source: 'github.com', readAt: webReference.readAt, evidenceLabel: '正文节选'},
        {externalUrl: summaryUrl, source: 'github.com', readAt: webReference.readAt, evidenceLabel: '搜索摘要'}
    ])
    assert.equal(history.knowledge[2].path, '/blog/article/9007199254740993')
})

test('联网来源拒绝歧义 URL、非固定提交、无效时间、域名错配和错误取证层级', () => {
    const {url} = webReference
    const rejectedUrls = [
        url.replace('https:', 'http:'), url.replace('github.com', 'github.com.example.invalid'),
        url.replace('github.com', 'raw.githubusercontent.com'), url.replace('github.com', 'github.com.'),
        url.replace('github.com', 'github.com:443'), url.replace('github.com', 'x@github.com'),
        url.replace('github.com', 'github.com@external.invalid'), url.replace('github.com/', 'github.com\\\\'),
        url.replace('python/cpython', 'python//cpython'), url.replace(`/blob/${commit}`, '/blob/main'),
        url.replace('/blob/', '/tree/'), url.replace(commit, commit.slice(1)),
        url.replace('/howto/', '/./'), url.replace('/howto/', '/../'), url.replace('/howto/', '/%2e%2E/'),
        url.replace('/howto/', '/foo%252Fbar/'), url.replace('/howto/', '/foo%20bar/'),
        url.replace('/Doc/howto/sorting.rst', ''), `${url}/`, `${url}?raw=1`, `${url}#L2`, `${url}\n`, ` ${url}`
    ]
    const invalid = [
        ...rejectedUrls.map(url => ({url})),
        ...[null, '2025-02-29T01:20:00Z', '2024-02-30T01:20:00Z', '2024-02-29T24:00:00Z', '2024-02-29', '2024-02-29T01:20:00'].map(readAt => ({readAt})),
        {title: ' '}, {title: ['标题']}, {evidenceLevel: 'full'}, {evidenceLevel: null}, {domain: 'github.com.evil.invalid'}, {domain: null}
    ]
    const report = readStudyReport(blogMessage(invalid.map(overrides => ({
        ...webReference,
        path: '/admin', ...overrides
    }))))
    assert.deepEqual(report.knowledge, [])
    assert.equal(readStudyReport(JSON.stringify({citedKnowledge: [webReference]})).knowledge[0].externalUrl, undefined)
    assert.equal(readStudyAnswerReport({state: 'complete', content: JSON.stringify(blogMessage([webReference]))}), null)
})

test('流式正文、非结构化完成包及正文嵌入的 V2 JSON 不产生来源卡', () => {
    const result = blogMessage()
    const json = JSON.stringify(result)
    assert.equal(readStudyAnswerReport({state: 'streaming', content: json, structuredResult: result}), null)
    assert.equal(readStudyAnswerReport({state: 'complete', content: json}), null)
    assert.equal(readStudyAnswerReport({content: `正文里夹带来源：${json}`}), null)
    assert.equal(readStudyAnswerReport({content: JSON.stringify(blogMessage([]))}).knowledge.length, 0)
})

test('旧报告 JSON 保持可读，不把旧字段或行动文本转为链接', () => {
    const r = readStudyReport(JSON.stringify({
        reply: '旧报告', overview: '概览', plan: [{day: 1, title: '复习', tasks: ['阅读']}],
        citedKnowledge: [{...blogReference, url: '/blog/article/42'}],
        recommendedQuestions: [{questionId: 42, title: '题目', path: '/practice/42'}],
        nextActions: [{label: '浏览博客', path: '/blog/list'}, '复盘练习']
    }))
    assert.equal(r.reply, '旧报告')
    assert.deepEqual(r.plan[0].tasks, ['阅读'])
    assert.equal(r.knowledge[0].path, '')
    assert.equal(r.questions[0].path, '')
    assert.deepEqual(r.actions.map(action => action.label), ['浏览博客', '复盘练习'])
    assert.ok(r.actions.every(action => !action.path))
})
