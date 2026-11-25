<template>
  <div class="profile-page app-shell app-shell--internal">
    <header class="profile-header">
      <div class="profile-header-title">
        <button type="button" class="quiet-action" @click="router.back()">
          <ArrowLeft aria-hidden="true"/>
          返回
        </button>
        <h1>个人中心</h1>
      </div>
      <RouterLink class="quiet-action" to="/home">
        <House aria-hidden="true"/>
        首页
      </RouterLink>
    </header>

    <main class="profile-main">
      <section class="profile-identity" aria-label="个人资料">
        <button
            v-if="userStore.userAvatar"
            type="button"
            class="profile-avatar"
            aria-label="预览头像"
            @click="imagePreviewVisible = true"
        >
          <img :src="userStore.userAvatar" alt=""/>
        </button>
        <span v-else class="profile-avatar" aria-hidden="true">{{ avatarText }}</span>

        <div class="identity-copy">
          <div class="identity-title">
            <h2>{{ displayName }}</h2>
            <span v-if="userStore.isAdmin" class="identity-role">管理员</span>
          </div>
          <p v-if="currentUser.userName" class="identity-handle">@{{ currentUser.userName }}</p>
          <p v-if="currentUser.introduce" class="identity-intro">{{ currentUser.introduce }}</p>
        </div>

        <button type="button" class="outline-action edit-profile" @click="openProfileEditor">
          <Edit aria-hidden="true"/>
          编辑资料
        </button>
      </section>

      <div class="profile-surface">
        <nav class="profile-tabs" aria-label="个人中心内容">
          <button
              type="button"
              :aria-pressed="activeTab === 'overview'"
              @click="activeTab = 'overview'"
          >学习与创作
          </button>
          <button
              type="button"
              :aria-pressed="activeTab === 'settings'"
              @click="activeTab = 'settings'"
          >账号设置
          </button>
        </nav>

        <div v-if="activeTab === 'overview'" class="profile-content">
          <section aria-labelledby="learning-title">
            <h2 id="learning-title" class="section-title">学习记录</h2>
            <dl class="learning-summary">
              <div class="learning-metric">
                <dt>累计解题</dt>
                <dd v-if="sections.totals.loading" class="section-message" role="status">正在加载累计解题…</dd>
                <dd v-else-if="sections.totals.error" class="section-message">
                  暂时无法加载累计解题
                  <button type="button" class="text-action" @click="fetchTotals">重试</button>
                </dd>
                <dd v-else class="metric-values">
                  <span><strong>{{ sections.totals.data.solved }}</strong> 题</span>
                  <span>共尝试 {{ sections.totals.data.attempted }} 题</span>
                </dd>
              </div>
              <div class="learning-metric">
                <dt>今日练习</dt>
                <dd v-if="sections.today.loading" class="section-message" role="status">正在加载今日练习…</dd>
                <dd v-else-if="sections.today.error" class="section-message">
                  暂时无法加载今日练习
                  <button type="button" class="text-action" @click="fetchToday">重试</button>
                </dd>
                <dd v-else class="metric-values">
                  <span><strong>{{ sections.today.data.problemCount }}</strong> 题</span>
                  <span>正确率 {{ sections.today.data.accuracy }}</span>
                  <span>{{ sections.today.data.totalScore }} 分</span>
                </dd>
              </div>
            </dl>

            <div class="section-heading recent-heading">
              <h3>最近练习</h3>
              <RouterLink class="text-action" to="/practice-history">查看全部</RouterLink>
            </div>
            <p v-if="sections.practice.loading" class="section-message list-message" role="status">正在加载练习记录…</p>
            <p v-else-if="sections.practice.error" class="section-message list-message">
              暂时无法加载练习记录
              <button type="button" class="text-action" @click="fetchPracticeRecords">重试</button>
            </p>
            <ul v-else-if="sections.practice.data.length" class="profile-list">
              <li v-for="record in sections.practice.data" :key="record.id">
                <RouterLink class="profile-list-row" :to="`/practice-history/${record.id}`">
                  <span class="row-title">{{ record.title }}</span>
                  <span class="row-meta practice-meta">
                    <span :class="{ 'record-completed': record.completed }">{{
                        record.completed ? '已完成' : '进行中'
                      }}</span>
                    <span>正确率 {{ record.accuracy }}</span>
                    <time v-if="record.date" :datetime="record.date">{{ formatDate(record.date) }}</time>
                  </span>
                </RouterLink>
              </li>
            </ul>
            <p v-else class="section-message list-message">
              暂无练习记录。
              <RouterLink class="text-action" to="/home/questions">去题库刷题</RouterLink>
            </p>
          </section>

          <section class="articles-section" aria-labelledby="articles-title">
            <div class="section-heading">
              <div class="article-heading">
                <h2 id="articles-title" class="section-title">我的文章</h2>
                <span v-if="sections.articles.data && !sections.articles.error" class="article-count">
                  {{ sections.articles.data.total }} 篇
                </span>
              </div>
              <div class="section-actions">
                <RouterLink v-if="currentUser.id" class="text-action" :to="myArticlesRoute">全部文章</RouterLink>
                <RouterLink class="text-action" to="/blog/write">写文章</RouterLink>
              </div>
            </div>
            <p v-if="sections.articles.loading" class="section-message list-message" role="status">正在加载文章…</p>
            <p v-else-if="sections.articles.error" class="section-message list-message">
              暂时无法加载文章
              <button type="button" class="text-action" @click="fetchBlogArticles">重试</button>
            </p>
            <ul v-else-if="sections.articles.data.items.length" class="profile-list">
              <li v-for="article in sections.articles.data.items" :key="article.id">
                <RouterLink class="profile-list-row" :to="`/blog/article/${article.id}`">
                  <span class="row-title">{{ article.title }}</span>
                  <time v-if="article.date" class="row-meta" :datetime="article.date">{{
                      formatDate(article.date)
                    }}
                  </time>
                </RouterLink>
              </li>
            </ul>
            <p v-else class="section-message list-message">还没有发布文章。</p>
          </section>
        </div>

        <div v-else class="profile-content profile-settings">
          <section class="settings-section" aria-labelledby="edit-title">
            <div class="section-heading settings-heading">
              <h2 id="edit-title" class="section-title">个人资料</h2>
              <button type="button" class="outline-action" :disabled="uploadingAvatar || savingProfile"
                      @click="avatarInput?.click()">
                <Picture aria-hidden="true"/>
                {{ uploadingAvatar ? '上传中…' : '更换头像' }}
              </button>
              <input ref="avatarInput" type="file" accept="image/jpeg,image/png,image/gif,image/webp" hidden
                     @change="uploadAvatar"/>
            </div>
            <form class="settings-form" @submit.prevent="saveProfile">
              <label class="field">
                <span>昵称</span>
                <input ref="nicknameInput" v-model.trim="settingsForm.nickName" maxlength="20" autocomplete="nickname"
                       required/>
              </label>
              <label class="field">
                <span>手机号</span>
                <input v-model.trim="settingsForm.phone" type="tel" maxlength="20" autocomplete="tel"/>
              </label>
              <label class="field">
                <span>性别</span>
                <HaloSelect v-model="settingsForm.sex" nullable aria-label="性别">
                  <el-option value="" label="未设置"/>
                  <el-option :value="1" label="男"/>
                  <el-option :value="2" label="女"/>
                </HaloSelect>
              </label>
              <label class="field field-wide">
                <span>个人简介</span>
                <textarea v-model.trim="settingsForm.introduce" maxlength="160" rows="3"
                          placeholder="介绍一下你的学习方向或近期目标"/>
              </label>
              <div class="form-actions">
                <button type="submit" class="primary-action" :disabled="savingProfile || uploadingAvatar">
                  {{ savingProfile ? '保存中…' : '保存修改' }}
                </button>
              </div>
            </form>
          </section>

          <section class="settings-section" aria-labelledby="account-title">
            <h2 id="account-title" class="section-title">账号信息</h2>
            <dl class="account-list">
              <div v-for="item in accountDetails" :key="item.label">
                <dt>{{ item.label }}</dt>
                <dd>{{ item.value }}</dd>
              </div>
            </dl>
          </section>

          <section class="settings-section appearance-section" aria-labelledby="appearance-title">
            <h2 id="appearance-title" class="section-title">外观</h2>
            <div class="theme-options" role="group" aria-label="主题模式">
              <button
                  v-for="option in themeOptions"
                  :key="option.value"
                  type="button"
                  :aria-pressed="themeStore.themePreference === option.value"
                  @click="themeStore.setThemePreference(option.value)"
              >{{ option.label }}
              </button>
            </div>
          </section>
        </div>
      </div>
    </main>

    <el-dialog v-model="imagePreviewVisible" title="头像预览" width="min(420px, calc(100vw - 32px))">
      <img v-if="userStore.userAvatar" :src="userStore.userAvatar" :alt="`${displayName}的头像`" class="preview-image"/>
    </el-dialog>
  </div>
