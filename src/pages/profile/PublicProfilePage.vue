<template>
  <div class="public-profile-page app-shell app-shell--internal" :class="{ 'is-dark': themeStore.isDark }">
    <Header />

    <main class="profile-main">
      <div class="back-row">
        <RouterLink :to="backLink.to" class="back-link">
          <span aria-hidden="true">←</span>
          {{ backLink.label }}
        </RouterLink>
      </div>

      <template v-if="profile">
        <section class="identity-panel" aria-labelledby="profile-name">
          <img v-if="profile.avatar" :src="profile.avatar" alt="" class="profile-avatar" />
          <span v-else class="profile-avatar avatar-fallback" aria-hidden="true">{{ displayName.charAt(0).toUpperCase() }}</span>
          <div class="identity-copy">
            <div class="identity-name">
              <h1 id="profile-name">{{ displayName }}</h1>
              <span v-if="profile.userName" class="identity-handle">@{{ profile.userName }}</span>
            </div>
            <p v-if="profile.introduce?.trim()" class="identity-intro">{{ profile.introduce }}</p>
            <p v-if="joinedDate" class="identity-date">加入于 {{ joinedDate }}</p>
          </div>
        </section>

        <section class="content-panel" aria-label="作者发布的内容">
          <div class="profile-tabs" role="tablist" aria-label="作者内容类型" @keydown="handleTabKeydown">
            <button
              v-for="tab in tabs"
              :id="`profile-tab-${tab.id}`"
              :key="tab.id"
              type="button"
              class="profile-tab"
              role="tab"
              :tabindex="activeTab === tab.id ? 0 : -1"
              :aria-selected="activeTab === tab.id"
              :aria-controls="`profile-panel-${tab.id}`"
              @click="selectTab(tab.id)"
            >
              {{ tab.label }}
              <span v-if="feeds[tab.id].page" class="tab-count">{{ feeds[tab.id].total }}</span>
            </button>
          </div>

          <section
            v-for="tab in tabs"
            v-show="activeTab === tab.id"
            :id="`profile-panel-${tab.id}`"
            :key="tab.id"
            class="tab-panel"
            role="tabpanel"
            :aria-labelledby="`profile-tab-${tab.id}`"
            :aria-busy="feeds[tab.id].loading"
            tabindex="0"
          >
            <p v-if="feeds[tab.id].loading && !feeds[tab.id].page" class="profile-state" role="status">
              正在加载{{ tab.label }}…
            </p>

            <template v-else-if="feeds[tab.id].items.length">
              <template v-if="tab.id === 'moments'">
                <article v-for="moment in feeds.moments.items" :key="moment.id" class="content-entry">
                  <RouterLink class="entry-link moment-link" :to="getContentLink(`/community/${moment.id}`)">
                    <div class="moment-meta">
                      <span class="circle-badge">
                        <span class="circle-icon" aria-hidden="true">
                          <img v-if="isCircleImage(moment.circleIcon)" :src="moment.circleIcon" alt="" />
                          <span v-else>{{ getCircleVisualText(moment.circleIcon, moment.circleName) }}</span>
                        </span>
                        {{ moment.circleName || '默认圈子' }}
                      </span>
                      <span v-if="moment.displayTime" class="entry-time">{{ moment.displayTime }}</span>
                    </div>
                    <p class="moment-preview">{{ moment.content || `分享了 ${moment.pictures?.length || 1} 张图片` }}</p>
                    <div v-if="moment.pictures?.length" class="moment-images">
                      <div v-for="(picture, index) in moment.pictures.slice(0, 3)" :key="index" class="moment-thumb">
                        <img :src="picture" :alt="`动态图片 ${index + 1}`" loading="lazy" />
                        <span v-if="index === 2 && moment.pictures.length > 3" class="thumb-more">
                          +{{ moment.pictures.length - 3 }}
                        </span>
                      </div>
                    </div>
                    <div class="moment-footer">
                      <span>评论 {{ moment.commentCount || 0 }}</span>
                      <span class="entry-cta">查看讨论</span>
                    </div>
                  </RouterLink>
                </article>
              </template>

              <template v-else>
                <div class="list-tools">
                  <RouterLink class="text-link" :to="allBlogsLink">查看全部</RouterLink>
                </div>
                <article v-for="blog in feeds.blogs.items" :key="blog.id" class="content-entry blog-entry">
                  <RouterLink class="entry-link blog-link" :to="getContentLink(`/blog/article/${blog.id}`)">
                    <div class="blog-copy">
                      <h2>{{ blog.displayTitle }}</h2>
                      <p v-if="blog.displaySummary" class="blog-summary">{{ blog.displaySummary }}</p>
                      <div class="blog-meta">
                        <span v-if="blog.categoryName" class="blog-category">{{ blog.categoryName }}</span>
                        <span v-if="blog.displayDate">{{ blog.displayDate }}</span>
                        <span>{{ formatNumber(blog.viewCount) }} 阅读</span>
                        <span>{{ formatNumber(blog.likeCount) }} 点赞</span>
                        <span>{{ formatNumber(blog.commentCount) }} 评论</span>
                      </div>
                    </div>
                    <img v-if="blog.coverImage" :src="blog.coverImage" alt="" class="blog-cover" loading="lazy" />
                  </RouterLink>
                  <RouterLink v-if="isOwnProfile" class="text-link edit-link" :to="getContentLink(`/blog/edit/${blog.id}`)">
                    编辑
                  </RouterLink>
                </article>
              </template>
            </template>

            <p v-else-if="!feeds[tab.id].error" class="profile-state">还没有公开{{ tab.label }}。</p>

            <div v-if="feeds[tab.id].error" class="list-feedback">
              <p role="status">{{ feeds[tab.id].error }}</p>
              <button type="button" class="outline-button" @click="loadEntries(tab.id)">重试</button>
            </div>
            <div v-else-if="feeds[tab.id].items.length && feeds[tab.id].items.length < feeds[tab.id].total" class="list-more">
              <button type="button" class="outline-button" :disabled="feeds[tab.id].loading" @click="loadEntries(tab.id)">
                {{ feeds[tab.id].loading ? '加载中…' : `加载更多${tab.label}` }}
              </button>
            </div>
          </section>
        </section>
      </template>

      <p v-else-if="profileLoading" class="identity-panel profile-state" role="status">正在加载作者资料…</p>
      <div v-else class="identity-panel profile-state">
        <p role="status">{{ profileError }}</p>
        <button type="button" class="outline-button" @click="loadProfile">重试</button>
      </div>
    </main>
  </div>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Header from '@/layouts/AppHeader.vue'
