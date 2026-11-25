<template>
  <div class="season-gallery">
    <section class="calendar-sheet" aria-labelledby="home-calendar-title" data-meteor-target="calendar">
      <div class="calendar-spine">
        <h2 id="home-calendar-title" class="widget-title">月历</h2>
        <time class="calendar-month" :datetime="monthKey">
          <span>{{ visibleMonth.getMonth() }}</span>月
        </time>
        <span class="calendar-year">{{ visibleMonth.getYear() }}年</span>
        <button type="button" class="calendar-today" @click="goToToday">回到今天</button>
      </div>

      <div class="calendar-body">
        <div class="calendar-controls">
          <span class="calendar-legend"><i aria-hidden="true"></i>节气</span>
          <div class="widget-controls" role="group" aria-label="翻阅月历">
            <button type="button" aria-label="上个月" @click="changeMonth(-1)">
              <ArrowLeft aria-hidden="true" />
            </button>
            <button type="button" aria-label="下个月" @click="changeMonth(1)">
              <ArrowRight aria-hidden="true" />
            </button>
          </div>
        </div>

        <table class="calendar-grid" :aria-label="`${visibleMonth.getYear()}年${visibleMonth.getMonth()}月`">
          <thead>
            <tr>
              <th v-for="weekday in weekdays" :key="weekday" scope="col" :aria-label="`星期${weekday}`">
                {{ weekday }}
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(week, index) in weeks" :key="index">
              <td v-for="entry in week" :key="entry.key">
                <button
                  v-if="entry.term"
                  type="button"
                  class="calendar-day calendar-day--term"
                  :class="{ 'is-today': entry.isToday }"
                  :aria-current="entry.isToday ? 'date' : undefined"
                  :aria-pressed="entry.key === activeDateKey"
                  :aria-label="`${visibleMonth.getMonth()}月${entry.day}日 ${entry.term.getName()}`"
                  @click="viewedTerm = entry.term"
                >
                  <time :datetime="entry.key">{{ entry.day }}</time>
                </button>
                <time
                  v-else-if="entry.day"
                  class="calendar-day"
                  :class="{ 'is-today': entry.isToday }"
                  :aria-current="entry.isToday ? 'date' : undefined"
                  :datetime="entry.key"
                >{{ entry.day }}</time>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <section class="solar-plate" aria-labelledby="home-solar-title" data-meteor-target="solar">
      <div class="solar-header">
        <h2 id="home-solar-title" class="widget-title">节气盘</h2>
        <span class="solar-folio">{{ termNumber }} / 24</span>
      </div>

      <div class="solar-dial">
        <svg class="solar-arc" viewBox="0 0 300 180" aria-hidden="true" focusable="false">
          <path class="solar-arc-line" d="M 26 154 A 124 124 0 0 1 274 154" />
          <path class="solar-arc-inner" d="M 50 154 A 100 100 0 0 1 250 154" />
          <line
            v-for="(tick, index) in dialTicks"
            :key="index"
            :x1="tick.x1"
            :x2="tick.x2"
            :y1="tick.y1"
            :y2="tick.y2"
            :class="{ 'is-active': index + 1 === termNumber }"
          />
          <circle :cx="activeTick.x2" :cy="activeTick.y2" r="4" class="solar-marker" />
        </svg>
        <div class="solar-readout" aria-live="polite">
          <span class="solar-mode">{{ isCurrentTerm ? '当令' : '选中' }}</span>
          <p class="solar-name">{{ activeTerm.getName() }}</p>
          <time class="solar-date" :datetime="activeDateKey">{{ formatDay(activeTermDay) }}</time>
        </div>
      </div>

      <div class="solar-footer">
        <p class="solar-next">
          <span>下个</span>
          <strong>{{ nextTerm.getName() }}</strong>
          <time :datetime="formatDateKey(nextTermDay)">{{ formatDay(nextTermDay) }}</time>
        </p>
        <div class="widget-controls" role="group" aria-label="翻阅节气">
          <button type="button" aria-label="上一个节气" @click="changeTerm(-1)">
            <ArrowLeft aria-hidden="true" />
          </button>
          <button type="button" aria-label="下一个节气" @click="changeTerm(1)">
            <ArrowRight aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted, shallowRef } from 'vue'
import { ArrowLeft, ArrowRight } from '@element-plus/icons-vue'
import { SolarDay, SolarTerm } from 'tyme4ts'

const weekdays = ['一', '二', '三', '四', '五', '六', '日']
const beijingFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Shanghai',
  calendar: 'gregory',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit'
})

function getBeijingDay() {
  const date = Object.fromEntries(beijingFormatter.formatToParts().map(part => [part.type, part.value]))
  return SolarDay.fromYmd(Number(date.year), Number(date.month), Number(date.day))
}

function formatMonthKey(month) {
  return `${String(month.getYear()).padStart(4, '0')}-${String(month.getMonth()).padStart(2, '0')}`
}