</template>

<script setup>
import HaloSelect from '@/components/HaloSelect.vue'
import {computed, nextTick, onMounted, reactive, ref} from 'vue'
import {RouterLink, useRouter} from 'vue-router'
import {ArrowLeft, Edit, House, Picture} from '@element-plus/icons-vue'
import {ElMessage} from 'element-plus'
import {blogApi} from '@/api/modules/blog'
import {fileApi} from '@/api/modules/file'
import {getPracticeSessionPage} from '@/api/modules/question/practiceSession'
import {
  getAttemptedProblemsCount,
  getDailyStatistics,
  getSolvedProblemsCount
} from '@/api/modules/question/subject'
import {useThemeStore} from '@/stores/modules/theme'
import {useUserStore} from '@/stores/modules/user'

const router = useRouter()
const userStore = useUserStore()
const themeStore = useThemeStore()

const activeTab = ref('overview')
const imagePreviewVisible = ref(false)
const uploadingAvatar = ref(false)
const savingProfile = ref(false)
const nicknameInput = ref(null)
const avatarInput = ref(null)

const sections = reactive({
  totals: {loading: true, error: false, data: null},
  today: {loading: true, error: false, data: null},
  practice: {loading: true, error: false, data: null},
  articles: {loading: true, error: false, data: null}
})

