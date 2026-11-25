<template>
  <el-select
    :model-value="modelValue"
    :empty-values="[null, undefined]"
    class="admin-select"
    popper-class="admin-select-popup"
    fit-input-width
    @update:model-value="$emit('update:modelValue', $event)"
  >
    <slot />
  </el-select>
</template>

<script setup>
defineProps({ modelValue: { type: [String, Number, Array], default: '' } })
defineEmits(['update:modelValue'])
</script>
