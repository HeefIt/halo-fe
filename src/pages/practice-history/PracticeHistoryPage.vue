<template>
  <div class="app-shell app-shell--internal learning-page">
    <AppHeader/>
    <main class="learning-workspace">
      <header class="learning-heading">
        <h1>练习记录</h1>
        <button class="learning-control" type="button" :disabled="exporting" @click="exportHistory">
          {{ exporting ? '导出中…' : '导出记录' }}
        </button>
      </header>

      <section class="learning-panel archive-summary" aria-labelledby="archive-summary-title">
        <header class="learning-panel-head archive-summary-head">
          <h2 id="archive-summary-title">累计概览</h2>
          <span v-if="stats?.lastPracticeTime" class="learning-muted learning-number">
            最近练习 {{ formatPracticeDate(stats.lastPracticeTime) }}
          </span>
        </header>
        <dl v-if="stats" class="learning-summary learning-number">
          <div>
            <dt>总练习次数</dt>
            <dd>{{ stats.totalPracticeCount ?? 0 }} 次</dd>
          </div>
          <div>
            <dt>总答题数</dt>
            <dd>{{ stats.totalSubjectCount ?? 0 }} 题</dd>
          </div>
          <div>
            <dt>平均正确率</dt>
            <dd>{{ getAccuracyPercent(stats.averageAccuracy) }}%</dd>
          </div>
          <div>
            <dt>累计用时</dt>
            <dd>{{ formatPracticeTime(stats.totalTime) }}</dd>
          </div>
        </dl>
        <div v-else class="learning-list-state" role="status">
          <p>{{ summaryError ? '累计概览加载失败' : '正在加载累计概览…' }}</p>
          <button v-if="summaryError" type="button" class="learning-control" @click="fetchSummary">重试</button>
        </div>
      </section>

      <section class="learning-panel" aria-label="练习记录列表" :aria-busy="loading">
        <form class="archive-filters" aria-label="筛选练习记录" @submit.prevent="applyFilters">
          <div class="archive-date-range" role="group" aria-label="练习时间">
            <input v-model="filterForm.startDate" type="date" class="learning-date" aria-label="开始日期"/>
            <span class="learning-muted" aria-hidden="true">至</span>
            <input v-model="filterForm.endDate" type="date" class="learning-date" aria-label="结束日期"/>
          </div>
          <div class="archive-filter-selects">
            <HaloSelect
                v-model="filterForm.subjectType"
                aria-label="题目类型"
                class="learning-select archive-select"
                popper-class="halo-select-popup learning-select-popup"
            >
              <el-option value="" label="全部题型"/>
              <el-option v-for="type in [1, 2, 3, 4]" :key="type" :value="type" :label="getSubjectTypeLabel(type)"/>
            </HaloSelect>
            <HaloSelect
                v-model="filterForm.status"
                aria-label="练习状态"
                class="learning-select archive-select"
                popper-class="halo-select-popup learning-select-popup"
            >
              <el-option value="" label="全部状态"/>
              <el-option :value="0" label="进行中"/>
              <el-option :value="1" label="已完成"/>
            </HaloSelect>
          </div>
          <div class="learning-controls archive-filter-actions">
            <button class="learning-control learning-control--primary" type="submit">筛选</button>
            <button class="learning-control" type="button" @click="updateQuery({}, 1, pageSize)">重置</button>
          </div>
        </form>

        <div v-if="loading" class="learning-list-state" role="status">正在加载练习记录…</div>
        <div v-else-if="listError" class="learning-list-state">
          <p role="alert">{{ listError }}</p>
          <button class="learning-control" type="button" @click="fetchPracticeHistory">重试</button>
        </div>
        <div v-else-if="records.length === 0" class="learning-list-state" role="status">
          {{ hasFilters ? '没有符合当前筛选条件的练习记录' : '暂无练习记录' }}
        </div>
        <div v-else class="archive-table" role="table" aria-label="筛选结果">
          <div class="archive-row archive-columns learning-table-head" role="row">
            <div role="columnheader">练习时间</div>
            <div role="columnheader">练习内容</div>
            <div role="columnheader">作答进度</div>
            <div role="columnheader">正确率</div>
            <div role="columnheader">状态</div>
            <div role="columnheader">操作</div>
          </div>
          <div v-for="record in records" :key="record.id" class="archive-row archive-record" role="row">
            <div class="record-when" role="cell">
              <div class="learning-number">{{ formatPracticeDate(record.practiceDate) }}</div>
              <div class="record-reference learning-muted learning-number"
                   :title="`编号 ${record.sessionNo || record.id}`">
                编号 {{ record.sessionNo || record.id }}
              </div>
            </div>
            <div class="record-topic" role="cell">
              <strong>{{ getSubjectTypeLabel(record.subjectType) }}
                <template v-if="record.categoryNameSnapshot"> · {{ record.categoryNameSnapshot }}</template>
              </strong>
              <div v-if="record.labels.length" class="record-labels">
                <span v-for="label in record.labels" :key="label" class="learning-tag">{{ label }}</span>
              </div>
            </div>
            <div class="record-progress learning-number" role="cell">
              <div>已答 {{ record.answeredCount ?? 0 }}/{{ record.subjectCount ?? 0 }}</div>
              <div class="learning-muted">用时 {{ formatPracticeTime(record.totalTime) }}</div>
            </div>
            <div class="record-accuracy learning-number" role="cell">
              <strong><span class="record-mobile-label">正确率 </span>{{
                  getAccuracyPercent(record.accuracyRate)
                }}%</strong>
              <div v-if="record.pendingCount > 0" class="learning-muted">待判 {{ record.pendingCount }} 题</div>
              <div v-if="record.partialCount > 0" class="learning-muted">部分正确 {{ record.partialCount }} 题</div>
            </div>
            <div class="record-status" role="cell">
              <span class="learning-tag learning-tag--status"
                    :class="Number(record.status) === 1 ? 'learning-tag--positive' : 'learning-tag--blue'">
                {{ Number(record.status) === 1 ? '已完成' : '进行中' }}
              </span>
            </div>
            <div class="record-action" role="cell">
              <RouterLink class="learning-control record-link"
                          :to="{ name: 'PracticeHistoryDetail', params: { id: record.id }, query: route.query }">
                查看详情
              </RouterLink>
            </div>
          </div>
        </div>

        <footer v-if="listReady && !listError" class="archive-footer">
          <span class="learning-muted learning-number" :class="{ 'archive-count-loading': loading }" role="status">
            筛选结果<template v-if="total > 0"> {{
              (pageNo - 1) * pageSize + 1
            }}–{{ (pageNo - 1) * pageSize + records.length }} 条 /</template> 共 {{ total }} 条
          </span>
          <div class="archive-pagination">
            <HaloSelect
                :model-value="pageSize"
                aria-label="每页条数"
                class="learning-select archive-size"
                popper-class="halo-select-popup learning-select-popup"
                @change="size => updateQuery(appliedFilters, 1, size)"
            >
              <el-option v-for="size in pageSizes" :key="size" :value="size" :label="`${size} 条/页`"/>
            </HaloSelect>
            <nav v-if="total > 0" class="learning-controls archive-page-links learning-number"
                 aria-label="练习记录分页">
              <button class="learning-control" type="button" :disabled="pageNo === 1" @click="changePage(pageNo - 1)">
                上一页
              </button>
              <button
                  v-for="page in visiblePages"
                  :key="page"
                  class="learning-control page-number"
                  type="button"
                  :aria-current="page === pageNo ? 'page' : undefined"
                  :aria-label="`第 ${page} 页`"
                  @click="changePage(page)"
              >{{ page }}
              </button>
              <button class="learning-control" type="button" :disabled="pageNo >= totalPages"
                      @click="changePage(pageNo + 1)">下一页
              </button>
            </nav>
          </div>
        </footer>
      </section>
    </main>
  </div>