const currentUser = computed(() => userStore.userInfo || {})
const displayName = computed(() => currentUser.value.nickName || currentUser.value.userName || '学习者')
const avatarText = computed(() => Array.from(displayName.value)[0]?.toUpperCase() || '学')
const myArticlesRoute = computed(() => ({
  path: '/blog/list',
  query: {authorId: currentUser.value.id, authorName: displayName.value, back: '/profile'}
}))
const accountDetails = computed(() => [
  {label: '用户名', value: currentUser.value.userName || '未设置'},
  {label: '邮箱', value: currentUser.value.email || '未绑定'},
  {label: '用户 ID', value: currentUser.value.id || '—'},
  {label: '账号状态', value: !currentUser.value.id ? '—' : Number(currentUser.value.status) === 1 ? '已禁用' : '正常'},
  {label: '注册时间', value: formatDateTime(currentUser.value.createdTime)},
  {label: '最近更新', value: formatDateTime(currentUser.value.updateTime)}
])
const themeOptions = [
  {value: 'light', label: '浅色'},
  {value: 'dark', label: '深色'},
  {value: 'system', label: '跟随系统'}
]
const settingsForm = reactive({nickName: '', phone: '', sex: null, introduce: ''})

const openProfileEditor = async () => {
  activeTab.value = 'settings'
  await nextTick()
  nicknameInput.value?.focus()
}

const syncSettingsForm = () => {
  settingsForm.nickName = currentUser.value.nickName || ''
  settingsForm.phone = currentUser.value.phone || ''
  settingsForm.sex = currentUser.value.sex ?? null
  settingsForm.introduce = currentUser.value.introduce || ''
}

const uploadAvatar = async (event) => {
  const input = event.target
  const file = input.files?.[0]
  input.value = ''
  const userId = currentUser.value.id
  if (!file || uploadingAvatar.value || savingProfile.value || !userId) return

  const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp']
  if (!validTypes.includes(file.type)) {
    ElMessage.error('请上传 jpg、png、gif 或 webp 图片')
    return
  }
  if (file.size > 5 * 1024 * 1024) {
    ElMessage.error('头像大小不能超过 5MB')
    return
  }

  uploadingAvatar.value = true
  try {
    const response = await fileApi.uploadImage(file, '用户头像')
    const avatar = response?.data?.filePath
    if (response?.code !== 200 || !avatar) {
      ElMessage.error(response?.message || '头像上传失败')
      return
    }
    const saved = await userStore.updateUserInfo({id: userId, avatar})
    if (saved) await userStore.getUserInfo(userId)
  } catch (error) {
    console.error('头像上传失败:', error)
    ElMessage.error('头像上传失败，请稍后重试')
  } finally {
    uploadingAvatar.value = false
  }
}