import { useThemeStore } from '@/stores/modules/theme'
import { useUserStore } from '@/stores/modules/user'
import { authApi } from '@/api/modules/auth'
import { shareApi } from '@/api/modules/share'
import { blogApi } from '@/api/modules/blog'

const route = useRoute()
const router = useRouter()
const themeStore = useThemeStore()
const userStore = useUserStore()

const tabs = [
  { id: 'moments', label: '动态' },
  { id: 'blogs', label: '博客' }
]
const backOptions = {
  CommunityDetail: { label: '返回动态详情', tab: 'moments' },
  Community: { label: '返回圈子社区', tab: 'moments' },
  BlogDetail: { label: '返回文章详情', tab: 'blogs' },
  BlogList: { label: '返回博客列表', tab: 'blogs' },
  BlogHome: { label: '返回博客首页', tab: 'blogs' }
}
const defaultBack = { to: '/community', label: '返回圈子社区', tab: 'moments' }
const pageSize = 6

const makeFeed = () => ({ items: [], total: 0, page: 0, loading: false, error: '' })
const feeds = reactive({ moments: makeFeed(), blogs: makeFeed() })
const profile = ref(null)
const profileLoading = ref(false)
const profileError = ref('')
let profileRequest = 0

const backLink = computed(() => {
  const value = route.query.back
  if (typeof value !== 'string' || !/^\/(?![\\/])/.test(value)) return defaultBack

  const target = router.resolve(value)
  if (!Object.hasOwn(backOptions, target.name)) return defaultBack

  return { ...backOptions[target.name], to: target.fullPath }
})

const activeTab = computed(() => {
  const tab = route.query.tab
  return tabs.some(item => item.id === tab) ? tab : backLink.value.tab
})
const displayName = computed(() => profile.value?.nickName || profile.value?.userName || '用户')
const isOwnProfile = computed(() => String(userStore.userId) === String(route.params.id))
const allBlogsLink = computed(() => ({
  path: '/blog/list',
  query: { authorId: route.params.id, authorName: displayName.value, back: route.fullPath }
}))
const joinedDate = computed(() => formatDate(profile.value?.createdTime))

const selectTab = (id) => {
  if (id === activeTab.value) return
  router.replace({ query: { ...route.query, tab: id }, hash: route.hash })
}

