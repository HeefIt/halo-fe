<template>
  <el-select
      ref="select"
      v-model="value"
      class="halo-select"
      popper-class="halo-select-popup"
      placement="bottom-start"
      :fallback-placements="['top-start', 'bottom-start']"
      :offset="4"
      :show-arrow="false"
      :empty-values="[null, undefined]"
      fit-input-width
  >
    <slot/>
  </el-select>
</template>

<script setup>
import {ref} from 'vue'

const props = defineProps({nullable: Boolean})
// Element Plus 的选项使用字符串或数字，业务表单仍以 null 表示“未设置”。
const value = defineModel({
  get: value => value ?? '',
  set: value => props.nullable && value === '' ? null : value
})
const select = ref(null)
defineExpose({focus: () => select.value?.focus()})
</script>

<style>
.halo-select.el-select {
  min-width: 0;
  max-width: 100%;
  --el-select-input-focus-border-color: var(--color-accent);
  --el-select-border-color-hover: var(--color-border-strong);
}

.halo-select .el-select__wrapper {
  min-height: var(--halo-select-height, 40px);
  padding-inline: 12px;
  border-radius: 8px;
  background: var(--color-bg-elevated);
  box-shadow: inset 0 0 0 1px var(--border-normal);
  font-family: inherit;
}

.halo-select .el-select__placeholder {
  color: var(--color-text);
}

.halo-select .el-select__caret {
  color: var(--color-text-secondary);
}

.halo-select .el-select__wrapper.is-focused {
  box-shadow: inset 0 0 0 1px var(--color-accent), 0 0 0 2px var(--color-accent-light);
}

.halo-select .el-select__wrapper.is-disabled {
  background: var(--color-bg-subtle);
}

.halo-select .is-disabled .el-select__placeholder {
  color: var(--color-text-muted);
}

.halo-select-popup.el-select__popper.el-popper {
  max-width: calc(100vw - 16px);
  padding: 0;
  border: 1px solid var(--border-normal);
  border-radius: 9px;
  background: var(--color-bg-elevated);
  box-shadow: var(--shadow-elevated);
  overflow: hidden;
}

.halo-select-popup .el-select-dropdown__list {
  padding: 4px;
}

.halo-select-popup .el-select-dropdown__item {
  position: relative;
  height: auto;
  min-height: 34px;
  padding: 7px 28px 7px 9px;
  border-radius: 5px;
  line-height: 20px;
  white-space: normal;
  overflow-wrap: anywhere;
  color: var(--color-text);
}

.halo-select-popup .el-select-dropdown__item.is-selected {
  color: var(--color-accent);
  background: var(--color-accent-light);
  font-weight: 600;
}

.halo-select-popup .el-select-dropdown__item.is-selected::after {
  content: '';
  position: absolute;
  right: 12px;
  top: 50%;
  width: 5px;
  height: 9px;
  border: solid currentColor;
  border-width: 0 1.5px 1.5px 0;
  transform: translateY(-65%) rotate(45deg);
}

.halo-select-popup .el-select-dropdown__item.is-hovering {
  background: var(--internal-panel-bg-hover);
}

.halo-select-popup .el-select-dropdown__item.is-disabled {
  color: var(--color-text-muted);
}

@media (pointer: coarse) {
  .halo-select-popup .el-select-dropdown__item {
    min-height: 44px;
    padding-block: 12px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .halo-select .el-select__caret, .el-popper.halo-select-popup {
    transition-duration: 0s;
  }
}
</style>
