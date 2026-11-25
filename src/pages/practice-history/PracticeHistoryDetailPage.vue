<template>
  <div class="app-shell app-shell--internal learning-page">
    <AppHeader/>
    <main class="learning-workspace" :aria-busy="loading">
      <header class="learning-heading">
        <div>
          <h1>练习详情</h1>
          <p v-if="detail && !errorMessage" class="learning-muted practice-detail-context">
            {{ getSubjectTypeLabel(detail.subjectType) }}
            <template v-if="detail.categoryNameSnapshot"> · {{ detail.categoryNameSnapshot }}</template>
            <span class="learning-number">{{ formatPracticeDate(practiceDate) }}</span>
          </p>
        </div>
        <div class="learning-heading-actions">
          <RouterLink class="learning-control" :to="backLink">返回练习记录</RouterLink>
          <button class="learning-control" type="button" :disabled="loading" @click="fetchPracticeDetail">刷新数据
          </button>
        </div>
      </header>

      <div v-if="loading" class="learning-panel learning-list-state" role="status">正在加载练习详情…</div>
      <div v-else-if="errorMessage" class="learning-panel learning-list-state">
        <p role="alert">{{ errorMessage }}</p>
        <button class="learning-control" type="button" @click="fetchPracticeDetail">重试</button>
      </div>
      <template v-else-if="detail">
        <section class="learning-panel detail-summary" aria-label="本次练习概览">
          <dl class="learning-summary learning-number">
            <div>
              <dt>本次正确率</dt>
              <dd>{{ accuracyRate }}%</dd>
            </div>
            <div>
              <dt>答对题数</dt>
              <dd>{{ detail.correctCount ?? 0 }} / {{ detail.subjectCount ?? 0 }}</dd>
            </div>
            <div>
              <dt>待判题</dt>
              <dd>{{ detail.pendingCount ?? 0 }} 题</dd>
            </div>
            <div>
              <dt>本次用时</dt>
              <dd>{{ formatPracticeTime(detail.totalTime) }}</dd>
            </div>
            <div>
              <dt>获得积分</dt>
              <dd>{{ detail.totalScore ?? 0 }}</dd>
            </div>
          </dl>
        </section>

        <section class="learning-panel" aria-labelledby="review-heading">
          <header class="learning-panel-head">
            <h2 id="review-heading">题目回顾</h2>
            <div class="learning-controls" role="group" aria-label="回顾范围">
              <button class="learning-control" type="button" :aria-pressed="!onlyIncorrect"
                      @click="onlyIncorrect = false">全部题目
              </button>
              <button class="learning-control" type="button" :aria-pressed="onlyIncorrect"
                      @click="onlyIncorrect = true">错误题目
              </button>
            </div>
          </header>

          <div v-if="!displayedQuestions.length" class="learning-list-state" role="status">
            {{ onlyIncorrect ? '本次练习暂无错误题目' : '本次练习暂无作答记录' }}
          </div>
          <article v-for="question in displayedQuestions" :key="question.id" class="review-question">
            <div class="review-question-heading">
              <div class="review-question-meta">
                <span class="learning-muted learning-number">第 {{ question.number }} 题</span>
                <span class="learning-tag learning-tag--status" :class="question.statusClass">{{
                    question.statusLabel
                  }}</span>
              </div>
              <div class="learning-controls">
                <button class="learning-control" type="button" @click="openQuestionPractice(question)">复习</button>
                <button
                    v-if="question.canRepractice"
                    class="learning-control learning-control--primary"
                    type="button"
                    @click="openQuestionPractice(question)"
                >重练
                </button>
              </div>
            </div>
            <h3>{{ question.subjectName || `题目 #${question.subjectId}` }}</h3>

            <dl class="review-answers">
              <div>
                <dt>你的答案</dt>
                <dd>{{ question.userAnswer || '未作答' }}</dd>
              </div>
              <div>
                <dt>参考答案</dt>
                <dd>{{ question.correctAnswer || '暂无参考答案' }}</dd>
              </div>
            </dl>

            <dl v-if="question.judgeReason || question.matched.length || question.missed.length"
                class="review-feedback">
              <div v-if="question.judgeReason">
                <dt>判题说明</dt>
                <dd>{{ question.judgeReason }}</dd>
              </div>
              <div v-if="question.matched.length">
                <dt>命中得分点</dt>
                <dd class="review-feedback-tags">
                  <span v-for="point in question.matched" :key="point"
                        class="learning-tag learning-tag--positive">{{ point }}</span>
                </dd>
              </div>
              <div v-if="question.missed.length">
                <dt>缺失得分点</dt>
                <dd class="review-feedback-tags">
                  <span v-for="point in question.missed" :key="point"
                        class="learning-tag learning-tag--warning">{{ point }}</span>
                </dd>
              </div>
            </dl>
          </article>
        </section>
      </template>
    </main>
  </div>
</template>

<script setup>
import {computed, ref, watch} from 'vue'
import {useRoute, useRouter} from 'vue-router'
import {getPracticeSessionDetail} from '@/api/modules/question/practiceSession'
import {usePracticeStore} from '@/stores/modules/practice'
import AppHeader from '@/layouts/AppHeader.vue'
import {formatPracticeDate, formatPracticeTime, getAccuracyPercent, getSubjectTypeLabel} from './practiceDisplay'
import '@/styles/learning-list.css'

