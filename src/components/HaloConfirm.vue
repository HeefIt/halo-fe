<template>
  <el-dialog
      v-model="visible"
      class="halo-confirm"
      modal-class="halo-confirm-overlay"
      :title="options.title"
      :show-close="false"
      align-center
      append-to-body
      @focus.self="cancelButton?.focus()"
      @closed="finish"
  >
    <p>{{ options.message }}</p>
    <template #footer>
      <button ref="cancelButton" type="button" @click="visible = false">取消</button>
      <button type="button" class="halo-confirm__action" :class="{ 'is-danger': options.danger }" @click="accept">
        {{ options.action }}
      </button>
    </template>
  </el-dialog>
</template>

<script setup>
import {nextTick, ref, watch} from 'vue'
import {useRoute} from 'vue-router'

const route = useRoute()
const visible = ref(false)
const options = ref({})
const cancelButton = ref(null)
let resolveRequest
let opener
let accepted = false

function open(details) {
  if (resolveRequest) return Promise.resolve(false)
  options.value = details
  opener = document.activeElement
  accepted = false
  visible.value = true
  return new Promise(resolve => {
    resolveRequest = resolve
  })
}

function accept() {
  accepted = true
  visible.value = false
}

async function finish() {
  const returnTarget = opener
  const restoreFocus = !accepted
  resolveRequest?.(accepted)
  resolveRequest = null
  opener = null
  await nextTick()
  if (restoreFocus && returnTarget?.isConnected) returnTarget.focus({preventScroll: true})
}

watch(() => route.fullPath, () => {
  accepted = false
  visible.value = false
})
defineExpose({open})
</script>

<style>
.halo-confirm.el-dialog {
  width: min(380px, calc(100vw - 32px));
  padding: 24px;
  border: 1px solid var(--border-normal);
  border-radius: 14px;
  background: var(--color-bg-elevated);
  box-shadow: var(--shadow-elevated);
}

.halo-confirm .el-dialog__header {
  padding: 0 0 10px;
}

.halo-confirm .el-dialog__title {
  color: var(--color-text);
  font-size: 19px;
  font-weight: 650;
}

.halo-confirm .el-dialog__body {
  padding: 0;
  color: var(--color-text-secondary);
  line-height: 1.65;
}

.halo-confirm .el-dialog__footer {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  padding: 24px 0 0;
}

.halo-confirm button {
  min-height: 40px;
  padding: 0 15px;
  border: 1px solid var(--border-normal);
  border-radius: 8px;
  background: var(--color-bg-elevated);
  color: var(--color-text);
  font: inherit;
  cursor: pointer;
}

.halo-confirm button:hover {
  background: var(--internal-panel-bg-hover);
}

.halo-confirm button:focus-visible {
  outline: 2px solid var(--color-accent);
  outline-offset: 2px;
}

.halo-confirm .halo-confirm__action {
  --action-bg: var(--color-accent);
  border-color: transparent;
  background: var(--action-bg);
  color: white;
  font-weight: 600;
}

.halo-confirm .halo-confirm__action.is-danger {
  --action-bg: var(--color-error);
}

.halo-confirm .halo-confirm__action:hover {
  background: color-mix(in srgb, var(--action-bg) 90%, black);
}

:root[data-theme='dark'] .halo-confirm__action {
  color: var(--color-bg);
}

@media (pointer: coarse) {
  .halo-confirm button {
    min-height: 44px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .halo-confirm-overlay, .halo-confirm-overlay .halo-confirm {
    animation-duration: 1ms;
    transition-duration: 1ms;
  }
}
</style>
