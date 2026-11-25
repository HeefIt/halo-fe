<template>
  <div class="admin-navigation">
    <div class="admin-brand">
      <Collection aria-hidden="true" />
      <span>管理后台</span>
    </div>
    <nav aria-label="后台导航" class="admin-nav">
      <div v-for="group in groups" :key="group.title" class="admin-nav-group">
        <p>{{ group.title }}</p>
        <button
          v-for="item in group.items"
          :key="item.id"
          type="button"
          :aria-current="activeTab === item.id ? 'page' : undefined"
          @click="$emit('select', item.id)"
        >
          <component :is="item.icon" aria-hidden="true" />
          {{ item.label }}
        </button>
      </div>
    </nav>
    <RouterLink class="admin-back" to="/home">
      <House aria-hidden="true" />
      返回首页
    </RouterLink>
  </div>
</template>

<script setup>
import { Collection, House } from '@element-plus/icons-vue'

defineProps({
  groups: { type: Array, required: true },
  activeTab: { type: String, required: true }
})

defineEmits(['select'])
</script>
