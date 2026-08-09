<script setup lang="ts">
import type { BoltColor, Hole } from '~/utils/types'
import { computed } from 'vue'
import { usePopIn } from '~/composables/usePopIn'
import { BOLT_COLOR_DARK_HEX, BOLT_COLOR_HEX } from '~/utils/boltColors'
import { boltCenterPosition, boltLength, holeBorderPosition, holeBorderRotation, holeRotation } from '~/utils/cubeRender'

const props = withDefaults(defineProps<{
  hole: Hole
  color: BoltColor
  /** Given/pre-screwed bolt: locked in place, can't be removed by the player. */
  locked?: boolean
  /** Faded preview (used by the editor and by in-game hints), not a real placement. */
  ghost?: boolean
}>(), {
  locked: false,
  ghost: false,
})

const emit = defineEmits<{ click: [] }>()

const position = computed(() => boltCenterPosition(props.hole, props.color))
const rotation = computed(() => holeRotation(props.hole))
const length = computed(() => boltLength(props.color))
const radius = 0.3

const colorHex = computed(() => props.locked ? BOLT_COLOR_DARK_HEX[props.color] : BOLT_COLOR_HEX[props.color])

const borderPosition = computed(() => holeBorderPosition(props.hole))
const borderRotation = computed(() => holeBorderRotation(props.hole))

// A fresh bolt (placed by the player, a hint, or a given) pops into its
// channel rather than snapping in — the mesh mounts anew each time a hole
// gains a bolt, so a mount-triggered pop is enough, no prop watcher needed.
const popScale = props.ghost ? computed(() => 1) : usePopIn(true)
</script>

<template>
  <TresMesh :position="borderPosition" :rotation="borderRotation">
    <TresRingGeometry :args="[0.3, 0.35, 32]" />
    <TresMeshBasicMaterial color="#1a1a1a" :transparent="ghost" :opacity="ghost ? 0.35 : 1" />
  </TresMesh>
  <TresMesh
    :position="position"
    :rotation="rotation"
    :scale="popScale"
    :cast-shadow="!ghost"
    :receive-shadow="!ghost"
    @click="!ghost && emit('click')"
  >
    <TresCylinderGeometry :args="[radius, radius, length, 6]" />
    <TresMeshStandardMaterial
      :color="colorHex"
      :roughness="0.35"
      :metalness="0.1"
      :transparent="ghost"
      :opacity="ghost ? 0.35 : 1"
    />
  </TresMesh>
</template>