</template>

<script setup>
import {computed, onMounted, reactive, ref, watch} from 'vue'
import {useRoute, useRouter} from 'vue-router'
import {ElMessage} from 'element-plus'
import {
  exportPracticeSessionHistory,
  getPracticeSessionPage,
  getPracticeSessionSummary
} from '@/api/modules/question/practiceSession'
import HaloSelect from '@/components/HaloSelect.vue'
import AppHeader from '@/layouts/AppHeader.vue'
import {formatPracticeDate, formatPracticeTime, getAccuracyPercent, getSubjectTypeLabel} from './practiceDisplay'
import '@/styles/learning-list.css'

const router = useRouter()
const route = useRoute()
const pageSizes = [10, 20, 50]
const filterForm = reactive({startDate: '', endDate: '', subjectType: '', status: ''})
const stats = ref(null)
const summaryError = ref(false)
const records = ref([])
const total = ref(0)
const loading = ref(false)
const listReady = ref(false)
const listError = ref('')
const exporting = ref(false)
let requestId = 0

const appliedFilters = computed(() => {
  const {startDate, endDate, subjectType, status} = route.query
  return {
    startDate: dateFromQuery(startDate),
    endDate: dateFromQuery(endDate),
    subjectType: ['1', '2', '3', '4'].includes(subjectType) ? Number(subjectType) : '',
    status: ['0', '1'].includes(status) ? Number(status) : ''
  }
})
const pageNo = computed(() => {
  const value = Number(route.query.page)
  return Number.isSafeInteger(value) && value > 0 ? value : 1
})
const pageSize = computed(() => pageSizes.find(size => String(size) === route.query.size) || pageSizes[0])
const hasFilters = computed(() => Object.values(appliedFilters.value).some(value => value !== ''))
const totalPages = computed(() => Math.max(1, Math.ceil(total.value / pageSize.value)))
const visiblePages = computed(() => {
  const start = Math.max(1, Math.min(pageNo.value - 2, totalPages.value - 4))
  const length = Math.min(5, totalPages.value - start + 1)
  return Array.from({length}, (_, index) => start + index)
})