const handleTabKeydown = (event) => {
  const tabButtons = Array.from(event.currentTarget.querySelectorAll('[role="tab"]'))
  const current = tabButtons.indexOf(event.target)
  if (current < 0) return

  let next
  if (event.key === 'ArrowRight') next = (current + 1) % tabs.length
  else if (event.key === 'ArrowLeft') next = (current - 1 + tabs.length) % tabs.length
  else if (event.key === 'Home') next = 0
  else if (event.key === 'End') next = tabs.length - 1
  else return

  event.preventDefault()
  selectTab(tabs[next].id)
  tabButtons[next].focus()
}

const getContentLink = (path) => ({ path, query: { back: route.fullPath } })

const parseDate = (value) => {
  if (value == null || value === '') return null
  const timestamp = typeof value === 'string'
    ? value.trim().replace(/^(\d{4}-\d{2}-\d{2})\s+(?=\d{2}:\d{2})/, '$1T')
    : value
  const date = new Date(timestamp)
  return Number.isNaN(date.getTime()) ? null : date
}

const twoDigits = (value) => String(value).padStart(2, '0')
const formatCalendarDate = (date) => `${date.getFullYear()}-${twoDigits(date.getMonth() + 1)}-${twoDigits(date.getDate())}`
const formatDate = (value) => {
  const date = parseDate(value)
  return date ? formatCalendarDate(date) : ''
}

const formatMomentTime = (value) => {
  const date = parseDate(value)
  if (!date) return ''

  const minuteMs = 60 * 1000
  const hourMs = 60 * minuteMs
  const dayMs = 24 * hourMs
  const age = Date.now() - date.getTime()
  if (age >= 0) {
    if (age < minuteMs) return '刚刚'
    if (age < hourMs) return `${Math.floor(age / minuteMs)} 分钟前`
    if (age < dayMs) return `${Math.floor(age / hourMs)} 小时前`
    if (age < 7 * dayMs) return `${Math.floor(age / dayMs)} 天前`
  }

  return `${formatCalendarDate(date)} ${twoDigits(date.getHours())}:${twoDigits(date.getMinutes())}`
}

const formatNumber = (value) => {
  const count = Number(value) || 0
  if (count >= 10000) return `${(count / 10000).toFixed(1)}万`
  return count.toLocaleString('zh-CN')
}

const getPlainText = (value) => {
  const raw = String(value || '').trim()
  if (!raw) return ''

  const decoder = document.createElement('textarea')
  decoder.innerHTML = raw
  let text = decoder.value
  if (/<\/?[a-z][\s\S]*>/i.test(text)) {
    const template = document.createElement('template')
    template.innerHTML = text
    text = template.content.textContent || ''
  }

  return text
    .replace(/^\s{0,3}#{1,6}\s+/gm, '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\s+/g, ' ')
    .trim()
}

const normalizeBlog = (blog) => ({
  ...blog,
  coverImage: blog.coverImage || blog.cover_image || '',
  displayTitle: getPlainText(blog.title) || '未命名文章',
  displaySummary: getPlainText(blog.summary),
  displayDate: formatDate(blog.publishTime || blog.publish_time || blog.createdTime || blog.created_time)
})

const isCircleImage = (icon) => {
  if (!icon || typeof icon !== 'string') return false
  const value = icon.trim()
  return /^https?:\/\//i.test(value) || /^data:image\//i.test(value) || value.startsWith('/')
}

const getCircleVisualText = (icon, circleName) => {
  const value = typeof icon === 'string' ? icon.trim() : ''
  if (value && value.length <= 4 && !isCircleImage(value)) return value
  return (circleName || '圈').charAt(0)
}

const loadEntries = async (tab) => {
  const feed = feeds[tab]
  if (feed.loading) return

  const request = profileRequest
  const authorId = route.params.id
  const pageNum = feed.page + 1
  feed.loading = true
  feed.error = ''
  try {
    const isBlog = tab === 'blogs'
    const response = isBlog
      ? await blogApi.getArticlePage({ authorId, pageNum, pageSize })
      : await shareApi.getMomentPage({ userId: authorId, pageNum, pageSize })
    if (request !== profileRequest) return
    const label = isBlog ? '博客' : '动态'
    if (response?.success === false || response?.code !== 200) {
      throw new Error(response?.message || `${label}加载失败`)
    }

    const rows = response.data?.result || []
    const items = isBlog ? rows.map(normalizeBlog) : rows.map(moment => ({ ...moment, displayTime: formatMomentTime(moment.createdTime) }))
    feed.items = [...feed.items, ...items]
    // An empty page means there is nothing else to append, even if the server's total has changed.
    feed.total = rows.length ? Number(response.data?.total ?? feed.items.length) : feed.items.length
    feed.page = pageNum
  } catch (error) {
    if (request === profileRequest) {
      feed.error = error.message || '内容加载失败，请重试'
    }
  } finally {
    if (request === profileRequest) feed.loading = false
  }
}

const loadProfile = async () => {
  const request = ++profileRequest
  const id = route.params.id
  profile.value = null
  profileError.value = ''
  feeds.moments = makeFeed()
  feeds.blogs = makeFeed()
  profileLoading.value = true
  try {
    const response = await authApi.getUserInfo(id)
    if (request !== profileRequest) return
    if (response?.success === false || response?.code !== 200 || !response.data) {
      throw new Error(response?.message || '无法加载作者资料')
    }

    profile.value = response.data
    loadEntries('moments')
    loadEntries('blogs')
  } catch (error) {
    if (request === profileRequest) {
      profileError.value = error.message || '作者资料加载失败，请重试'
    }
  } finally {
    if (request === profileRequest) profileLoading.value = false
  }
}

watch(() => route.params.id, (id) => {
  if (id) loadProfile()
}, { immediate: true })
</script>

<style scoped>
.public-profile-page {
  --profile-bg: #f3f6fa;
  --profile-surface: #fff;
  --profile-muted: #f8fafc;
  --profile-line: #dce4ee;
  --profile-text: #172033;
  --profile-subtle: #667085;
  --profile-accent: #ef6f61;
  --profile-accent-text: #ae4036;
  --profile-accent-soft: color-mix(in srgb, var(--profile-accent) 9%, var(--profile-surface));
  --profile-radius: 6px;
  --profile-header-height: 68px;
  --profile-inset: clamp(14px, 3vw, 26px);
  min-height: 100vh;
  background: var(--profile-bg);
  color: var(--profile-text);
}

.public-profile-page.is-dark {
  --profile-bg: #0d1728;
  --profile-surface: #14233a;
  --profile-muted: #182942;
  --profile-line: rgba(178, 197, 226, 0.2);
  --profile-text: #f6f8fc;
  --profile-subtle: #aebcd0;
  --profile-accent: #ff8c7d;
  --profile-accent-text: #ffad9f;
}

.profile-main {
  width: min(960px, calc(100% - 32px));
  margin: 0 auto;
  padding: calc(var(--profile-header-height) + 18px) 0 48px;
}

.back-row {
  margin-bottom: 14px;
}

.back-link,
.outline-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  min-height: 38px;
  padding: 6px 13px;
  border: 1px solid var(--profile-line);
  border-radius: var(--profile-radius);
  background: var(--profile-surface);
  color: var(--profile-text);
  font-size: 13px;
  font-weight: 650;
}

