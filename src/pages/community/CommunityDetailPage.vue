<template>
  <div class="community-detail-page app-shell app-shell--internal" :class="{ 'is-dark': themeStore.isDark }">
    <Header/>

    <main class="detail-main">
      <div class="back-row">
        <RouterLink to="/community" class="back-btn">
          <span aria-hidden="true">←</span>
          返回圈子社区
        </RouterLink>
      </div>

      <article v-if="momentDetail" class="moment-shell" aria-label="动态正文">
        <div class="moment-head">
          <button type="button" class="author-link" :aria-label="getAuthorProfileLabel(momentDetail.author)"
                  @click="goToUser(momentDetail.author?.userId)">
            <img v-if="momentDetail.author?.avatar" :src="momentDetail.author.avatar" alt="" class="avatar-image"/>
            <span v-else class="avatar-fallback">{{ getAuthorInitial(momentDetail.author) }}</span>
          </button>

          <div class="moment-meta">
            <div class="moment-title-row">
              <button type="button" class="author-name" @click="goToUser(momentDetail.author?.userId)">
                {{ momentDetail.author?.nickName || '未知用户' }}
              </button>
              <span class="circle-badge">
                <span class="circle-badge__visual" :class="{ 'is-image': isCircleImage(momentDetail.circleIcon) }">
                  <img
                      v-if="isCircleImage(momentDetail.circleIcon)"
                      :src="momentDetail.circleIcon"
                      :alt="momentDetail.circleName || '圈子'"
                      class="circle-badge__image"
                  />
                  <span v-else class="circle-badge__emoji">{{
                      getCircleVisualText(momentDetail.circleIcon, momentDetail.circleName)
                    }}</span>
                </span>
                <span class="circle-badge__label">{{ momentDetail.circleName || '默认圈子' }}</span>
              </span>
            </div>
            <div class="moment-subline">
              <span>@{{ momentDetail.author?.userName || 'unknown' }}</span>
              <span>{{ formatTime(momentDetail.createdTime) }}</span>
            </div>
          </div>

          <button
              v-if="momentDetail.ownedByCurrentUser"
              type="button"
              class="ghost-btn"
              @click="handleDeleteMoment"
          >
            删除动态
          </button>
        </div>

        <div class="moment-body">
          <p class="moment-content">{{ momentDetail.content || '分享了一张图片' }}</p>
          <div v-if="momentDetail.pictures?.length" class="moment-grid"
               :class="`count-${Math.min(momentDetail.pictures.length, 4)}`">
            <button
                v-for="(picture, index) in momentDetail.pictures"
                :key="`${momentDetail.id}-${index}`"
                type="button"
                class="picture-trigger"
                :aria-label="`查看第 ${index + 1} 张动态图片`"
                @click="openImagePreview(momentDetail.pictures, index)"
            >
              <img :src="picture" alt="" class="moment-grid__image"/>
            </button>
          </div>
        </div>
      </article>

      <section v-if="momentDetail" class="comment-panel" aria-labelledby="comment-heading">
        <div class="panel-head">
          <h2 id="comment-heading">评论区</h2>
          <span class="comment-count">{{ commentList.length }} 条主评论</span>
        </div>

        <form class="comment-composer" @submit.prevent="submitComment">
          <div v-if="replyTarget" id="comment-reply-target" class="composer-reply">
            <span>回复 <strong>{{
                replyTarget.author?.nickName || replyTarget.author?.userName || '用户'
              }}</strong></span>
            <button type="button" class="text-action" :disabled="composerBusy" @click="cancelReply">取消回复</button>
          </div>

          <textarea
              id="comment-input"
              ref="commentInputRef"
              v-model="commentForm.content"
              class="composer-input"
              rows="3"
              maxlength="1000"
              aria-label="评论内容"
              :aria-describedby="replyTarget ? 'comment-reply-target' : undefined"
              :readonly="submittingComment"
              placeholder="写下你的评论…"
          ></textarea>

          <div v-if="commentForm.pictures.length" class="upload-grid">
            <div v-for="(picture, index) in commentForm.pictures" :key="`${picture}-${index}`" class="upload-card">
              <img :src="picture" alt="已添加的评论图片"/>
              <button
                  type="button"
                  class="upload-remove"
                  :aria-label="`移除第 ${index + 1} 张图片`"
                  :disabled="composerBusy"
                  @click="removeCommentPicture(index)"
              >×
              </button>
            </div>
          </div>

          <div class="composer-foot">
            <div class="composer-actions">
              <button type="button" class="secondary-btn" :disabled="composerBusy || commentForm.pictures.length >= 6"
                      @click="pickCommentImages">
                {{ uploadingImage ? '上传中…' : '添加图片' }}
              </button>
              <span class="composer-count">{{ commentForm.content.length }}/1000</span>
            </div>
            <button type="submit" class="primary-btn" :disabled="composerBusy || !hasCommentDraft">
              {{ submittingComment ? '提交中…' : (replyTarget ? '发送回复' : '发表评论') }}
            </button>
          </div>
        </form>

        <div v-if="commentList.length" class="comment-stream">
          <article v-for="comment in commentList" :key="comment.id" class="comment-card">
            <div class="comment-head">
              <button type="button" class="author-link" :aria-label="getAuthorProfileLabel(comment.author)"
                      @click="goToUser(comment.author?.userId)">
                <img v-if="comment.author?.avatar" :src="comment.author.avatar" alt=""
                     class="avatar-image avatar-image--small"/>
                <span v-else class="avatar-fallback avatar-fallback--small">{{
                    getAuthorInitial(comment.author)
                  }}</span>
              </button>

              <div class="comment-main">
                <div class="comment-main__top">
                  <button type="button" class="author-name" @click="goToUser(comment.author?.userId)">
                    {{ comment.author?.nickName || '未知用户' }}
                  </button>
                  <span class="comment-time">{{ formatTime(comment.createdTime) }}</span>
                </div>
                <p v-if="comment.content" class="comment-content">{{ comment.content }}</p>
                <div v-if="comment.pictures?.length" class="comment-grid">
                  <button
                      v-for="(picture, pictureIndex) in comment.pictures"
                      :key="`${comment.id}-${pictureIndex}`"
                      type="button"
                      class="picture-trigger"
                      :aria-label="`查看第 ${pictureIndex + 1} 张评论图片`"
                      @click="openImagePreview(comment.pictures, pictureIndex)"
                  >
                    <img :src="picture" alt="" class="comment-grid__image" loading="lazy"/>
                  </button>
                </div>
                <div class="comment-actions">
                  <button
                      type="button"
                      class="text-action"
                      :class="{ 'is-selected': replyTarget?.id === comment.id }"
                      :disabled="composerBusy"
                      aria-controls="comment-input"
                      @click="setReplyTarget(comment)"
                  >回复
                  </button>
                  <button
                      v-if="comment.ownedByCurrentUser"
                      type="button"
                      class="text-action text-action--danger"
                      @click="handleDeleteComment(comment)"
                  >
                    删除
                  </button>
                </div>
              </div>
            </div>

            <div v-if="comment.replies?.length" class="reply-stream">
              <article v-for="reply in comment.replies" :key="reply.id" class="reply-card">
                <button type="button" class="author-link" :aria-label="getAuthorProfileLabel(reply.author)"
                        @click="goToUser(reply.author?.userId)">
                  <img v-if="reply.author?.avatar" :src="reply.author.avatar" alt=""
                       class="avatar-image avatar-image--tiny"/>
                  <span v-else class="avatar-fallback avatar-fallback--tiny">{{ getAuthorInitial(reply.author) }}</span>
                </button>

                <div class="reply-main">
                  <div class="reply-top">
                    <button type="button" class="author-name" @click="goToUser(reply.author?.userId)">
                      {{ reply.author?.nickName || '未知用户' }}
                    </button>
                    <span v-if="reply.replyToAuthor" class="reply-target">
                      回复 {{ reply.replyToAuthor.nickName || reply.replyToAuthor.userName }}
                    </span>
                    <span class="comment-time">{{ formatTime(reply.createdTime) }}</span>
                  </div>
                  <p v-if="reply.content" class="comment-content">{{ reply.content }}</p>
                  <div v-if="reply.pictures?.length" class="comment-grid">
                    <button
                        v-for="(picture, pictureIndex) in reply.pictures"
                        :key="`${reply.id}-${pictureIndex}`"
                        type="button"
                        class="picture-trigger"
                        :aria-label="`查看第 ${pictureIndex + 1} 张回复图片`"
                        @click="openImagePreview(reply.pictures, pictureIndex)"
                    >
                      <img :src="picture" alt="" class="comment-grid__image" loading="lazy"/>
                    </button>
                  </div>
                  <div class="comment-actions">
                    <button
                        type="button"
                        class="text-action"
                        :class="{ 'is-selected': replyTarget?.id === reply.id }"
                        :disabled="composerBusy"
                        aria-controls="comment-input"
                        @click="setReplyTarget(reply, comment)"
                    >回复
                    </button>
                    <button
                        v-if="reply.ownedByCurrentUser"
                        type="button"
                        class="text-action text-action--danger"
                        @click="handleDeleteComment(reply)"
                    >
                      删除
                    </button>
                  </div>
                </div>
              </article>
            </div>
          </article>
        </div>

        <p v-else class="empty-state">还没有评论，写下第一条吧。</p>
      </section>

      <p v-else-if="loading" class="detail-state" role="status">正在加载动态…</p>
      <div v-else class="detail-state" role="status">
        <p>{{ detailError || '暂无动态详情' }}</p>
        <button type="button" class="secondary-btn" @click="loadMomentDetail()">重新加载</button>
      </div>
    </main>

    <el-image-viewer
        v-if="imagePreview"
        :url-list="imagePreview.pictures"
        :initial-index="imagePreview.index"
        teleported
        hide-on-click-modal
        @close="imagePreview = null"
    />
  </div>