const saveProfile = async () => {
  if (savingProfile.value || uploadingAvatar.value) return
  if (!currentUser.value.id) {
    ElMessage.error('当前用户信息不存在，无法保存')
    return
  }
  if (!settingsForm.nickName) {
    ElMessage.warning('昵称不能为空')
    return
  }

  const userId = currentUser.value.id
  savingProfile.value = true
  try {
    const saved = await userStore.updateUserInfo({id: userId, ...settingsForm})
    if (saved) {
      await userStore.getUserInfo(userId)
      syncSettingsForm()
    }
  } finally {
    savingProfile.value = false
  }
}

const expectData = (response) => {
  if (response?.code !== 200 || response.success === false) {
    throw new Error(response?.message || '加载失败')
  }
  return response.data
}

const loadSection = async (section, request) => {
  section.loading = true
  section.error = false
  try {
    if (!currentUser.value.id) throw new Error('当前用户信息不存在')
    section.data = await request(currentUser.value.id)
  } catch (error) {
    section.error = true
    console.error('加载个人中心数据失败:', error)
  } finally {
    section.loading = false
  }
}

const fetchTotals = () => loadSection(sections.totals, async (userId) => {
  const [solvedResponse, attemptedResponse] = await Promise.all([
    getSolvedProblemsCount(userId),
    getAttemptedProblemsCount(userId)
  ])
  return {
    solved: expectData(solvedResponse) ?? 0,
    attempted: expectData(attemptedResponse) ?? 0
  }
})

const fetchToday = () => loadSection(sections.today, async (userId) => {
  const daily = expectData(await getDailyStatistics(userId))
  const problemCount = daily?.problemCount ?? 0
  return {
    problemCount,
    accuracy: formatAccuracy(problemCount > 0 ? daily?.accuracy : null, 2),
    totalScore: daily?.totalScore ?? 0
  }
})

const fetchPracticeRecords = () => loadSection(sections.practice, async () => {
  const page = expectData(await getPracticeSessionPage({pageNo: 1, pageSize: 3}))
  return (page?.result || []).map((record) => {
    const subjectType = Number(record.subjectType)
    const subjectName = {1: '单选题', 2: '多选题', 3: '判断题', 4: '简答题'}[subjectType]
    const title = subjectName ? `${subjectName}专项练习` : '混合练习'
    return {
      id: record.id,
      title: record.categoryNameSnapshot ? `${record.categoryNameSnapshot} · ${title}` : title,
      completed: Number(record.status) === 1,
      accuracy: formatAccuracy(record.accuracyRate),
      date: record.completedTime || record.lastAnswerTime || record.startedTime
    }
  })
})

const fetchBlogArticles = () => loadSection(sections.articles, async (userId) => {
  const page = expectData(await blogApi.getArticlePage({pageNum: 1, pageSize: 3, authorId: userId}))
  return {
    total: page?.total ?? 0,
    items: (page?.result || []).map((article) => ({
      id: article.id,
      title: article.title,
      date: article.publishTime || article.createdTime
    }))
  }
})

function formatAccuracy(value, maximumFractionDigits = 0) {
  if (value == null || value === '' || !Number.isFinite(Number(value))) return '—'
  return `${Number(value).toLocaleString('zh-CN', {maximumFractionDigits})}%`
}

function formatDate(value) {
  return new Date(value).toLocaleDateString('zh-CN')
}

function formatDateTime(value) {
  return value ? new Date(value).toLocaleString('zh-CN') : '—'
}

onMounted(async () => {
  if (currentUser.value.id) {
    await userStore.getUserInfo(currentUser.value.id)
  } else if (userStore.isLoggedIn) {
    await userStore.initUser()
  }
  syncSettingsForm()
  await Promise.all([fetchTotals(), fetchToday(), fetchPracticeRecords(), fetchBlogArticles()])
})
</script>

<style scoped>
.profile-page {
  min-height: 100vh;
  padding: 24px 28px 56px;
}

.profile-header,
.profile-main {
  width: 100%;
  max-width: 1040px;
  margin-inline: auto;
}

.profile-header,
.profile-header-title,
.section-heading,
.section-actions,
.article-heading,
.identity-title {
  display: flex;
  align-items: center;
}

.profile-header,
.section-heading {
  justify-content: space-between;
  gap: 12px;
}

.profile-header {
  min-height: 44px;
  border-bottom: 1px solid var(--internal-panel-border);
}

.profile-header-title {
  gap: 18px;
  min-width: 0;
}

.profile-header h1 {
  margin: 0;
  font-size: 16px;
  font-weight: 650;
}

