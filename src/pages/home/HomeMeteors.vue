<template>
  <svg
    ref="sky"
    class="home-sky"
    :viewBox="scene ? `0 0 ${scene.width} ${scene.height}` : '0 0 1 1'"
    aria-hidden="true"
    focusable="false"
  >
    <defs>
      <linearGradient
        v-for="meteor in meteors"
        :id="`home-meteor-trail-${meteor.name}`"
        :key="meteor.name"
        :style="{ color: dark ? meteor.night : meteor.day }"
        gradientUnits="userSpaceOnUse"
        x1="-168"
        x2="0"
      >
        <stop offset="0" stop-opacity="0" />
        <stop offset="0.38" stop-opacity="0.26" />
        <stop offset="0.8" stop-opacity="0.71" />
        <stop offset="1" stop-opacity="0.96" />
      </linearGradient>
    </defs>

    <g class="meteor-routes">
      <g
        v-for="(flight, index) in flights"
        :key="flight.id"
        :ref="node => trackFlightNode(flight.id, node)"
        :style="{ color: dark ? flight.meteor.night : flight.meteor.day }"
        class="meteor-route"
        opacity="0"
      >
        <animateMotion
          :path="flight.path"
          rotate="auto"
          :begin="`${flight.startTime}s`"
          :dur="`${flight.duration}s`"
          calcMode="spline"
          keySplines="0.37 0.13 0.68 0.65"
          @endEvent="launchNext(index, flight.id)"
        />
        <animate
          attributeName="opacity"
          :begin="`${flight.startTime}s`"
          :dur="`${flight.duration}s`"
          values="0;0.9;0.8;0"
          keyTimes="0;0.09;0.81;1"
        />
        <g :transform="`scale(${flight.scale})`">
          <path d="M -168 0 Q -68 0 -11 -3 L 0 0 L -11 3 Q -68 0 -168 0 Z" :fill="flight.trail" />
          <path d="M -168 0 H 0" :stroke="flight.trail" />
          <circle r="6.5" class="meteor-halo" />
          <path d="M 0 -4 L 1 -1 L 5 0 L 1 1 L 0 4 L -1 1 L -5 0 L -1 -1 Z" class="meteor-head" />
        </g>
      </g>
    </g>

    <g class="meteor-still" fill="none">
      <path
        v-for="flight in stillFlights"
        :key="flight.id"
        :d="flight.path"
        :stroke="dark ? flight.meteor.night : flight.meteor.day"
        pathLength="100"
      />
    </g>

    <HomeMeteorImpacts :points="points" :bursts="bursts" :cooling="cooling" :reduced-motion="reducedMotion" />
  </svg>
</template>

<script setup>
import { onMounted, onUnmounted, ref, shallowReactive, shallowRef } from 'vue'
import HomeMeteorImpacts from './HomeMeteorImpacts.vue'
import { between, createImpactBurst, crossesImpactPoint, placeImpactPoints } from './meteorImpacts'

defineProps({
  dark: Boolean
})

const meteors = [
  { name: 'blue', day: '#507cc4', night: '#9fc0ff', firstDelay: 0.24, pause: [0.45, 1.6] },
  { name: 'violet', day: '#8a62bb', night: '#c7a6f8', firstDelay: 1.02, pause: [0.82, 2.2] },
  { name: 'jade', day: '#308978', night: '#77dbca', firstDelay: 2.08, pause: [0.55, 1.68] },
  { name: 'rose', day: '#b15a7e', night: '#f0a8c7', firstDelay: 3.01, pause: [0.72, 2.42] },
  { name: 'amber', day: '#a97532', night: '#f5c776', firstDelay: 4.32, pause: [1, 2.7] }
]

const sky = ref(null)
const scene = shallowRef(null)
const flights = shallowRef([])
const stillFlights = shallowRef([])
const points = shallowRef([])
const bursts = shallowRef([])
const reducedMotion = ref(false)
const cooling = shallowReactive(new Map())
const flightNodes = new Map()
const previousHeads = new Map()
const overshoot = 80
const rechargeSeconds = 8
let targetQueue = []
let flightsUntilPoint = 3
let lastFlightId = 0
let targetElements = []
let resizeObserver
let intersectionObserver
let motionPreference
let isInView = true
let sampleRequest = null
let lastSampleAt = -Infinity