</template>

<script setup>
import {inject, computed, nextTick, reactive, ref, watch} from 'vue'
import {useRoute, useRouter} from 'vue-router'
import {ElMessage} from 'element-plus'
import Header from '@/layouts/AppHeader.vue'
import {useThemeStore} from '@/stores/modules/theme'
import {shareApi} from '@/api/modules/share'
import {fileApi} from '@/api/modules/file'

const confirmAction = inject('haloConfirm')
const route = useRoute()
const router = useRouter()
const themeStore = useThemeStore()

const loading = ref(false)
const detailError = ref('')
const submittingComment = ref(false)
const uploadingImage = ref(false)
const momentDetail = ref(null)
const commentList = ref([])
const replyTarget = ref(null)
const commentInputRef = ref(null)
const imagePreview = ref(null)

const commentForm = reactive({
  content: '',
  pictures: []
})

const momentId = computed(() => route.params.id)
const composerBusy = computed(() => submittingComment.value || uploadingImage.value)
const hasCommentDraft = computed(() => Boolean(commentForm.content.trim() || commentForm.pictures.length))

const resetMomentDetailState = () => {
  momentDetail.value = null
  detailError.value = ''
  commentList.value = []
  replyTarget.value = null
  imagePreview.value = null
  commentForm.content = ''
  commentForm.pictures = []
}