function dateFromQuery(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : ''
}

function queryFilters(filters) {
  return Object.fromEntries(Object.entries(filters).filter(([, value]) => value !== ''))
}

function updateQuery(filters, page, size) {
  const nextFilters = queryFilters(filters)
  Object.assign(filterForm, {startDate: '', endDate: '', subjectType: '', status: ''}, nextFilters)
  const query = {
    ...nextFilters,
    page: page > 1 ? page : undefined,
    size: size !== pageSizes[0] ? size : undefined
  }
  const location = {name: 'PracticeHistory', query}
  if (router.resolve(location).fullPath === route.fullPath) {
    return fetchPracticeHistory()
  }
  return router.replace(location)
}

function applyFilters() {
  const {startDate, endDate} = filterForm
  if (startDate && endDate && startDate > endDate) {
    ElMessage.warning('开始日期不能晚于结束日期')
    return
  }
  updateQuery(filterForm, 1, pageSize.value)
}

function changePage(page) {
  if (page !== pageNo.value) updateQuery(appliedFilters.value, page, pageSize.value)
}

async function fetchSummary() {
  summaryError.value = false
  try {
    const response = await getPracticeSessionSummary()
    if (response?.success === false || response?.code !== 200 || !response.data) throw new Error()
    stats.value = response.data
  } catch {
    summaryError.value = true
  }
}

async function fetchPracticeHistory() {
  const id = ++requestId
  loading.value = true
  listError.value = ''
  try {
    const response = await getPracticeSessionPage({
      ...queryFilters(appliedFilters.value),
      pageNo: pageNo.value,
      pageSize: pageSize.value
    })
    if (id !== requestId) return
    if (response?.success === false || response?.code !== 200) {
      listError.value = response?.message || '练习记录加载失败，请重试'
      return
    }
    total.value = Number(response.data?.total) || 0
    if (pageNo.value > totalPages.value) {
      await updateQuery(appliedFilters.value, totalPages.value, pageSize.value)
      return
    }
    records.value = (response.data?.result || []).map(record => ({
      ...record,
      practiceDate: record.completedTime || record.lastAnswerTime || record.startedTime,
      labels: [...new Set((record.labelNameSnapshot || '').split(/[、,，;；]/).map(label => label.trim()).filter(Boolean))]
    }))
    listReady.value = true
  } catch {
    if (id === requestId) listError.value = '练习记录加载失败，请重试'
  } finally {
    if (id === requestId) loading.value = false
  }
}

async function exportHistory() {
  exporting.value = true
  try {
    const response = await exportPracticeSessionHistory(queryFilters(appliedFilters.value))
    const blob = response?.data
    if (!(blob instanceof Blob) || blob.size === 0 || blob.type.includes('json') || blob.type.includes('text/html')) {
      throw new Error('未获取到 Excel 文件')
    }
    const downloadUrl = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = downloadUrl
    link.download = resolveExportFileName(response.headers?.['content-disposition'])
    document.body.appendChild(link)
    link.click()
    link.remove()
    setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000)
    ElMessage.success('练习记录导出成功')
  } catch {
    ElMessage.error('练习记录导出失败')
  } finally {
    exporting.value = false
  }
}

