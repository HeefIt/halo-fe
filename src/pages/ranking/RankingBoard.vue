<template>
  <div class="app-shell app-shell--internal learning-page">
    <AppHeader/>
    <main class="learning-workspace">
      <header class="learning-heading">
        <h1>{{ detail ? title : '排行榜' }}</h1>
        <div v-if="detail" class="learning-heading-actions">
          <RouterLink class="learning-control" :to="backLink">返回排行榜</RouterLink>
          <button class="learning-control" type="button" :disabled="loading" @click="loadRankings">刷新榜单</button>
        </div>
      </header>

      <div v-if="!detail" class="rank-filters">
        <div class="learning-controls rank-filters-group" role="group" aria-label="排行指标">
          <button
              v-for="metric in metrics"
              :key="metric.value"
              class="learning-control"
              type="button"
              :aria-pressed="rankingType === metric.value"
              @click="selectedType = metric.value"
          >{{ metric.label }}
          </button>
        </div>
        <div class="learning-controls rank-filters-group" role="group" aria-label="时间范围">
          <button
              v-for="range in ranges"
              :key="range.value"
              class="learning-control"
              type="button"
              :aria-pressed="timeRange === range.value"
              @click="selectedTime = range.value"
          >{{ range.label }}
          </button>
        </div>
      </div>

      <section class="learning-panel" aria-labelledby="ranking-heading" :aria-busy="loading">
        <header class="learning-panel-head">
          <div class="rank-title-line">
            <h2 id="ranking-heading">{{ detail ? '榜单' : title }}</h2>
            <span v-if="ready" class="learning-muted">展示 {{ rankings.length }} 人</span>
          </div>
          <div v-if="ready && userStore.userId" class="rank-personal learning-number">
            <span class="learning-muted">我的排名</span>
            <strong>{{ myRank ? `#${myRank}` : '未上榜' }}</strong>
          </div>
        </header>

        <div v-if="loading" class="learning-list-state" role="status">正在加载榜单…</div>
        <div v-else-if="errorMessage" class="learning-list-state">
          <p role="alert">{{ errorMessage }}</p>
          <button class="learning-control" type="button" @click="loadRankings">重试</button>
        </div>
        <div v-else-if="rankings.length === 0" class="learning-list-state" role="status">当前榜单暂无排行数据</div>
        <table v-else class="rank-table" aria-labelledby="ranking-heading">
          <thead class="learning-table-head">
          <tr>
            <th scope="col">名次</th>
            <th scope="col">学习者</th>
            <th scope="col">{{ metricLabel }}</th>
            <th scope="col">趋势</th>
          </tr>
          </thead>
          <tbody>
          <tr v-for="(item, index) in rankings" :key="item.userId ?? item.id ?? index"
              :class="{ 'rank-my-row': isMe(item) }">
            <td>
              <span class="rank-place learning-number" :class="medalClasses[index]">{{ index + 1 }}</span>
            </td>
            <td>
              <div class="rank-user">
                  <span class="rank-avatar" aria-hidden="true">
                    {{ Array.from(item.userName || '学')[0] }}
                    <img v-if="item.avatar" :src="item.avatar" alt="" @error="$event.target.hidden = true"/>
                  </span>
                <div class="rank-user-name">
                  <strong>{{ item.userName || '学习者' }}</strong>
                  <span v-if="isMe(item)" class="learning-tag learning-tag--blue">我</span>
                </div>
              </div>
            </td>
            <td class="rank-score learning-number">{{ item.value ?? '—' }}</td>
            <td class="rank-trend" :class="{ 'trend-up': item.trend === 'up', 'trend-down': item.trend === 'down' }">
              {{ trends[item.trend] || '—' }}
            </td>
          </tr>
          </tbody>
        </table>
      </section>
    </main>
  </div>
</template>

<script setup>
import {computed, ref, watch} from 'vue'
import {useRoute} from 'vue-router'
import {getRankDetail, getRankList} from '@/api/modules/question/subject'
import AppHeader from '@/layouts/AppHeader.vue'
import {useUserStore} from '@/stores/modules/user'
import '@/styles/learning-list.css'

const props = defineProps({detail: Boolean})
const route = useRoute()
const userStore = useUserStore()

const ranges = [
  {label: '今日', value: 'today'},
  {label: '本周', value: 'week'},
  {label: '本月', value: 'month'}
]
const metrics = [
  {label: '练习量', value: 'problemCount'},
  {label: '综合得分', value: 'score'},
  {label: '答对题数', value: 'correctCount'}
]
const medalClasses = ['rank-gold', 'rank-silver', 'rank-bronze']
const trends = {up: '上升', down: '下降', same: '持平'}
const selectedTime = ref(route.query.time)
const selectedType = ref(route.query.type)
const range = computed(() => {
  const value = props.detail ? route.query.time : selectedTime.value
  return ranges.find(option => option.value === value) || ranges[0]
})
const metric = computed(() => {
  const value = props.detail ? route.query.type : selectedType.value
  return metrics.find(option => option.value === value) || metrics[0]
})
const timeRange = computed(() => range.value.value)
const rankingType = computed(() => metric.value.value)
const metricLabel = computed(() => metric.value.label)
const title = computed(() => `${range.value.label}${metricLabel.value}榜`)
const backLink = computed(() => ({name: 'Ranking', query: {time: timeRange.value, type: rankingType.value}}))

