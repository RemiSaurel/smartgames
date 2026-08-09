<script setup lang="ts">
import type { BoltColor } from '~/utils/types'
import { OrbitControls } from '@tresjs/cientos'
import { computed, shallowRef } from 'vue'
import { BoxGeometry, EdgesGeometry } from 'three'
import { RoundedBoxGeometry } from 'three-stdlib'
import { HOLES } from '~/utils/geometry'
import { CUBE_HALF } from '~/utils/cubeRender'
import Bolt3D from './Bolt3D.vue'
import HoleMarker from './HoleMarker.vue'

const props = withDefaults(defineProps<{
  /** holeId -> colour of every bolt currently screwed in. */
  placements: Record<string, BoltColor>
  /** Given bolts: locked, rendered distinctly, not removable by clicking. */
  lockedHoleIds?: string[]
  /** Holes that must stay empty for this challenge (white circles on the card). */
  forbiddenHoleIds?: string[]
  /** Holes gently highlighted by the hint system. */
  hintHoleIds?: string[]
  /** Increases cube transparency so the internal layout is easier to read. */
  xray?: boolean
  interactive?: boolean
}>(), {
  lockedHoleIds: () => [],
  forbiddenHoleIds: () => [],
  hintHoleIds: () => [],
  xray: false,
  interactive: true,
})

const emit = defineEmits<{ holeClick: [holeId: string] }>()

const cubeSize = CUBE_HALF * 2
const bodyGeometry = shallowRef(new RoundedBoxGeometry(cubeSize, cubeSize, cubeSize, 4, 0.18))
// EdgesGeometry on the rounded body itself finds nothing (the fillet blends
// too smoothly into the flat faces for any angle threshold to catch), so we
// outline a plain sharp box of the same overall size instead — visually
// coincides with the rounded body's virtual corners closely enough.
const edgesGeometry = shallowRef(new EdgesGeometry(new BoxGeometry(cubeSize, cubeSize, cubeSize)))

const lockedSet = computed(() => new Set(props.lockedHoleIds))
const forbiddenSet = computed(() => new Set(props.forbiddenHoleIds))
const hintSet = computed(() => new Set(props.hintHoleIds))

const holeViews = computed(() => HOLES.map((hole) => {
  const color = props.placements[hole.id]
  if (color) {
    return { hole, kind: 'bolt' as const, color, locked: lockedSet.value.has(hole.id) }
  }
  const variant = forbiddenSet.value.has(hole.id) ? 'forbidden' as const : hintSet.value.has(hole.id) ? 'hint' as const : 'empty' as const
  return { hole, kind: 'marker' as const, variant }
}))

function onHoleClick(holeId: string) {
  if (!props.interactive) return
  emit('holeClick', holeId)
}
</script>

<template>
  <TresCanvas clear-color="#eef3fb">
    <TresPerspectiveCamera :position="[4.2, 3.4, 4.8]" :fov="42" />
    <OrbitControls
      :enable-damping="true"
      :damping-factor="0.12"
      :min-distance="4"
      :max-distance="11"
      :enable-pan="false"
    />

    <TresAmbientLight :intensity="0.9" />
    <TresDirectionalLight :position="[5, 8, 4]" :intensity="1.4" />
    <TresDirectionalLight :position="[-6, -3, -4]" :intensity="0.5" />

    <TresMesh :cast-shadow="false" :receive-shadow="false">
      <primitive :object="bodyGeometry" attach="geometry" />
      <TresMeshPhysicalMaterial
        color="#f8fafe"
        :transparent="true"
        :opacity="xray ? 0.1 : 0.28"
        :roughness="0.22"
        :metalness="0"
        :transmission="xray ? 0.92 : 0.85"
        :thickness="1.2"
        :ior="1.45"
        :clearcoat="0.5"
        :clearcoat-roughness="0.25"
      />
    </TresMesh>

    <TresLineSegments>
      <primitive :object="edgesGeometry" attach="geometry" />
      <TresLineBasicMaterial color="#5b6b8c" :transparent="true" :opacity="0.55" />
    </TresLineSegments>

    <template v-for="view in holeViews" :key="view.hole.id">
      <Bolt3D
        v-if="view.kind === 'bolt'"
        :hole="view.hole"
        :color="view.color"
        :locked="view.locked"
        @click="onHoleClick(view.hole.id)"
      />
      <HoleMarker
        v-else
        :hole="view.hole"
        :variant="view.variant"
        @click="onHoleClick(view.hole.id)"
      />
    </template>
  </TresCanvas>
</template>
