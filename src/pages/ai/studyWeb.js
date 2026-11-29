const githubOwner = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/
const githubPathSegment = /^[A-Za-z0-9_][A-Za-z0-9_.-]{0,99}$/
const visibleText = /^[^\p{Cc}\p{Cf}\p{Zl}\p{Zp}]+$/u
const isPathSegment = (segment) => typeof segment === 'string' && githubPathSegment.test(segment) && !segment.endsWith('.')
const isRepository = (owner, repo) => typeof owner === 'string' && githubOwner.test(owner) && isPathSegment(repo)
const webDomain = 'github.com'
const webOrigin = `https://${webDomain}/`

export const readStudyWebScope = (value) => {
    if (typeof value !== 'string') return ''
    const match = /^repo:([^/ ]+)\/([^/ ]+) path:(\S+)$/u.exec(value)
    if (!match || !isRepository(match[1], match[2])) return ''
    const prefix = match[3].replace(/\/$/, '')
    return prefix.split('/').every(isPathSegment) ? value : ''
}

export const buildStudyWebQuery = (input, scope) => {
    if (typeof input !== 'string' || !readStudyWebScope(scope)) return ''
    const terms = input.trim()
    if (!visibleText.test(terms)) return ''
    return `${terms} ${scope}`
}

export const readStudyWebConfirmationId = (response) => {
    const id = response?.data?.confirmationId
    if (response?.success !== true || typeof id !== 'string') return ''
    if (!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(id)) return ''
    return id
}

const readUtcInstant = (value) => {
    if (typeof value !== 'string') return ''
    const match = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})(?:\.\d{1,9})?Z$/.exec(value)
    if (!match) return ''
    const seconds = `${match[1]}Z`
    const epochMs = Date.parse(seconds)
    if (!Number.isFinite(epochMs) || `${new Date(epochMs).toISOString().slice(0, 19)}Z` !== seconds) return ''
    return value
}

export const readStudyWebReference = (item) => {
    if (item?.sourceType !== 'web' || item.domain !== webDomain) return null
    const {url, evidenceLevel} = item
    const title = typeof item.title === 'string' ? item.title.trim() : ''
    if (!title || (evidenceLevel !== 'summary' && evidenceLevel !== 'excerpt')) return null
    const readAt = readUtcInstant(item.readAt)
    if (!readAt || typeof url !== 'string' || !url.startsWith(webOrigin)) return null

    // Validate the wire URL without letting URL normalization hide ports or dot segments.
    const [owner, repo, blob, sha, ...docPath] = url.slice(webOrigin.length).split('/')
    if (!isRepository(owner, repo) || blob !== 'blob' || !/^[a-fA-F0-9]{40}$/.test(sha)) return null
    if (!docPath.length || !docPath.every(isPathSegment)) return null
    return {title, url, domain: webDomain, readAt, evidenceLevel}
}