.back-link:hover,
.outline-button:hover:not(:disabled) {
  border-color: var(--profile-accent);
  background: var(--profile-accent-soft);
  color: var(--profile-accent-text);
}

.outline-button:disabled {
  cursor: not-allowed;
  opacity: 0.6;
}

.identity-panel,
.content-panel {
  border: 1px solid var(--profile-line);
  border-radius: 8px;
  background: var(--profile-surface);
}

.identity-panel {
  display: flex;
  align-items: flex-start;
  gap: clamp(12px, 3vw, 20px);
  margin: 0 0 16px;
  padding: var(--profile-inset);
}

.profile-avatar {
  display: grid;
  place-items: center;
  width: clamp(54px, 11vw, 76px);
  height: clamp(54px, 11vw, 76px);
  flex-shrink: 0;
  border: 1px solid var(--profile-line);
  border-radius: 8px;
  background: var(--profile-muted);
  object-fit: cover;
}

.avatar-fallback {
  color: var(--profile-accent-text);
  font-size: 22px;
  font-weight: 750;
}

.identity-copy {
  min-width: 0;
  align-self: center;
  overflow-wrap: anywhere;
}

.identity-name {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 2px 10px;
}

.identity-name h1 {
  margin: 0;
  font-size: clamp(20px, 3.1vw, 28px);
  line-height: 1.24;
}

.identity-handle,
.identity-date {
  color: var(--profile-subtle);
  font-size: 13px;
}

.identity-intro {
  max-width: 65ch;
  margin: 8px 0 0;
  font-size: 14px;
  white-space: pre-wrap;
}

.identity-date {
  margin: 6px 0 0;
}

.profile-tabs {
  display: flex;
  gap: 20px;
  padding: 0 var(--profile-inset);
  border-bottom: 1px solid var(--profile-line);
}

.profile-tab {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 47px;
  padding: 0 6px;
  border-bottom: 2px solid transparent;
  color: var(--profile-subtle);
  font-size: 14px;
  font-weight: 700;
}

.profile-tab:hover,
.profile-tab[aria-selected='true'] {
  color: var(--profile-accent-text);
}

