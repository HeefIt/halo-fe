<template>
  <g class="meteor-impacts">
    <circle
      v-for="point in points"
      :key="point.kind"
      :cx="point.x"
      :cy="point.y"
      :data-impact-point="point.kind"
      :class="{ 'is-cooling': cooling.has(point.kind) }"
      class="impact-point"
      r="2"
    />

    <g
      v-for="burst in bursts"
      :key="burst.kind"
      :transform="`translate(${burst.x} ${burst.y})`"
      :style="{ color: burst.accent }"
      :data-impact-effect="burst.kind"
    >
      <circle class="impact-ring" :class="{ 'impact-ring--static': reducedMotion }" r="10" />
      <template v-if="!reducedMotion">
        <g
          v-for="(particle, index) in burst.particles"
          :key="index"
          class="impact-particle"
          :class="`impact-particle--${burst.kind}`"
          :style="{
            color: particle.color,
            '--particle-x': `${particle.x}px`,
            '--particle-y': `${particle.y}px`,
            '--particle-lift': `${particle.lift}px`,
            '--particle-turn': `${particle.turn}deg`,
            '--particle-duration': `${particle.duration}s`,
            '--particle-delay': `${particle.delay}s`
          }"
        >
          <g :transform="`scale(${particle.size})`">
            <rect v-if="burst.kind === 'confetti'" x="-3.5" y="-1.8" width="7" height="3.6" rx="0.6" fill="currentColor" />
            <path
              v-else-if="burst.kind === 'hearts'"
              d="M0 5C-1 4-6.5.1-6.5-2.4A3.4 3.4 0 0 1 0-3.8a3.4 3.4 0 0 1 6.5 1.4C6.5.1 1 4 0 5Z"
              fill="currentColor"
            />
            <template v-else-if="burst.kind === 'candy'">
              <template v-if="index % 2">
                <path d="M0 1v6" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" />
                <circle cy="-2.5" r="4.3" fill="currentColor" />
                <path d="M-1.9-2.5a1.9 1.9 0 1 1 1.9 1.9" fill="none" stroke="white" stroke-opacity=".8" stroke-width="1" />
              </template>
              <template v-else>
                <path d="M-3-1.5-7-3v6l4-1.5m6-3L7-3v6L3 1.5" fill="currentColor" opacity=".72" />
                <rect x="-4" y="-2.8" width="8" height="5.6" rx="2" fill="currentColor" />
                <path d="M-1.7-.9h3.4" stroke="white" stroke-opacity=".75" stroke-linecap="round" />
              </template>
            </template>
            <path
              v-else-if="burst.kind === 'stars'"
              d="M0-6 1.4-1.4 6 0 1.4 1.4 0 6-1.4 1.4-6 0-1.4-1.4Z"
              fill="currentColor"
            />
            <template v-else>
              <circle r="6.2" fill="currentColor" fill-opacity=".12" stroke="currentColor" stroke-width="1.05" />
              <path d="M-3.6-.6a3.7 3.7 0 0 1 3.2-3" fill="none" stroke="currentColor" stroke-linecap="round" />
            </template>
          </g>
        </g>
      </template>
    </g>
  </g>
</template>

<script setup>
defineProps({
  points: { type: Array, required: true },
  bursts: { type: Array, required: true },
  cooling: { type: Map, required: true },
  reducedMotion: Boolean
})
</script>

<style scoped>
.impact-point {
  fill: var(--poem-credit-ink);
  opacity: 0.35;
}

.impact-point.is-cooling {
  opacity: 0;
}

.impact-ring {
  fill: none;
  stroke: currentColor;
  stroke-width: 1.45;
  animation: impact-ring 520ms ease-out both;
}

.impact-ring--static {
  opacity: 0.75;
  animation: none;
}

.impact-particle {
  opacity: 0;
  animation: impact-fall var(--particle-duration) var(--particle-delay) ease-out both;
}

.impact-particle--stars {
  animation-name: impact-spark;
}

.impact-particle--bubbles {
  animation-name: impact-bubble;
  animation-timing-function: linear;
}

@keyframes impact-ring {
  from { opacity: 0.86; transform: scale(0.38); }
  to { opacity: 0; transform: scale(1.85); }
}

@keyframes impact-fall {
  0% { opacity: 0; transform: translate(0, 0) scale(0.65); }
  20% { opacity: 1; }
  42% { transform: translate(calc(var(--particle-x) * 0.56), var(--particle-lift)) rotate(calc(var(--particle-turn) * 0.45)); }
  72% { opacity: 0.86; }
  100% { opacity: 0; transform: translate(var(--particle-x), var(--particle-y)) rotate(var(--particle-turn)) scale(0.64); }
}

@keyframes impact-spark {
  0% { opacity: 0; transform: translate(0, 0) scale(0.62); }
  19% { opacity: 1; }
  100% { opacity: 0; transform: translate(var(--particle-x), var(--particle-y)) rotate(var(--particle-turn)) scale(0.16); }
}

@keyframes impact-bubble {
  0% { opacity: 0; transform: translate(0, 0) scale(0.4); }
  22% { opacity: 0.92; }
  40% { transform: translate(calc(var(--particle-x) * 0.63), var(--particle-lift)); }
  88% { opacity: 0.76; }
  100% { opacity: 0; transform: translate(var(--particle-x), var(--particle-y)) scale(1.44); }
}
</style>
