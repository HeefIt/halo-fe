const subjectTypes = {
    0: '混合题型',
    1: '单选题',
    2: '多选题',
    3: '判断题',
    4: '简答题'
}

export function getSubjectTypeLabel(type) {
    return subjectTypes[type] || '未知题型'
}

export function formatPracticeDate(value) {
    if (!value) return '暂无时间'
    const timestamp = typeof value === 'string' ? value.replace(/^(\d{4}-\d{2}-\d{2}) /, '$1T') : value
    const date = new Date(timestamp)
    if (Number.isNaN(date.getTime())) return '暂无时间'
    const pad = number => String(number).padStart(2, '0')
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export function formatPracticeTime(value) {
    const seconds = Math.max(0, Math.floor(Number(value) || 0))
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor(seconds % 3600 / 60)
    return `${hours ? `${hours}小时` : ''}${minutes}分${seconds % 60}秒`
}

export function getAccuracyPercent(value) {
    return Math.max(0, Math.min(100, Math.round(Number(value) || 0)))
}