.profile-tab[aria-selected='true'] {
  border-bottom-color: var(--profile-accent-text);
}

.tab-count {
  padding: 1px 5px;
  border-radius: 4px;
  background: var(--profile-muted);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
}

.profile-tab[aria-selected='true'] .tab-count {
  background: var(--profile-accent-soft);
}

.tab-panel {
  padding: 0 var(--profile-inset);
}

.content-entry + .content-entry {
  border-top: 1px solid var(--profile-line);
}

.entry-link {
  display: block;
  padding: 16px 0;
  color: var(--profile-text);
}

.entry-link:hover .entry-cta,
.entry-link:hover h2,
.text-link:hover {
  color: var(--profile-accent-text);
  text-decoration: underline;
  text-underline-offset: 3px;
}

.moment-meta,
.moment-footer,
.blog-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 10px;
}

.moment-meta,
.moment-footer {
  justify-content: space-between;
}

.circle-badge,
.blog-category {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 2px 7px;
  border-radius: 4px;
  background: var(--profile-accent-soft);
  color: var(--profile-accent-text);
  font-size: 12px;
  font-weight: 650;
  overflow-wrap: anywhere;
}

.circle-icon {
  display: grid;
  width: 19px;
  height: 19px;
  flex-shrink: 0;
  place-items: center;
  overflow: hidden;
  border-radius: 4px;
  background: var(--profile-surface);
}

.circle-icon img,
.moment-thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.entry-time,
.moment-footer,
.blog-meta {
  color: var(--profile-subtle);
  font-size: 12px;
}

.entry-time {
  white-space: nowrap;
}

.moment-preview,
.blog-summary {
  display: -webkit-box;
  overflow: hidden;
  overflow-wrap: anywhere;
  -webkit-box-orient: vertical;
}

.moment-preview {
  margin: 8px 0;
  white-space: pre-wrap;
  -webkit-line-clamp: 3;
}

.moment-images {
  display: flex;
  gap: 6px;
  margin: 8px 0;
}

.moment-thumb {
  position: relative;
  width: clamp(52px, 18vw, 96px);
  aspect-ratio: 1;
  overflow: hidden;
  border: 1px solid var(--profile-line);
  border-radius: var(--profile-radius);
  background: var(--profile-muted);
}

.thumb-more {
  position: absolute;
  inset: auto 4px 4px auto;
  padding: 1px 5px;
  border-radius: 4px;
  background: rgba(15, 23, 42, 0.8);
  color: #fff;
  font-size: 12px;
}

.entry-cta,
.text-link {
  color: var(--profile-accent-text);
  font-size: 13px;
  font-weight: 650;
}

.list-tools {
  display: flex;
  justify-content: flex-end;
  padding: 10px 0 0;
}

.blog-link {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.blog-copy {
  min-width: 0;
}

.blog-copy h2 {
  margin: 0;
  font-size: 17px;
  line-height: 1.45;
  overflow-wrap: anywhere;
}

.blog-summary {
  max-width: 70ch;
  margin: 5px 0 0;
  color: var(--profile-subtle);
  font-size: 14px;
  -webkit-line-clamp: 2;
}

.blog-meta {
  margin-top: 8px;
}

.blog-category {
  background: var(--profile-muted);
  color: var(--profile-subtle);
}

.blog-cover {
  width: clamp(68px, 15vw, 104px);
  aspect-ratio: 3 / 2;
  flex-shrink: 0;
  border: 1px solid var(--profile-line);
  border-radius: var(--profile-radius);
  object-fit: cover;
}

.blog-entry:has(.edit-link) .blog-link {
  padding-bottom: 6px;
}

.edit-link {
  display: inline-flex;
  align-items: center;
  min-height: 28px;
  margin-bottom: 8px;
}

.profile-state,
.list-feedback,
.list-more {
  margin: 0;
  padding: 24px 8px;
  color: var(--profile-subtle);
  font-size: 14px;
  text-align: center;
}

.identity-panel.profile-state,
.list-feedback {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
}

.list-feedback p,
.profile-state p {
  margin: 0;
}

.list-more {
  padding-top: 8px;
}

button:focus-visible,
a:focus-visible,
.tab-panel:focus-visible {
  outline: 2px solid var(--profile-accent-text);
  outline-offset: 2px;
}

@media (max-width: 560px) {
  .profile-main {
    width: calc(100% - 24px);
  }

  .identity-name {
    flex-direction: column;
    align-items: flex-start;
  }

  .profile-tabs {
    gap: 14px;
  }

  .moment-meta {
    justify-content: flex-start;
  }
}
</style>
