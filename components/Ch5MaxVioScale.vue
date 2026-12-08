<script setup lang="ts">
/**
 * MaxVio on one line: 0 (uniform) to 7.0 (4 of 32 experts take every token),
 * with the 2.3–4.3 band R2 aux 1e-2 reached at L0 mid-training (10B).
 * Only plan numbers; no schematic data.
 */
import { computed } from 'vue'

const props = withDefaults(defineProps<{
  width?: number
  /** 0: axis + ends, 1: + the band */
  at?: number
}>(), { width: 460, at: 99 })

const X0 = 14
const X1 = computed(() => props.width - 14)
const AXIS_Y = 96
function x(v: number) {
  return X0 + (v / 7) * (X1.value - X0)
}
</script>

<template>
  <svg :viewBox="`0 0 ${width} 170`" :width="width" class="mvs" role="img">
    <g class="mvs-fade" :style="{ opacity: at >= 1 ? 1 : 0 }">
      <rect :x="x(2.3)" :y="AXIS_Y - 34" :width="x(4.3) - x(2.3)" height="34" rx="3" fill="var(--viz-orange)" opacity="0.85" />
      <text :x="(x(2.3) + x(4.3)) / 2" :y="AXIS_Y - 44" text-anchor="middle" class="mvs-band">2.3–4.3</text>
    </g>
    <text :x="X0" :y="AXIS_Y - 76" class="mvs-end">MaxVio</text>
    <line :x1="X0" :x2="X1" :y1="AXIS_Y" :y2="AXIS_Y" stroke="var(--viz-ink)" stroke-width="1.5" />
    <g v-for="t in [0, 1, 2, 3, 4, 5, 6, 7]" :key="t">
      <line :x1="x(t)" :x2="x(t)" :y1="AXIS_Y" :y2="AXIS_Y + 6" stroke="var(--viz-ink)" stroke-width="1" />
      <text :x="x(t)" :y="AXIS_Y + 24" text-anchor="middle" class="mvs-tick">{{ t === 7 ? '7.0' : t }}</text>
    </g>
    <text :x="x(0)" :y="AXIS_Y + 52" text-anchor="start" class="mvs-end">完全均勻</text>
    <text :x="x(7)" :y="AXIS_Y + 52" text-anchor="end" class="mvs-end">4 位專家包辦全部 token</text>
  </svg>
</template>

<style scoped>
.mvs {
  display: block;
  max-width: 100%;
  height: auto;
  overflow: visible;
  font-family: var(--deck-font-sans);
}
.mvs-fade {
  transition: opacity var(--dur-step) var(--ease-standard);
}
.mvs-tick {
  font-size: 14px;
  fill: var(--viz-text-muted);
  font-variant-numeric: tabular-nums;
}
.mvs-band {
  font-size: 18px;
  font-weight: 600;
  fill: var(--viz-text);
  font-variant-numeric: tabular-nums;
}
.mvs-end {
  font-size: 15px;
  fill: var(--viz-text-muted);
}
</style>