function takeTarget() {
  flightsUntilPoint--
  if (flightsUntilPoint <= 0) {
    flightsUntilPoint = Math.floor(between(4, 7))
    const fieldTop = sky.value.getBoundingClientRect().top
    const ready = points.value.filter(point => (
      !cooling.has(point.kind) && point.y + fieldTop > 70 && point.y + fieldTop < window.innerHeight - 8
    ))
    if (ready.length) {
      return ready[Math.floor(between(0, ready.length))]
    }
  }

  if (!targetQueue.length) {
    const { width, height, targets } = scene.value
    const roamingArea = { x: width * 0.08, y: height * 0.08, width: width * 0.84, height: height * 0.84 }
    targetQueue = [...targets, roamingArea, roamingArea]
    // 每轮打乱穿越区域，诗句、月历和节气盘都能轮到。
    for (let index = targetQueue.length - 1; index > 0; index--) {
      const other = Math.floor(between(0, index + 1))
      const target = targetQueue[index]
      targetQueue[index] = targetQueue[other]
      targetQueue[other] = target
    }
  }

  const target = targetQueue.pop()
  return {
    x: target.x + target.width * between(0.14, 0.86),
    y: target.y + target.height * between(0.16, 0.84)
  }
}

function getStart(index, width, height) {
  if (index === 0) return { x: -overshoot, y: height * between(0.12, 0.82) }
  if (index === 1) return { x: width + overshoot, y: height * between(0.09, 0.79) }
  if (index === 4) return { x: width * between(0.12, 0.88), y: height + overshoot }

  const x = index === 2 ? width * between(0.08, 0.52) : width * between(0.54, 0.96)
  return { x, y: -overshoot }
}

function makeFlight(index, delay) {
  const { width, height } = scene.value
  const meteor = meteors[index]
  const start = getStart(index, width, height)
  const hit = takeTarget()
  const dx = hit.x - start.x
  const dy = hit.y - start.y
  const distance = Math.hypot(dx, dy)
  const exitX = dx > 0 ? width + overshoot : -overshoot
  const exitY = dy > 0 ? height + overshoot : -overshoot
  const timeToExit = Math.min(dx ? (exitX - start.x) / dx : Infinity, dy ? (exitY - start.y) / dy : Infinity)
  const endX = start.x + dx * timeToExit
  const endY = start.y + dy * timeToExit
  const bend = Math.min(width, height, distance) * between(-0.1, 0.1)
  const controlX = (start.x + hit.x) / 2 - dy / distance * bend
  const controlY = (start.y + hit.y) / 2 + dx / distance * bend
  const duration = Math.min(5.8, Math.max(2.45, distance * timeToExit / between(295, 435)))
  const scale = width < 681 ? between(0.52, 0.84) : between(0.9, 1.36)

  return {
    id: ++lastFlightId,
    meteor,
    trail: `url(#home-meteor-trail-${meteor.name})`,
    path: `M ${start.x} ${start.y} Q ${controlX} ${controlY} ${hit.x} ${hit.y} T ${endX} ${endY}`,
    startTime: sky.value.getCurrentTime() + delay,
    duration,
    scale
  }
}

function launchNext(index, completedId) {
  if (flights.value[index]?.id !== completedId) return

  previousHeads.delete(completedId)
  const nextFlights = flights.value.slice()
  nextFlights[index] = makeFlight(index, between(...meteors[index].pause))
  flights.value = nextFlights
}

function measureScene() {
  const field = sky.value.getBoundingClientRect()
  const { width, height } = field
  if (!width || !height) return

  const targets = targetElements.map(element => {
    const box = element.getBoundingClientRect()
    return {
      name: element.dataset.meteorTarget,
      x: box.left - field.left,
      y: box.top - field.top,
      width: box.width,
      height: box.height
    }
  })
  scene.value = { width, height, targets }
  points.value = placeImpactPoints(scene.value)
  previousHeads.clear()
  bursts.value = []
  targetQueue = []
  flightsUntilPoint = 3
  flights.value = meteors.map((meteor, index) => makeFlight(index, meteor.firstDelay + between(0, 0.16)))
  stillFlights.value = flights.value
}