.quiet-action,
.text-action,
.outline-action,
.primary-action {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 0;
  border: 0;
  background: none;
  font: inherit;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  text-decoration: none;
  white-space: nowrap;
}

.quiet-action {
  min-height: 40px;
  color: var(--text-2);
}

.text-action {
  min-height: 38px;
  color: var(--color-accent);
}

.quiet-action:hover,
.text-action:hover {
  color: var(--color-accent-hover);
  text-decoration: underline;
  text-underline-offset: 3px;
}

.outline-action,
.primary-action {
  min-height: 40px;
  padding-inline: 14px;
  border: 1px solid var(--internal-panel-border);
  border-radius: 8px;
}

.outline-action {
  color: var(--text-1);
  background: var(--internal-panel-bg);
}

.outline-action:hover {
  background: var(--internal-panel-bg-hover);
}

.primary-action {
  color: var(--app-bg-elevated);
  background: var(--color-accent);
  border-color: transparent;
}

.primary-action:hover {
  background: var(--color-accent-hover);
}

.outline-action:disabled,
.primary-action:disabled {
  opacity: 0.65;
  cursor: wait;
}

.quiet-action svg,
.outline-action svg {
  width: 15px;
  height: 15px;
  flex: none;
}

.profile-identity {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 20px;
  padding-block: 26px;
}

.profile-avatar {
  display: grid;
  place-items: center;
  width: 64px;
  height: 64px;
  overflow: hidden;
  padding: 0;
  border: 1px solid var(--internal-panel-border);
  border-radius: 50%;
  background: var(--color-accent-subtle);
  color: var(--color-accent);
  font-size: 26px;
  font-weight: 700;
}

button.profile-avatar {
  cursor: zoom-in;
}

.profile-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.identity-title {
  flex-wrap: wrap;
  gap: 4px 10px;
}

.identity-title h2 {
  margin: 0;
  font-size: clamp(22px, 3vw, 29px);
  line-height: 1.2;
  overflow-wrap: anywhere;
}

.identity-role {
  color: var(--color-accent);
  font-size: 12px;
  font-weight: 650;
}

.identity-handle,
.identity-intro {
  margin: 3px 0 0;
  color: var(--text-2);
  font-size: 13px;
  overflow-wrap: anywhere;
}

.identity-intro {
  margin-top: 6px;
  line-height: 1.55;
}

.profile-surface {
  overflow: hidden;
  border: 1px solid var(--internal-panel-border);
  border-radius: 14px;
  background: var(--internal-panel-bg);
}

.profile-tabs {
  display: flex;
  gap: 24px;
  padding-inline: 28px;
  border-bottom: 1px solid var(--internal-panel-border);
}

.profile-tabs button,
.theme-options button {
  min-height: 46px;
  padding: 0 2px;
  border: 0;
  border-bottom: 2px solid transparent;
  background: none;
  color: var(--text-2);
  font: inherit;
  font-size: 14px;
  cursor: pointer;
}

.profile-tabs button:hover,
.profile-tabs button[aria-pressed='true'] {
  color: var(--color-accent);
}

.profile-tabs button[aria-pressed='true'] {
  border-bottom-color: var(--color-accent);
  font-weight: 700;
}

.profile-content {
  padding: 24px 28px;
}

.section-title,
.section-heading h3 {
  margin: 0;
  font-size: 18px;
  line-height: 1.35;
}

.section-heading h3 {
  font-size: 15px;
}

.learning-summary {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.5fr);
  gap: 8px 28px;
  margin: 12px 0 16px;
  padding-block: 0 14px;
  border-bottom: 1px solid var(--internal-panel-border);
}

.learning-metric dt,
.account-list dt {
  color: var(--text-2);
  font-size: 13px;
}

.learning-metric dd {
  margin: 2px 0 0;
}

.metric-values {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 2px 12px;
  color: var(--text-2);
  font-size: 13px;
  font-variant-numeric: tabular-nums;
}

.metric-values strong {
  color: var(--text-1);
  font-size: 23px;
  font-weight: 670;
}

.recent-heading h3 {
  padding-inline-start: 9px;
  border-inline-start: 2px solid var(--color-accent);
}

.section-message {
  color: var(--text-2);
  font-size: 13px;
}

.section-message .text-action {
  margin-inline-start: 5px;
}

.list-message {
  margin: 4px 0 0;
  padding-block: 8px;
}

