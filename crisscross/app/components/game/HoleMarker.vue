<script setup lang="ts">
import type { Hole } from '~/utils/types'
import { computed } from 'vue'
import { usePopIn } from '~/composables/usePopIn'
import { holeBorderPosition, holeBorderRotation, holeNormal, holeRotation, holeSurfacePosition } from '~/utils/cubeRender'

const props = withDefaults(defineProps<{
  hole: Hole
  /** `empty`: open and available. `forbidden`: must stay empty (white ring on
   * the challenge card). `hint`: gently glowing, suggested by the hint system. */
  variant?: 'empty' | 'forbidden' | 'hint'
}>(), {
  variant: 'empty',
})

const emit = defineEmits<{ click: [] }>()

const MARKER_HEIGHT = 0.06

const position = computed(() => {
  const surface = holeSurfacePosition(props.hole)
  const normal = holeNormal(props.hole)
  const half = MARKER_HEIGHT / 2
  return [
    surface[0] + normal[0] * half,
    surface[1] + normal[1] * half,
    surface[2] + normal[2] * half,
  ] as [number, number, number]
})
const rotation = computed(() => holeRotation(props.hole))
const borderPosition = computed(() => holeBorderPosition(props.hole))
const borderRotation = computed(() => holeBorderRotation(props.hole))

const style = computed(() => {
  switch (props.variant) {
    case 'forbidden': return { color: 0xFFFFFF, opacity: 0.95, emissive: 0x000000 }
    case 'hint': return { color: 0xFFE066, opacity: 1, emissive: 0xFFD23F }
    default: return { color: 0x9DB4DB, opacity: 0.85, emissive: 0x000000 }
  }
})

// Re-pops whenever the variant changes (e.g. a hint reveals this hole must
// stay empty) — unlike Bolt3D this component doesn't remount on state
// change, so the trigger is the variant itself rather than the mount alone.
const popScale = usePopIn(() => props.variant)
</script>

<template>
  <TresMesh :position="borderPosition" :rotation="borderRotation">
    <TresRingGeometry :args="[0.27, 0.32, 32]" />
    <TresMeshBasicMaterial color="#1a1a1a" />
  </TresMesh>
  <TresMesh :position="position" :rotation="rotation" :scale="popScale" @click="emit('click')">
    <TresCylinderGeometry :args="[0.26, 0.26, MARKER_HEIGHT, 16]" />
    <TresMeshStandardMaterial
      :color="style.color"
      :emissive="style.emissive"
      :emissive-intensity="variant === 'hint' ? 0.6 : 0"
      :transparent="true"
      :opacity="style.opacity"
      :roughness="0.6"
    />
  </TresMesh>
</template>