const route = useRoute()
const router = useRouter()
const practiceStore = usePracticeStore()
const backLink = computed(() => ({name: 'PracticeHistory', query: route.query}))
const onlyIncorrect = ref(false)
const loading = ref(false)
const errorMessage = ref('')
const detail = ref(null)
let requestId = 0

const practiceDate = computed(() => detail.value.completedTime || detail.value.lastAnswerTime || detail.value.startedTime)
const accuracyRate = computed(() => {
  const {accuracyRate, correctCount, subjectCount} = detail.value
  return getAccuracyPercent(accuracyRate ?? (subjectCount ? correctCount / subjectCount * 100 : 0))
})
const questions = computed(() => (detail.value?.questions || []).map((question, index) => ({
  ...question,
  number: index + 1,
  matched: splitPoints(question.matchedPoints),
  missed: splitPoints(question.missedPoints),
  ...judgeState(question)
})))
const displayedQuestions = computed(() => onlyIncorrect.value ? questions.value.filter(question => question.incorrect) : questions.value)

function splitPoints(text) {
  return [...new Set((text || '').split(/[、,，;；\n]/).map(item => item.trim()).filter(Boolean))]
}

function judgeState(question) {
  const status = Number(question.judgeStatus)
  if (status === 1) return {statusLabel: '正确', statusClass: 'learning-tag--positive'}
  if (status === 2) return {statusLabel: '部分正确', statusClass: 'learning-tag--warning', canRepractice: true}
  if (status === 3 || status === 4) return {statusLabel: '待判定', statusClass: 'learning-tag--blue'}
  if (question.judgeStatus == null && Number(question.isCorrect) === 1) {
    return {statusLabel: '正确', statusClass: 'learning-tag--positive'}
  }
  return {statusLabel: '错误', statusClass: 'learning-tag--error', incorrect: true, canRepractice: true}
}

function openQuestionPractice(question) {
  const session = detail.value
  const subjectType = Number(question.subjectType ?? session.subjectType ?? 0)
  practiceStore.setProblemList([{id: question.subjectId, subjectType}])
  practiceStore.clearPracticeSession()
  practiceStore.setPracticeContext({
    sourceType: 2,
    subjectType: Number(session.subjectType ?? 0),
    categoryId: Number(session.categoryId ?? 0) || null,
    categoryNameSnapshot: session.categoryNameSnapshot || '练习记录复盘',
    labelNames: splitPoints(session.labelNameSnapshot)
  })
  practiceStore.setCurrentProblemId(question.subjectId)
  router.push(`/practice/${question.subjectId}`)
}

async function fetchPracticeDetail() {
  const id = ++requestId
  loading.value = true
  errorMessage.value = ''
  try {
    const response = await getPracticeSessionDetail(route.params.id)
    if (id !== requestId) return
    if (response?.success === false || response?.code !== 200 || !response.data) {
      errorMessage.value = response?.message || '练习详情加载失败，请重试'
      return
    }
    detail.value = response.data
  } catch {
    if (id === requestId) errorMessage.value = '练习详情加载失败，请重试'
  } finally {
    if (id === requestId) loading.value = false
  }
}

watch(() => route.params.id, () => {
  if (route.name !== 'PracticeHistoryDetail') return
  onlyIncorrect.value = false
  detail.value = null
  fetchPracticeDetail()
}, {immediate: true})
</script>

<style scoped>
.practice-detail-context {
  margin: 4px 0 0;
  overflow-wrap: anywhere;
}

.practice-detail-context span {
  display: inline-block;
  margin-inline-start: 8px;
}

.detail-summary {
  --learning-summary-columns: 5;
  margin-bottom: 16px;
}

.review-question {
  border-top: 1px solid var(--learning-line);
  padding: 16px var(--learning-gutter) 18px;
  overflow-wrap: anywhere;
}

.review-question-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
}

.review-question-meta {
  display: flex;
  align-items: center;
  gap: 8px;
}

.review-question h3 {
  margin: 10px 0 12px;
  font-size: 15px;
  font-weight: 650;
  white-space: pre-wrap;
}

.review-answers {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
  margin: 0;
}

.review-answers > div {
  padding: 10px 12px;
  border-radius: var(--learning-inset-radius);
  background: var(--learning-inset);
}

.review-answers dt, .review-feedback dt {
  color: var(--learning-muted);
  font-size: 13px;
}

.review-answers dd {
  margin: 4px 0 0;
  white-space: pre-wrap;
}

.review-feedback {
  display: grid;
  gap: 6px;
  margin: 12px 0 0;
}

.review-feedback > div {
  display: grid;
  grid-template-columns: 6em minmax(0, 1fr);
  align-items: baseline;
  gap: 6px;
}

.review-feedback dd {
  margin: 0;
  white-space: pre-wrap;
}

.review-feedback-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

@media (max-width: 560px) {
  .detail-summary .learning-summary {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .detail-summary .learning-summary > div {
    padding-inline: 10px;
    border-inline-start: 1px solid var(--learning-line);
  }

  .detail-summary .learning-summary > div:nth-child(3n+1) {
    border-inline-start: 0;
  }

  .review-answers {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