function formatDateKey(day) {
  return `${formatMonthKey(day)}-${String(day.getDay()).padStart(2, '0')}`
}

function formatDay(day) {
  return `${day.getMonth()}月${day.getDay()}日`
}

const today = shallowRef(getBeijingDay())
const visibleMonth = shallowRef(today.value.getSolarMonth())
const viewedTerm = shallowRef(null)
const monthKey = computed(() => formatMonthKey(visibleMonth.value))
const todayKey = computed(() => formatDateKey(today.value))
const currentTerm = computed(() => today.value.getTerm())
const activeTerm = computed(() => viewedTerm.value || currentTerm.value)
const nextTerm = computed(() => activeTerm.value.next(1))
const activeTermDay = computed(() => activeTerm.value.getSolarDay())
const nextTermDay = computed(() => nextTerm.value.getSolarDay())
const activeDateKey = computed(() => formatDateKey(activeTermDay.value))
const isCurrentTerm = computed(() => activeDateKey.value === formatDateKey(currentTerm.value.getSolarDay()))
// 库以冬至为 0，公历年展盘从 1 月的小寒排到 12 月的冬至。
const termNumber = computed(() => activeTerm.value.getIndex() || 24)

const weeks = computed(() => {
  const year = visibleMonth.value.getYear()
  const month = visibleMonth.value.getMonth()
  const firstDay = SolarDay.fromYmd(year, month, 1)
  const offset = (firstDay.getWeek().getIndex() + 6) % 7
  const termIndex = month * 2 - 1
  const terms = [SolarTerm.fromIndex(year, termIndex), SolarTerm.fromIndex(year, termIndex + 1)]
  const termsByDay = new Map(terms.map(term => [term.getSolarDay().getDay(), term]))
  const dayCount = visibleMonth.value.getDayCount()

  return Array.from({ length: 6 }, (_, week) => weekdays.map((_, weekday) => {
    const slot = week * 7 + weekday
    const day = slot - offset + 1
    if (day < 1 || day > dayCount) {
      return { key: `blank-${slot}` }
    }

    const key = `${monthKey.value}-${String(day).padStart(2, '0')}`
    return { day, key, isToday: key === todayKey.value, term: termsByDay.get(day) }
  }))
})

const dialTicks = Array.from({ length: 24 }, (_, index) => {
  const angle = Math.PI + Math.PI * (index + 0.5) / 24
  const inner = index % 6 === 0 ? 108 : 115
  return {
    x1: 150 + Math.cos(angle) * inner,
    y1: 154 + Math.sin(angle) * inner,
    x2: 150 + Math.cos(angle) * 124,
    y2: 154 + Math.sin(angle) * 124
  }
})
const activeTick = computed(() => dialTicks[termNumber.value - 1])

function changeMonth(direction) {
  visibleMonth.value = visibleMonth.value.next(direction)
}

function changeTerm(direction) {
  const term = activeTerm.value.next(direction)
  viewedTerm.value = term
  visibleMonth.value = term.getSolarDay().getSolarMonth()
}

function goToToday() {
  visibleMonth.value = today.value.getSolarMonth()
  viewedTerm.value = null
}

function refreshToday() {
  const date = getBeijingDay()
  if (formatDateKey(date) === todayKey.value) return

  const followsCurrentMonth = monthKey.value === formatMonthKey(today.value)
  today.value = date
  if (followsCurrentMonth && !viewedTerm.value) {
    visibleMonth.value = date.getSolarMonth()
  }
}

let dateTimer
onMounted(() => {
  dateTimer = window.setInterval(refreshToday, 30000)
  document.addEventListener('visibilitychange', refreshToday)
})
onUnmounted(() => {
  window.clearInterval(dateTimer)
  document.removeEventListener('visibilitychange', refreshToday)
})
</script>

<style scoped>
@font-face {
  font-family: 'Ma Shan Zheng Widgets';
  src: url('/fonts/home-widgets.woff2') format('woff2');
  font-style: normal;
  font-weight: 400;
  font-display: swap;
}

.season-gallery {
  display: grid;
  grid-template-columns: minmax(0, 1.17fr) minmax(0, 0.94fr);
  align-items: end;
  gap: clamp(28px, 7vw, 112px);
  width: min(100%, 1080px);
  color: var(--poem-ink);
  font: 400 1rem/1.25 'Ma Shan Zheng Widgets', 'Kaiti SC', KaiTi, STKaiti, serif;
}

.calendar-sheet,
.solar-plate {
  min-width: 0;
  border-block-start: 1px solid var(--widget-line-strong);
  border-block-end: 1px solid var(--widget-line);
  background: var(--widget-paper);
}

.calendar-sheet {
  display: grid;
  grid-template-columns: minmax(92px, 0.32fr) minmax(0, 1fr);
  padding: 16px 0;
}

.calendar-spine {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  padding-inline: clamp(12px, 2.1vw, 30px) 8px;
  border-inline-end: 1px solid var(--widget-line);
}

