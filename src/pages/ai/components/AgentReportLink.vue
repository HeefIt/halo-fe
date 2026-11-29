<template>
  <RouterLink v-if="path" v-bind="$attrs" :to="path">
    <slot></slot>
  </RouterLink>
  <slot v-else name="fallback"></slot>
</template>

<script setup>
import {RouterLink} from 'vue-router'

// Only pass paths constructed by the structured study report parser.
defineOptions({inheritAttrs: false})
defineProps({path: {type: String, default: ''}})
</script>
