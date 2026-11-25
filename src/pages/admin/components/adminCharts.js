import { onMounted, onUnmounted } from 'vue'

export function readAdminChartColors(container) {
  const styles = getComputedStyle(container)
  return {
    text: styles.getPropertyValue('--admin-text').trim(),
    muted: styles.getPropertyValue('--admin-muted').trim(),
    line: styles.getPropertyValue('--admin-line').trim(),
    surface: styles.getPropertyValue('--admin-raised').trim()
  }
}

export function useAdminChartResize(containers, resize) {
  let observer

  onMounted(() => {
    observer = new ResizeObserver(resize)
    for (const container of containers) {
      if (container.value) observer.observe(container.value)
    }
  })

  onUnmounted(() => observer?.disconnect())
}
