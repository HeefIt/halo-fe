<template>
  <div class="home app-shell app-shell--internal" :class="{ 'is-dark': themeStore.isDark }">
    <AppHeader />

    <main class="poem-hero" aria-label="首页">
      <HomeMeteors :dark="themeStore.isDark" />
      <figure class="poem">
        <blockquote class="poem-lines" data-meteor-target="poem">
          <p>
            <span>纸上得来终觉浅，</span>
            <span>绝知此事要躬行。</span>
          </p>
        </blockquote>
        <figcaption class="poem-credit">WLL/陆游<cite>《冬夜读书示子聿》</cite></figcaption>
      </figure>
      <HomeSeasonWidgets class="home-widgets" />
    </main>

    <NoticeDialog
      v-model="showPopupDialog"
      :notice="popupNotice"
      mode="popup"
      @close-today="handleCloseNoticeForToday"
      @close-forever="handleCloseNoticeForever"
    />
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { closeNotice, closeNoticeForToday, getCurrentPopupNotice } from '@/api/modules/notice'
import { useThemeStore } from '@/stores/modules/theme'
import NoticeDialog from '@/components/notice/NoticeDialog.vue'
import AppHeader from '@/layouts/AppHeader.vue'
import HomeMeteors from './HomeMeteors.vue'
import HomeSeasonWidgets from './HomeSeasonWidgets.vue'

const themeStore = useThemeStore()
const popupNotice = ref(null)
const showPopupDialog = ref(false)

async function fetchPopupNotice() {
  try {
    const res = await getCurrentPopupNotice(1)
    if (res.success) {
      popupNotice.value = res.data || null
      showPopupDialog.value = !!res.data
    }
  } catch (error) {
    console.error('获取弹窗公告失败:', error)
  }
}

async function handleCloseNoticeForToday() {
  if (!popupNotice.value?.id) {
    showPopupDialog.value = false
    return
  }
  try {
    const res = await closeNoticeForToday(popupNotice.value.id)
    if (res.success) {
      ElMessage.success('今日内将不再弹出该公告')
      showPopupDialog.value = false
      return
    }
    ElMessage.error(res.message || '关闭公告失败')
  } catch (error) {
    console.error('今日关闭公告失败:', error)
    ElMessage.error('关闭公告失败')
  }
}

async function handleCloseNoticeForever() {
  if (!popupNotice.value?.id) {
    showPopupDialog.value = false
    return
  }
  try {
    const res = await closeNotice(popupNotice.value.id)
    if (res.success) {
      ElMessage.success('该公告后续将不再弹出')
      showPopupDialog.value = false
      return
    }
    ElMessage.error(res.message || '关闭公告失败')
  } catch (error) {
    console.error('关闭公告失败:', error)
    ElMessage.error('关闭公告失败')
  }
}

onMounted(fetchPopupNotice)
</script>

<style scoped>
@font-face {
  font-family: 'Ma Shan Zheng';
  src: url('/fonts/home-poem.woff2') format('woff2');
  font-style: normal;
  font-weight: 400;
  font-display: swap;
  unicode-range: U+3002, U+4E0A, U+4E8B, U+5F97, U+6765, U+6B64, U+6D45,
    U+77E5, U+7EB8, U+7EC8, U+7EDD, U+884C, U+8981, U+89C9, U+8EAC, U+FF0C;
}

.home {
  --poem-ink: #25324d;
  --poem-credit-ink: #536079;
  --widget-accent: #3a5484;
  --widget-paper: rgba(253, 253, 255, 0.58);
  --widget-line: #d4daea;
  --widget-line-strong: #9caac6;
  --widget-hover: #e8edf8;
  --widget-today-ink: #f8faff;
  background: linear-gradient(145deg, #edf1fa, #faf9fd 55%, #eff0f8);
}

.home.is-dark {
  --poem-ink: #e1e8fe;
  --poem-credit-ink: #aab6d2;
  --widget-accent: #b4cbfa;
  --widget-paper: rgba(23, 30, 49, 0.68);
  --widget-line: #303b53;
  --widget-line-strong: #5c6c8e;
  --widget-hover: #25334e;
  --widget-today-ink: #182239;
  background: linear-gradient(145deg, #1a233a, #121829 55%, #171a2c);
}

.poem-hero {
  position: relative;
  isolation: isolate;
  box-sizing: border-box;
  display: grid;
  grid-template-rows: minmax(280px, 1fr) auto;
  place-items: center;
  row-gap: clamp(20px, 4vh, 48px);
  min-height: 100vh;
  min-height: 100svh;
  padding: 94px clamp(1rem, 6vw, 6rem) clamp(32px, 5.5vh, 66px);
}

.poem,
.home-widgets {
  position: relative;
  z-index: 1;
}

.poem,
.poem-lines,
.poem-lines p {
  margin: 0;
}

.poem {
  max-inline-size: 100%;
}

.poem-lines {
  color: var(--poem-ink);
  font-family: 'Ma Shan Zheng', 'Kaiti SC', KaiTi, STKaiti, serif;
  font-size: clamp(1.625rem, 7.6vw, 5.5rem);
  font-weight: 400;
  line-height: 1.32;
  letter-spacing: 0.025em;
}

.poem-lines span {
  display: block;
}

.poem-lines span + span {
  margin-inline-start: 0.8em;
}

.poem-credit {
  margin-block-start: clamp(1rem, 2.8vw, 1.9rem);
  color: var(--poem-credit-ink);
  font-size: 0.875rem;
  letter-spacing: 0.08em;
  text-align: end;
}

.poem-credit cite {
  font-style: normal;
}

@media (max-width: 680px) {
  .poem-hero {
    grid-template-rows: minmax(210px, 1fr) auto;
    padding-block-start: 83px;
  }

  .poem-lines {
    font-size: clamp(1.625rem, 9vw, 3.7rem);
  }
}
</style>
