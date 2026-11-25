<template>
  <div
    v-if="variant === 'ring'"
    class="hero-meteor__orbit"
    :class="{ 'hero-meteor__orbit--playing': isInView }"
    aria-hidden="true"
  >
    <svg class="hero-meteor__orbit-sprite" viewBox="0 0 200 200" fill="none" focusable="false">
      <defs>
        <linearGradient :id="orbitId" x1="185.7" y1="48.5" x2="200" y2="100" gradientUnits="userSpaceOnUse">
          <stop stop-color="#7dd3fc" stop-opacity="0" />
          <stop offset="0.65" stop-color="#5eead4" stop-opacity="0.46" />
          <stop offset="1" stop-color="#8ef3dc" />
        </linearGradient>
      </defs>
      <path :d="orbitArc" :stroke="orbitPaint" stroke-width="5" opacity="0.2" vector-effect="non-scaling-stroke" />
      <path :d="orbitArc" :stroke="orbitPaint" stroke-width="1.5" vector-effect="non-scaling-stroke" />
      <circle cx="200" cy="100" r="2.5" fill="#8ef3dc" opacity="0.18" />
      <circle cx="200" cy="100" r="1.1" fill="#d7fff5" />
    </svg>
  </div>
  <div
    ref="trackRef"
    class="hero-meteor"
    :class="[
      `hero-meteor--${variant}`,
      { 'hero-meteor--started': hasEntered, 'hero-meteor--playing': isInView }
    ]"
    aria-hidden="true"
  >
    <div class="hero-meteor__travel">
      <svg class="hero-meteor__sprite" viewBox="0 0 200 40" width="200" height="40" fill="none" focusable="false">
        <defs>
          <linearGradient :id="trailId" x1="8" y1="20" x2="184" y2="20" gradientUnits="userSpaceOnUse">
            <stop stop-color="#7dd3fc" stop-opacity="0" />
            <stop offset="0.42" stop-color="#7dd3fc" stop-opacity="0.28" />
            <stop offset="0.8" stop-color="#5eead4" stop-opacity="0.72" />
            <stop offset="1" stop-color="#d7fff5" />
          </linearGradient>
          <filter :id="glowId" x="-150%" y="-150%" width="400%" height="400%" color-interpolation-filters="sRGB">
            <feGaussianBlur stdDeviation="3.6" />
          </filter>
        </defs>
        <path d="M8 20Q110 19 179 17L184 20L179 23Q110 21 8 20Z" :fill="trailPaint" opacity="0.72" />
        <path d="M8 20H184" :stroke="trailPaint" stroke-width="1" vector-effect="non-scaling-stroke" />
        <circle cx="184" cy="20" r="6" fill="#8ef3dc" :filter="`url(#${glowId})`" />
        <path d="M184 11L186.3 17.7L193 20L186.3 22.3L184 29L181.7 22.3L175 20L181.7 17.7Z" fill="#f8fafc" />
      </svg>
    </div>
  </div>
</template>

<script setup>
import { onMounted, onUnmounted, ref } from 'vue'

const props = defineProps({
  effectId: { type: String, required: true },
  variant: { type: String, default: 'ring' }
})

const trailId = `${props.effectId}-trail`
const glowId = `${props.effectId}-glow`
const orbitId = `${props.effectId}-orbit`
const trailPaint = `url(#${trailId})`
const orbitPaint = `url(#${orbitId})`
const orbitArc = 'M185.7 48.5A100 100 0 0 1 200 100'
const trackRef = ref(null)
const hasEntered = ref(false)
const isInView = ref(false)
let observer = null

onMounted(() => {
  const host = trackRef.value.parentElement
  if (!host || typeof IntersectionObserver === 'undefined') return

  const threshold = props.variant === 'ring' ? 0.05 : 0.3
  observer = new IntersectionObserver(([entry]) => {
    isInView.value = entry.isIntersecting && entry.intersectionRatio >= threshold
    if (isInView.value) hasEntered.value = true
  }, { threshold })
  observer.observe(host)
})

onUnmounted(() => {
  if (observer) observer.disconnect()
})
</script>

<style scoped>
.hero-meteor {
  position: absolute;
  inset-inline: 0;
  overflow: hidden;
  pointer-events: none;
  mask-image: linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent);
}

.hero-meteor--ring {
  --meteor-width: clamp(140px, 14vw, 184px);
  z-index: 1;
  top: 30%;
  height: 40px;
  transform: translateY(-50%);
}