const isMomentUnavailableError = (error) => {
  const message = String(error?.message || '')
  return message.includes('动态不存在') || message.includes('已删除') || message.includes('不存在')
}

const isCircleImage = (icon) => {
  if (!icon || typeof icon !== 'string') return false
  const normalizedIcon = icon.trim()
  return /^https?:\/\//i.test(normalizedIcon) || /^data:image\//i.test(normalizedIcon) || normalizedIcon.startsWith('/')
}

const getCircleVisualText = (icon, circleName) => {
  const normalizedIcon = typeof icon === 'string' ? icon.trim() : ''
  if (!normalizedIcon || isCircleImage(normalizedIcon)) {
    return (circleName || '圈').charAt(0)
  }
  if (normalizedIcon.length <= 4) {
    return normalizedIcon
  }
  return (circleName || normalizedIcon).charAt(0)
}

const loadMomentDetail = async () => {
  const requestedId = momentId.value
  if (!requestedId) return

  loading.value = true
  detailError.value = ''
  try {
    const response = await shareApi.getMomentDetail(requestedId)
    if (requestedId !== momentId.value) return
    if (response?.success === false || response?.code !== 200 || !response.data) {
      throw new Error(response?.message || '获取动态详情失败')
    }

    momentDetail.value = response.data
    commentList.value = response.data.comments || []
  } catch (error) {
    if (requestedId !== momentId.value) return
    console.error('获取动态详情失败:', error)
    if (isMomentUnavailableError(error)) {
      resetMomentDetailState()
      ElMessage.warning('这条动态已删除或暂时不可见')
      router.replace('/community')
      return
    }
    if (momentDetail.value) {
      ElMessage.error('评论列表刷新失败，请稍后刷新页面')
    } else {
      detailError.value = error.message || '获取动态详情失败'
    }
  } finally {
    if (requestedId === momentId.value) {
      loading.value = false
    }
  }
}

