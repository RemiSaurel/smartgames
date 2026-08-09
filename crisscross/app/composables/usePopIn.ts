import type { MaybeRefOrGetter } from 'vue'
import { usePreferredReducedMotion } from '@vueuse/core'
import { ref, toValue, watch } from 'vue'

const EASE_OUT_CUBIC = (t: number) => 1 - (1 - t) ** 3

/**
 * A reactive scale value that pops from `from` to 1 every time `trigger`
 * changes (immediately on setup too). Used to give freshly-placed or
 * freshly-revealed 3D pieces a small "arriving" feel, since three.js meshes
 * have no CSS transitions to fall back on.
 */
export function usePopIn(trigger: MaybeRefOrGetter<unknown>, options: { duration?: number, from?: number } = {}) {
  const { duration = 180, from = 0.6 } = options
  const prefersReducedMotion = usePreferredReducedMotion()
  const scale = ref(1)
  let raf = 0

  function pop() {
    if (prefersReducedMotion.value === 'reduce') {
      scale.value = 1
      return
    }
    if (raf) cancelAnimationFrame(raf)
    const start = performance.now()
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration)
      scale.value = from + (1 - from) * EASE_OUT_CUBIC(t)
      if (t < 1) raf = requestAnimationFrame(tick)
    }
    scale.value = from
    raf = requestAnimationFrame(tick)
  }

  watch(() => toValue(trigger), pop, { immediate: true })

  return scale
}