function trackFlightNode(id, node) {
  if (node) {
    flightNodes.set(id, node)
  } else {
    flightNodes.delete(id)
  }
}

function sampleImpactFrame(timestamp) {
  const interval = reducedMotion.value ? 54 : 16
  if (scene.value && timestamp - lastSampleAt >= interval) {
    lastSampleAt = timestamp
    const now = sky.value.getCurrentTime()
    for (const [kind, readyAt] of cooling) {
      if (now >= readyAt) cooling.delete(kind)
    }
    if (bursts.value.some(burst => burst.expiresAt <= now)) {
      bursts.value = bursts.value.filter(burst => burst.expiresAt > now)
    }

    for (const flight of flights.value) {
      const progress = (now - flight.startTime) / flight.duration
      if (progress <= 0.025 || progress >= 0.975) continue

      const matrix = flightNodes.get(flight.id)?.getCTM()
      if (!matrix) continue

      const head = { x: matrix.e, y: matrix.f }
      // 用前后两次采样的线段判定，避免快速掠过时跳过光点。
      const previous = previousHeads.get(flight.id) || head
      for (const point of points.value) {
        if (cooling.has(point.kind) || !crossesImpactPoint(previous, head, point)) continue

        cooling.set(point.kind, now + rechargeSeconds)
        const burst = createImpactBurst(point, scene.value, bursts.value.length, reducedMotion.value, now)
        bursts.value = [...bursts.value, burst]
      }
      previousHeads.set(flight.id, head)
    }
  }
  sampleRequest = window.requestAnimationFrame(sampleImpactFrame)
}

function stopSampling() {
  if (sampleRequest === null) return

  window.cancelAnimationFrame(sampleRequest)
  sampleRequest = null
  lastSampleAt = -Infinity
  previousHeads.clear()
  bursts.value = []
}

function syncPlayback() {
  // 减少动态效果时，星头轨迹只用于判定命中，页面只绘制静态尾迹和亮环。
  reducedMotion.value = motionPreference.matches
  if (document.hidden || !isInView) {
    sky.value.pauseAnimations()
    stopSampling()
  } else {
    sky.value.unpauseAnimations()
    if (sampleRequest === null) sampleRequest = window.requestAnimationFrame(sampleImpactFrame)
  }
}

onMounted(() => {
  targetElements = [...sky.value.parentElement.querySelectorAll('[data-meteor-target]')]
  motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)')
  motionPreference.addEventListener('change', syncPlayback)
  document.addEventListener('visibilitychange', syncPlayback)
  syncPlayback()

  resizeObserver = new ResizeObserver(measureScene)
  resizeObserver.observe(sky.value)
  for (const target of targetElements) resizeObserver.observe(target)
  intersectionObserver = new IntersectionObserver(([entry]) => {
    isInView = entry.isIntersecting
    syncPlayback()
  })
  intersectionObserver.observe(sky.value)
})

onUnmounted(() => {
  stopSampling()
  resizeObserver?.disconnect()
  intersectionObserver?.disconnect()
  motionPreference?.removeEventListener('change', syncPlayback)
  document.removeEventListener('visibilitychange', syncPlayback)
})
</script>

<style scoped>
.home-sky {
  position: absolute;
  inset: 0;
  z-index: 2;
  width: 100%;
  height: 100%;
  pointer-events: none;
}

.home-sky stop {
  stop-color: currentColor;
}

.meteor-halo {
  fill: currentColor;
  opacity: 0.28;
}

.meteor-head {
  fill: currentColor;
}

.meteor-still {
  display: none;
  stroke-dasharray: 5 95;
  stroke-dashoffset: -44;
  opacity: 0.36;
}

@media (prefers-reduced-motion: reduce) {
  .meteor-routes {
    visibility: hidden;
  }

  .meteor-still {
    display: block;
  }
}
</style>