const loading = ref(false)
const errorMessage = ref('')
const rankings = ref([])
const myRank = ref(null)
const ready = computed(() => !loading.value && !errorMessage.value)
let requestId = 0

function isMe(item) {
  const id = item.userId ?? item.id
  return id != null && userStore.userId != null && String(id) === String(userStore.userId)
}

async function loadRankings() {
  const id = ++requestId
  const userId = userStore.userId
  loading.value = true
  errorMessage.value = ''

  try {
    const response = userId
        ? await getRankDetail(timeRange.value, rankingType.value, userId)
        : await getRankList(timeRange.value, rankingType.value)
    if (id !== requestId) return
    if (response?.success === false || response?.code !== 200) {
      errorMessage.value = response?.message || '榜单加载失败，请重试'
      return
    }
    const data = response.data
    rankings.value = (userId ? data?.rankings : data) || []
    const rank = Number(data?.currentUserRank)
    myRank.value = rank > 0 ? rank : null
  } catch {
    if (id === requestId) errorMessage.value = '榜单加载失败，请重试'
  } finally {
    if (id === requestId) loading.value = false
  }
}

watch([timeRange, rankingType, () => userStore.userId], loadRankings, {immediate: true})
</script>

<style scoped>
.rank-filters {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px 24px;
  margin-bottom: 12px;
}

.rank-filters-group {
  gap: 4px;
}

.rank-title-line {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 4px 12px;
}

.rank-personal {
  display: flex;
  align-items: baseline;
  gap: 8px;
  padding: 5px 10px;
  border-radius: var(--learning-inset-radius);
  background: var(--color-accent-light);
  color: var(--color-accent);
}

.rank-table {
  width: 100%;
  border-collapse: collapse;
  table-layout: fixed;
}

.rank-table :is(th, td) {
  padding: 10px 8px;
  text-align: left;
  border-top: 1px solid var(--learning-line);
}

.rank-table th {
  font-weight: 550;
}

.rank-table :is(th, td):first-child {
  width: 82px;
  padding-left: var(--learning-gutter);
}

.rank-table :is(th, td):nth-child(3) {
  width: 116px;
  text-align: right;
  overflow-wrap: anywhere;
}

.rank-table :is(th, td):last-child {
  width: 96px;
  padding-right: var(--learning-gutter);
  text-align: right;
}

.rank-my-row {
  background: var(--color-accent-light);
}

.rank-my-row td:first-child {
  box-shadow: inset 3px 0 var(--color-accent);
}

.rank-my-row .learning-tag {
  background: var(--color-accent-subtle);
}

.rank-place {
  display: inline-grid;
  min-width: 30px;
  min-height: 27px;
  padding: 0 4px;
  place-items: center;
  border: 1px solid transparent;
  border-radius: var(--learning-control-radius);
  color: var(--learning-muted);
  font-weight: 650;
}

.rank-gold {
  --medal: #8a620d;
}

.rank-silver {
  --medal: #586b83;
}

.rank-bronze {
  --medal: #935436;
}

:global(:root[data-theme='dark'] .learning-page .rank-gold) {
  --medal: #e3bc66;
}

:global(:root[data-theme='dark'] .learning-page .rank-silver) {
  --medal: #bdcce0;
}

:global(:root[data-theme='dark'] .learning-page .rank-bronze) {
  --medal: #e3a389;
}

.rank-place:is(.rank-gold, .rank-silver, .rank-bronze) {
  border-color: color-mix(in srgb, var(--medal) 32%, transparent);
  background: color-mix(in srgb, var(--medal) 10%, transparent);
  color: var(--medal);
}

.rank-user {
  display: flex;
  align-items: center;
  gap: 10px;
}

.rank-avatar {
  position: relative;
  display: grid;
  flex: 0 0 34px;
  height: 34px;
  place-items: center;
  overflow: hidden;
  border-radius: 50%;
  background: var(--color-bg-subtle);
  color: var(--learning-muted);
  font-weight: 600;
}

.rank-avatar img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.rank-user-name {
  min-width: 0;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 2px 8px;
}

.rank-user-name strong {
  overflow-wrap: anywhere;
  font-weight: 600;
}

.rank-score {
  font-weight: 650;
}

.rank-trend {
  color: var(--learning-muted);
  font-size: 13px;
}

.rank-trend.trend-up {
  color: var(--color-accent);
}

.rank-trend.trend-down {
  color: var(--color-error);
}

@media (max-width: 560px) {
  .rank-filters {
    align-items: flex-start;
    flex-direction: column;
  }

  .rank-table :is(th, td):first-child {
    width: 55px;
    padding-right: 2px;
  }

  .rank-table :is(th, td):nth-child(3) {
    width: 68px;
  }

  .rank-table :is(th, td):last-child {
    width: 47px;
    padding-left: 0;
  }

  .rank-user {
    gap: 7px;
  }

  .rank-avatar {
    flex-basis: 28px;
    height: 28px;
  }
}
</style>