.profile-list {
  margin: 0;
  padding: 0;
  list-style: none;
}

.profile-list li + li {
  border-top: 1px solid var(--internal-panel-border);
}

.profile-list-row {
  display: flex;
  min-height: 47px;
  align-items: center;
  justify-content: space-between;
  gap: 6px 18px;
  padding-block: 9px;
  color: var(--text-1);
  text-decoration: none;
}

.profile-list-row:hover .row-title {
  color: var(--color-accent);
  text-decoration: underline;
  text-underline-offset: 3px;
}

.row-title {
  min-width: 0;
  font-size: 14px;
  font-weight: 600;
  overflow-wrap: anywhere;
}

.row-meta,
.article-count {
  color: var(--text-2);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
}

.row-meta {
  flex: none;
}

.practice-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 14px;
}

.record-completed {
  color: color-mix(in srgb, var(--color-success) 65%, var(--text-1));
}

.articles-section {
  margin-top: 16px;
  padding-top: 16px;
  border-top: 1px solid var(--internal-panel-border);
}

.article-heading,
.section-actions {
  flex-wrap: wrap;
  gap: 4px 12px;
}

.settings-section + .settings-section {
  margin-top: 24px;
  padding-top: 20px;
  border-top: 1px solid var(--internal-panel-border);
}

.settings-form {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px 20px;
  width: 100%;
  max-width: 650px;
  margin-top: 14px;
}

.field {
  display: grid;
  gap: 6px;
  color: var(--text-1);
  font-size: 13px;
  font-weight: 600;
}

.field-wide,
.form-actions {
  grid-column: 1 / -1;
}

.field :is(input, select, textarea) {
  width: 100%;
  min-height: 42px;
  padding: 8px 12px;
  border: 1px solid var(--internal-panel-border);
  border-radius: 8px;
  background: var(--internal-panel-bg-alt);
  color: var(--text-1);
  font: inherit;
  font-weight: 400;
}

.field textarea {
  resize: vertical;
}

.account-list {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0 28px;
  margin: 8px 0 0;
}

.account-list > div {
  display: grid;
  grid-template-columns: 86px minmax(0, 1fr);
  align-items: baseline;
  gap: 8px;
  padding-block: 9px;
  border-bottom: 1px solid var(--internal-panel-border);
}

.account-list dd {
  min-width: 0;
  margin: 0;
  font-size: 13px;
  overflow-wrap: anywhere;
}

.appearance-section {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 16px;
}

.theme-options {
  display: flex;
  gap: 4px;
  padding: 3px;
  border: 1px solid var(--internal-panel-border);
  border-radius: 8px;
}

.theme-options button {
  min-height: 38px;
  padding-inline: 10px;
  border: 0;
  border-radius: 5px;
  font-size: 13px;
}

.theme-options button:hover,
.theme-options button[aria-pressed='true'] {
  color: var(--color-accent);
  background: var(--color-accent-subtle);
}

.profile-page :is(button, a, input, select, textarea):focus-visible {
  outline: 2px solid var(--color-accent);
  outline-offset: 2px;
}

.preview-image {
  display: block;
  max-width: 100%;
  max-height: 65vh;
  margin-inline: auto;
  border-radius: 8px;
  object-fit: contain;
}

@media (max-width: 640px) {
  .profile-page {
    padding: 10px 14px 32px;
  }

  .profile-header-title {
    gap: 10px;
  }

  .profile-identity {
    gap: 10px;
    padding-block: 16px;
  }

  .profile-avatar {
    width: 46px;
    height: 46px;
    font-size: 19px;
  }

  .identity-title h2 {
    font-size: 20px;
  }

  .edit-profile {
    padding-inline: 8px;
    font-size: 12px;
  }

  .edit-profile svg {
    display: none;
  }

  .profile-tabs {
    gap: 18px;
    padding-inline: 14px;
  }

  .profile-content {
    padding: 16px 14px;
  }

  .learning-summary {
    grid-template-columns: 1fr;
    margin-block: 8px 12px;
    padding-bottom: 10px;
  }

  .learning-metric {
    display: flex;
    align-items: baseline;
    gap: 5px 10px;
  }

  .learning-metric dt {
    flex: none;
  }

  .metric-values strong {
    font-size: 19px;
  }

  .profile-list-row:has(.practice-meta) {
    align-items: flex-start;
    flex-direction: column;
  }

  .settings-form,
  .account-list {
    grid-template-columns: 1fr;
  }
}
</style>