.widget-title {
  margin: 0;
  color: var(--poem-ink);
  font: inherit;
  font-size: 1.3rem;
  letter-spacing: 0.12em;
}

.calendar-month {
  display: flex;
  align-items: baseline;
  gap: 4px;
  margin-block-start: 15px;
  white-space: nowrap;
}

.calendar-month span {
  font-size: clamp(2.7rem, 5.5vw, 4.9rem);
  line-height: 0.95;
}

.calendar-year,
.calendar-legend,
.solar-folio,
.solar-mode,
.solar-date,
.solar-next > span {
  color: var(--poem-credit-ink);
}

.calendar-year {
  margin-top: 9px;
}

.calendar-today {
  margin-top: auto;
  padding: 10px 0 2px;
  border: 0;
  background: transparent;
  color: var(--widget-accent);
  text-underline-offset: 4px;
  cursor: pointer;
}

.calendar-today:hover {
  text-decoration: underline;
}

.calendar-body {
  min-width: 0;
  padding-inline: clamp(9px, 1.8vw, 24px);
}

.calendar-controls,
.solar-header,
.solar-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}

.calendar-legend {
  display: inline-flex;
  align-items: center;
  gap: 7px;
}

.calendar-legend i,
.calendar-day--term::after {
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: var(--widget-accent);
}

.widget-controls {
  display: flex;
  gap: 3px;
}

.widget-controls button {
  display: grid;
  width: 32px;
  height: 32px;
  place-items: center;
  border: 1px solid transparent;
  border-radius: 50%;
  background: transparent;
  color: var(--poem-ink);
  cursor: pointer;
}

.widget-controls button:hover,
.calendar-day--term:hover,
.calendar-day--term[aria-pressed='true'] {
  border-color: var(--widget-line-strong);
  background: var(--widget-hover);
}

.widget-controls svg {
  width: 14px;
  height: 14px;
}

.season-gallery button:focus-visible {
  outline: 2px solid var(--widget-accent);
  outline-offset: 2px;
}

.calendar-grid {
  width: 100%;
  border-collapse: collapse;
  table-layout: fixed;
  text-align: center;
}

.calendar-grid th {
  height: 28px;
  color: var(--poem-credit-ink);
  font-weight: 400;
}

.calendar-grid tbody tr {
  border-top: 1px solid var(--widget-line);
}

.calendar-grid td {
  height: 31px;
  padding: 0;
}

.calendar-day {
  position: relative;
  display: inline-grid;
  width: min(100%, 29px);
  height: 29px;
  place-items: center;
  padding: 0 0 2px;
  border: 1px solid transparent;
  border-radius: 50%;
  background: transparent;
  color: inherit;
  font: inherit;
  line-height: 1;
  vertical-align: middle;
}

.calendar-day--term {
  color: var(--widget-accent);
  cursor: pointer;
}

.calendar-day--term::after {
  position: absolute;
  inset-block-end: 3px;
  inset-inline-start: calc(50% - 2px);
  content: '';
}

.calendar-day.is-today {
  border-color: var(--poem-ink);
  background: var(--poem-ink);
  color: var(--widget-today-ink);
}

.calendar-day.is-today::after {
  background: currentColor;
}

.solar-plate {
  display: grid;
  justify-items: stretch;
  padding: 18px clamp(12px, 2vw, 28px) 11px;
}

.solar-folio {
  letter-spacing: 0.1em;
}

.solar-dial {
  position: relative;
  width: min(100%, 326px);
  margin: 0 auto;
}

.solar-arc {
  display: block;
  width: 100%;
  fill: none;
}

.solar-arc-line,
.solar-arc-inner,
.solar-arc line {
  stroke: var(--widget-line-strong);
}

.solar-arc-inner {
  stroke-dasharray: 1 4;
  opacity: 0.7;
}

.solar-arc .is-active {
  stroke: var(--widget-accent);
  stroke-width: 2;
}

.solar-marker {
  fill: var(--widget-accent);
  stroke: var(--widget-today-ink);
  stroke-width: 1.5;
}

.solar-readout {
  position: absolute;
  inset: 53% 0 auto;
  transform: translateY(-50%);
  text-align: center;
}

.solar-mode {
  font-size: 0.875rem;
  letter-spacing: 0.16em;
}

.solar-name {
  margin: 2px 0 3px;
  font-size: clamp(2.6rem, 5vw, 3.8rem);
  line-height: 1;
}

.solar-footer {
  padding-block-start: 4px;
  border-block-start: 1px solid var(--widget-line);
}

.solar-next {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 0 8px;
  margin: 0;
}

.solar-next strong {
  font-size: 1.15rem;
  font-weight: 400;
}

@media (max-width: 680px) {
  .season-gallery {
    grid-template-columns: minmax(0, 1fr);
    gap: 24px;
    width: min(100%, 450px);
  }

  .calendar-sheet {
    grid-template-columns: minmax(82px, 0.3fr) minmax(0, 1fr);
  }

  .widget-controls button {
    width: 36px;
    height: 36px;
  }
}
</style>