const pickCommentImages = () => {
  const input = document.createElement('input')
  input.type = 'file'
  input.multiple = true
  input.accept = 'image/*'

  input.onchange = async (event) => {
    const files = Array.from(event.target.files || [])
    if (!files.length || composerBusy.value) return

    if (commentForm.pictures.length + files.length > 6) {
      ElMessage.warning('单条评论最多上传 6 张图片')
      return
    }

    const invalidFile = files.find(file => file.size > 5 * 1024 * 1024)
    if (invalidFile) {
      ElMessage.warning('单张图片不能超过 5MB')
      return
    }

    uploadingImage.value = true

    try {
      const uploadedUrls = []
      for (const file of files) {
        const response = await fileApi.uploadImage(file, '社区评论图片')
        const fileUrl = response?.data?.filePath
        if (!response || response.code !== 200 || !fileUrl) {
          throw new Error(response?.message || '评论图片上传失败')
        }
        uploadedUrls.push(fileUrl)
      }
      commentForm.pictures = [...commentForm.pictures, ...uploadedUrls]
      ElMessage.success('评论图片上传成功')
    } catch (error) {
      console.error('上传评论图片失败:', error)
      ElMessage.error(error.message || '评论图片上传失败')
    } finally {
      uploadingImage.value = false
    }
  }

  input.click()
}

const removeCommentPicture = (index) => {
  commentForm.pictures.splice(index, 1)
}

const focusCommentInput = async () => {
  await nextTick()
  const input = commentInputRef.value
  if (!input) return

  input.form?.scrollIntoView({block: 'nearest'})
  input.focus({preventScroll: true})
}

const setReplyTarget = (comment, rootComment = null) => {
  replyTarget.value = {
    id: comment.id,
    parentId: rootComment?.id || comment.parentId || 0,
    author: comment.author
  }
  focusCommentInput()
}

const cancelReply = () => {
  replyTarget.value = null
  focusCommentInput()
}

const openImagePreview = (pictures, index) => {
  imagePreview.value = {pictures, index}
}

const submitComment = async () => {
  if (composerBusy.value || !hasCommentDraft.value) return

  const submittedMomentId = momentId.value
  const target = replyTarget.value
  submittingComment.value = true
  try {
    const response = await shareApi.addComment({
      momentId: submittedMomentId,
      parentId: target ? (target.parentId || target.id) : 0,
      replyId: target ? target.id : 0,
      content: commentForm.content.trim(),
      pictures: commentForm.pictures
    })

    if (response?.success === false || response?.code !== 200) {
      throw new Error(response?.message || '评论失败')
    }
    if (submittedMomentId !== momentId.value) return

    ElMessage.success(target ? '回复成功' : '评论成功')
    commentForm.content = ''
    commentForm.pictures = []
    replyTarget.value = null
    await loadMomentDetail()
  } catch (error) {
    console.error('提交评论失败:', error)
    ElMessage.error(error.message || '提交评论失败')
  } finally {
    submittingComment.value = false
  }
}