function resolveExportFileName(disposition = '') {
  const encoded = disposition.match(/filename\*=UTF-8''([^;]+)/i)?.[1]
  const filename = disposition.match(/filename="?([^";]+)"?/i)?.[1]
  try {
    if (encoded || filename) return decodeURIComponent(encoded || filename)
  } catch {
    if (filename) return filename
  }
  return `practice-history-${Date.now()}.xlsx`
}

watch(() => route.fullPath, () => {
  if (route.name !== 'PracticeHistory') return
  Object.assign(filterForm, appliedFilters.value)
  fetchPracticeHistory()
}, {immediate: true})
onMounted(fetchSummary)
</script>

<style scoped>
.archive-summary {
  margin-bottom: 16px;
}

.archive-summary-head {
  padding-block: 12px 0;
}

.archive-summary .learning-summary > div {
  padding-inline: var(--learning-gutter);
}

.archive-filters, .archive-footer {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  padding: 14px var(--learning-gutter);
}

.archive-date-range, .archive-filter-selects, .archive-pagination {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.learning-date {
  width: 144px;
  min-width: 0;
  min-height: var(--learning-control-height);
  padding: 0 8px;
  border: 1px solid var(--border-normal);
  border-radius: var(--learning-control-radius);
  background: var(--color-bg-elevated);
  color: var(--learning-ink);
  font: inherit;
}

.archive-select {
  width: 116px;
}

.archive-size {
  width: 104px;
}

.archive-filter-actions {
  margin-inline-start: auto;
}

.archive-row {
  display: grid;
  grid-template-columns: minmax(134px, 1.1fr) minmax(130px, 2.4fr) minmax(96px, 0.9fr) minmax(96px, 0.9fr) 68px 88px;
  align-items: center;
  gap: 12px;
  padding: 12px var(--learning-gutter);
  border-top: 1px solid var(--learning-line);
}

.archive-columns {
  padding-block: 9px;
  font-weight: 550;
}

.archive-columns > :nth-child(n+3), .record-accuracy, .record-progress, .record-status, .record-action {
  text-align: right;
}

.archive-row > div {
  min-width: 0;
  overflow-wrap: anywhere;
}

.record-labels {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin-top: 4px;
}

.record-reference {
  font-size: 12px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.record-mobile-label {
  display: none;
}

.record-link {
  color: var(--color-accent);
  padding-inline: 9px;
}

.archive-footer {
  justify-content: space-between;
  border-top: 1px solid var(--learning-line);
}

.archive-count-loading {
  visibility: hidden;
}

.archive-page-links {
  gap: 4px;
}

.page-number {
  min-width: 34px;
  padding-inline: 7px;
}

@media (max-width: 900px) {
  .archive-row {
    grid-template-columns: 120px minmax(100px, 1fr) 82px 82px 64px 78px;
    gap: 8px;
  }

  .record-when {
    font-size: 13px;
  }
}

@media (max-width: 680px) {
  .archive-pagination {
    flex-wrap: wrap;
  }

  .archive-page-links .page-number:not([aria-current='page']) {
    display: none;
  }

  .archive-columns {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    clip-path: inset(50%);
    overflow: hidden;
    white-space: nowrap;
    padding: 0;
    border: 0;
  }

  .archive-table {
    display: grid;
    gap: 8px;
    padding: 0 var(--learning-gutter) 12px;
  }

  .archive-record {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) auto;
    grid-template-areas: 'when when status' 'topic topic topic' 'progress accuracy action';
    gap: 8px;
    padding: 10px;
    background: var(--learning-inset);
    border: 1px solid var(--learning-line);
    border-radius: var(--learning-inset-radius);
  }

  .record-when {
    grid-area: when;
  }

  .record-topic {
    grid-area: topic;
  }

  .record-progress {
    grid-area: progress;
    text-align: left;
  }

  .record-accuracy {
    grid-area: accuracy;
  }

  .record-status {
    grid-area: status;
  }

  .record-action {
    grid-area: action;
  }

  .record-mobile-label {
    display: inline;
    font-weight: 400;
  }

  .record-labels .learning-tag {
    background: var(--learning-panel);
  }
}

@media (max-width: 420px) {
  .archive-date-range {
    width: 100%;
  }

  .learning-date {
    flex: 1 1 0;
    width: 0;
  }

  .archive-filter-selects {
    flex: 1 1 auto;
  }

  .archive-select {
    width: 100%;
  }

  .archive-filter-actions {
    gap: 5px;
  }

  .archive-filter-actions .learning-control {
    padding-inline: 9px;
  }
}
</style>