.hero-meteor--ring::before {
  position: absolute;
  top: 50%;
  inset-inline: 0;
  height: 1px;
  background: linear-gradient(90deg, transparent, rgba(148, 163, 184, 0.18), transparent);
  content: '';
}

.hero-meteor--edge-top,
.hero-meteor--edge-bottom {
  --meteor-width: 82px;
  inset-inline: 14px;
  height: 18px;
}

.hero-meteor--edge-top {
  top: 2px;
  transform: translateY(-50%);
  opacity: 0.8;
}

.hero-meteor--edge-bottom {
  bottom: 2px;
  transform: translateY(50%);
  opacity: 0.65;
}

.hero-meteor__travel {
  position: absolute;
  inset: 0;
  visibility: hidden;
}

.hero-meteor--ring .hero-meteor__travel {
  visibility: visible;
  transform: translateX(72%);
}

.hero-meteor__sprite {
  position: absolute;
  top: 50%;
  right: 100%;
  width: var(--meteor-width);
  height: auto;
  transform: translateY(-50%);
}

.hero-meteor--started .hero-meteor__travel {
  visibility: visible;
  animation-play-state: paused;
}

.hero-meteor__orbit {
  display: none;
}

@media (prefers-reduced-motion: no-preference) {
  .hero-meteor__orbit {
    --orbit-inner-scale: calc(var(--hero-ring-inner) / var(--hero-ring-outer));
    --orbit-middle-scale: calc(var(--hero-ring-middle) / var(--hero-ring-outer));
    position: absolute;
    top: 50%;
    left: 50%;
    z-index: 1;
    display: block;
    width: calc(var(--hero-ring-outer) * 1px - 1px);
    aspect-ratio: 1;
    pointer-events: none;
    animation: meteor-orbit-expand 24s ease-in-out infinite both paused;
  }

  .hero-meteor__orbit-sprite {
    display: block;
    width: 100%;
    height: 100%;
    overflow: visible;
    transform-origin: center;
    animation: meteor-orbit-spin 8s linear infinite paused;
  }

  .hero-meteor__orbit--playing,
  .hero-meteor__orbit--playing .hero-meteor__orbit-sprite {
    animation-play-state: running;
  }

  .hero-meteor--ring.hero-meteor--started .hero-meteor__travel {
    animation: meteor-loop 16s linear infinite both paused;
  }

  .hero-meteor--edge-top.hero-meteor--started .hero-meteor__travel {
    animation: meteor-pass 3.4s linear 0.4s both paused;
  }

  .hero-meteor--edge-bottom.hero-meteor--started .hero-meteor__travel {
    animation: meteor-pass 3.8s linear 0.8s both paused;
  }

  .hero-meteor--started.hero-meteor--playing .hero-meteor__travel {
    animation-play-state: running;
  }
}

@keyframes meteor-orbit-expand {
  from {
    transform: translate(-50%, -50%) scale(var(--orbit-inner-scale));
    opacity: 0;
  }
  4%, 29% {
    transform: translate(-50%, -50%) scale(var(--orbit-inner-scale));
    opacity: 0.88;
  }
  33.333%, 62.333% {
    transform: translate(-50%, -50%) scale(var(--orbit-middle-scale));
    opacity: 0.88;
  }
  66.667%, 94% {
    transform: translate(-50%, -50%) scale(1);
    opacity: 0.88;
  }
  to {
    transform: translate(-50%, -50%) scale(1);
    opacity: 0;
  }
}

@keyframes meteor-orbit-spin {
  to {
    transform: rotate(360deg);
  }
}

@keyframes meteor-loop {
  from {
    transform: translateX(-12px);
  }
  75%,
  to {
    transform: translateX(calc(100% + var(--meteor-width) + 12px));
  }
}

@keyframes meteor-pass {
  from {
    transform: translateX(-12px);
  }
  to {
    transform: translateX(calc(100% + var(--meteor-width) + 12px));
  }
}

@media (max-width: 768px) {
  .hero-meteor--ring {
    --meteor-width: clamp(78px, 17vw, 100px);
  }

  .hero-meteor--edge-top,
  .hero-meteor--edge-bottom {
    --meteor-width: 64px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .hero-meteor--edge-top,
  .hero-meteor--edge-bottom {
    display: none;
  }
}
</style>