const handleDeleteComment = async (comment) => {
  try {
    const confirmed = await confirmAction({
      title: '删除这条评论？',
      message: '删除后，这条评论将从讨论中移除。',
      action: '删除评论',
      danger: true
    })
    if (!confirmed) return

    const response = await shareApi.deleteComment(comment.id)
    if (response?.code !== 200) {
      throw new Error(response?.message || '删除失败')
    }

    if (replyTarget.value && (replyTarget.value.id === comment.id || replyTarget.value.parentId === comment.id)) {
      replyTarget.value = null
    }
    ElMessage.success('评论已删除')
    await loadMomentDetail()
  } catch (error) {
    if (error !== 'cancel') {
      console.error('删除评论失败:', error)
      ElMessage.error(error.message || '删除评论失败')
    }
  }
}

const handleDeleteMoment = async () => {
  try {
    const confirmed = await confirmAction({
      title: '删除这条动态？',
      message: '这条动态下的评论也会一并隐藏，随后将返回社区首页。',
      action: '删除动态',
      danger: true
    })
    if (!confirmed) return

    const response = await shareApi.deleteMoment(momentId.value)
    if (response?.code !== 200) {
      throw new Error(response?.message || '删除失败')
    }

    resetMomentDetailState()
    ElMessage.success('动态已删除')
    router.replace('/community')
  } catch (error) {
    if (error !== 'cancel') {
      console.error('删除动态失败:', error)
      ElMessage.error(error.message || '删除动态失败')
    }
  }
}

const goToUser = (userId) => {
  if (!userId) return
  router.push({
    path: `/profile/${userId}`,
    query: {
      back: route.fullPath
    }
  })
}

const getAuthorInitial = (author) => {
  return (author?.nickName || author?.userName || 'U').charAt(0).toUpperCase()
}

const getAuthorProfileLabel = (author) => {
  return `查看 ${author?.nickName || author?.userName || '用户'} 的资料`
}

const formatTime = (value) => {
  if (value == null || value === '') return '—'

  const timestamp = typeof value === 'string'
      ? value.trim().replace(/^(\d{4}-\d{2}-\d{2})\s+(?=\d{2}:\d{2})/, '$1T')
      : value
  const date = new Date(timestamp)
  const time = date.getTime()
  if (Number.isNaN(time)) return '—'

  const minuteMs = 60 * 1000
  const hourMs = 60 * minuteMs
  const dayMs = 24 * hourMs
  const age = Date.now() - time
  if (age >= 0) {
    if (age < minuteMs) return '刚刚'
    if (age < hourMs) return `${Math.floor(age / minuteMs)} 分钟前`
    if (age < dayMs) return `${Math.floor(age / hourMs)} 小时前`
    if (age < 7 * dayMs) return `${Math.floor(age / dayMs)} 天前`
  }

  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hour = String(date.getHours()).padStart(2, '0')
  const minute = String(date.getMinutes()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day} ${hour}:${minute}`
}

watch(momentId, () => {
  resetMomentDetailState()
  loadMomentDetail()
}, {immediate: true})
</script>

<style scoped>
.community-detail-page {
  --detail-bg: #f3f6fa;
  --detail-surface: #fff;
  --detail-muted: #f8fafc;
  --detail-line: #dce4ee;
  --detail-text: #172033;
  --detail-subtle: #667085;
  --detail-accent: #ef6f61;
  --detail-accent-text: #ae4036;
  --detail-action: #b44339;
  --detail-action-hover: #98372f;
  --detail-on-action: #fff;
  --detail-accent-soft: color-mix(in srgb, var(--detail-accent) 9%, var(--detail-surface));
  --detail-radius: 6px;
  --detail-header-height: 68px;
  --detail-inset: clamp(14px, 3vw, 26px);
  min-height: 100vh;
  background: var(--detail-bg);
  color: var(--detail-text);
}

.community-detail-page.is-dark {
  --detail-bg: #0d1728;
  --detail-surface: #14233a;
  --detail-muted: #182942;
  --detail-line: rgba(178, 197, 226, 0.2);
  --detail-text: #f6f8fc;
  --detail-subtle: #aebcd0;
  --detail-accent: #ff8c7d;
  --detail-accent-text: #ffad9f;
  --detail-action: #ff8c7d;
  --detail-action-hover: #ffad9f;
  --detail-on-action: #301713;
}

.detail-main {
  width: min(960px, calc(100% - 32px));
  margin: 0 auto;
  padding: calc(var(--detail-header-height) + 18px) 0 48px;
}

.back-row {
  margin-bottom: 14px;
}

.back-btn,
.primary-btn,
.secondary-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  min-height: 38px;
  padding: 6px 13px;
  border: 1px solid var(--detail-line);
  border-radius: var(--detail-radius);
  background: var(--detail-surface);
  color: var(--detail-text);
  font-size: 13px;
  font-weight: 650;
}

.back-btn:hover,
.secondary-btn:hover:not(:disabled) {
  border-color: var(--detail-accent);
  background: var(--detail-accent-soft);
  color: var(--detail-accent-text);
}

.moment-shell,
.comment-panel,
.detail-state {
  padding: var(--detail-inset);
  border: 1px solid var(--detail-line);
  border-radius: 8px;
  background: var(--detail-surface);
}

.moment-shell {
  margin-bottom: 16px;
}

.moment-head,
.comment-head,
.reply-card {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}

.moment-meta,
.comment-main,
.reply-main {
  flex: 1;
  min-width: 0;
}

.author-link {
  flex: 0 0 auto;
  padding: 0;
  border-radius: var(--detail-radius);
  line-height: 1;
}

.avatar-image,
.avatar-fallback {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border-radius: var(--detail-radius);
  object-fit: cover;
  background: var(--detail-muted);
  color: var(--detail-text);
  font-weight: 700;
}

.avatar-image--small,
.avatar-fallback--small {
  width: 36px;
  height: 36px;
}

.avatar-image--tiny,
.avatar-fallback--tiny {
  width: 28px;
  height: 28px;
  font-size: 12px;
}

.moment-title-row,
.moment-subline,
.comment-main__top,
.reply-top {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 3px 9px;
  overflow-wrap: anywhere;
}

.moment-subline {
  margin-top: 3px;
}

.moment-subline,
.comment-time,
.reply-target,
.comment-count,
.composer-count {
  color: var(--detail-subtle);
  font-size: 12px;
}

.author-name {
  min-width: 0;
  padding: 0;
  color: var(--detail-text);
  font: inherit;
  font-weight: 700;
  text-align: left;
  overflow-wrap: anywhere;
}

.author-name:hover {
  color: var(--detail-accent-text);
}

.circle-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
  max-width: 100%;
  padding: 2px 6px;
  border-radius: 4px;
  background: var(--detail-accent-soft);
  color: var(--detail-accent-text);
  font-size: 12px;
  font-weight: 600;
}

.circle-badge__visual {
  display: grid;
  width: 19px;
  height: 19px;
  flex-shrink: 0;
  place-items: center;
  overflow: hidden;
  border-radius: 4px;
  background: var(--detail-surface);
}

.circle-badge__image {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.circle-badge__label {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ghost-btn {
  flex-shrink: 0;
  padding: 4px 0;
  color: var(--detail-subtle);
  font-size: 12px;
}

.moment-body {
  margin-top: 16px;
}

.moment-content,
.comment-content {
  margin: 0;
  line-height: 1.7;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.moment-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
  margin-top: 14px;
}

.moment-grid.count-1 {
  grid-template-columns: minmax(0, 560px);
}

.picture-trigger {
  overflow: hidden;
  padding: 0;
  border: 1px solid var(--detail-line);
  border-radius: var(--detail-radius);
  background: var(--detail-muted);
  cursor: zoom-in;
}

.picture-trigger:hover {
  border-color: var(--detail-accent);
}

.moment-grid__image {
  width: 100%;
  max-height: 320px;
  aspect-ratio: 4 / 3;
  object-fit: cover;
}

.moment-grid.count-1 .moment-grid__image {
  max-height: 360px;
  aspect-ratio: auto;
  object-fit: contain;
}

.panel-head,
.composer-reply,
.composer-foot,
.composer-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 6px 12px;
}

.panel-head h2 {
  margin: 0;
  font-size: 19px;
}

.comment-composer {
  display: grid;
  gap: 8px;
  padding: 12px 0 16px;
  border-bottom: 1px solid var(--detail-line);
  scroll-margin-top: calc(var(--detail-header-height) + 12px);
}

.composer-reply {
  padding: 4px 9px;
  border-inline-start: 2px solid var(--detail-accent);
  background: var(--detail-accent-soft);
  font-size: 13px;
  overflow-wrap: anywhere;
}

.composer-input {
  width: 100%;
  min-height: 88px;
  padding: 9px 11px;
  resize: vertical;
  border: 1px solid var(--detail-line);
  border-radius: var(--detail-radius);
  background: var(--detail-muted);
  color: var(--detail-text);
  font: inherit;
  font-size: 14px;
}

.composer-input::placeholder {
  color: var(--detail-subtle);
}

.composer-input:focus {
  border-color: var(--detail-accent);
  background: var(--detail-surface);
}

.composer-count {
  font-variant-numeric: tabular-nums;
}

.primary-btn {
  border-color: transparent;
  background: var(--detail-action);
  color: var(--detail-on-action);
}

.primary-btn:hover:not(:disabled) {
  background: var(--detail-action-hover);
}

button:disabled {
  cursor: not-allowed;
  opacity: 0.55;
}

.upload-grid,
.comment-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.upload-card,
.comment-grid .picture-trigger {
  width: clamp(60px, 16vw, 96px);
  aspect-ratio: 1;
}

.upload-card {
  position: relative;
  overflow: hidden;
  border-radius: var(--detail-radius);
  background: var(--detail-muted);
}

.upload-card img,
.comment-grid__image {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.upload-remove {
  position: absolute;
  inset-block-start: 3px;
  inset-inline-end: 3px;
  width: 26px;
  height: 26px;
  border-radius: 4px;
  background: rgba(15, 23, 42, 0.82);
  color: #fff;
  font-size: 17px;
  line-height: 1;
}

.comment-card {
  padding: 16px 0;
}

.comment-card + .comment-card {
  border-top: 1px solid var(--detail-line);
}

.comment-card:last-child {
  padding-bottom: 0;
}

.comment-main__top,
.reply-top {
  font-size: 14px;
}

.comment-time {
  margin-inline-start: auto;
  white-space: nowrap;
}

.comment-content {
  margin-top: 4px;
  font-size: 14px;
}

.comment-grid {
  margin-top: 8px;
}

.comment-actions {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-top: 4px;
}

.text-action {
  min-height: 28px;
  padding: 0;
  color: var(--detail-subtle);
  font-size: 12px;
  font-weight: 600;
}

.text-action:hover:not(:disabled),
.text-action.is-selected,
.ghost-btn:hover {
  color: var(--detail-accent-text);
  text-decoration: underline;
  text-underline-offset: 3px;
}

.reply-stream {
  display: grid;
  gap: 8px;
  margin: 9px 0 0 48px;
  padding-inline-start: 12px;
  border-inline-start: 2px solid var(--detail-line);
}

.reply-card {
  gap: 8px;
}

.empty-state,
.detail-state {
  color: var(--detail-subtle);
  font-size: 14px;
  text-align: center;
}

.empty-state {
  margin: 0;
  padding: 24px 8px 8px;
}

.detail-state p {
  margin: 0 0 12px;
}

button:focus-visible,
a:focus-visible,
textarea:focus-visible {
  outline: 2px solid var(--detail-accent-text);
  outline-offset: 2px;
}

.upload-remove:focus-visible {
  outline-offset: -3px;
  outline-color: #fff;
}

@media (max-width: 560px) {
  .detail-main {
    width: calc(100% - 24px);
  }

  .moment-head,
  .comment-head {
    gap: 8px;
  }

  .reply-stream {
    margin-inline-start: 18px;
    padding-inline-start: 8px;
  }

  .comment-time {
    margin-inline-start: 0;
  }
}
</style>
