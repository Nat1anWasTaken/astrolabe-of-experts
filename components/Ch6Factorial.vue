<script setup lang="ts">
/**
 * R2-B5 2×2 design: L0 balance {Aux, Soft-load} × L1–11 balance {Aux, Soft-load}.
 * `mode` tints the cells being compared:
 *   none · diag (SS vs AA) · l0 (L0 main effect, rows) · l1 (L1–11 main effect, columns)
 */
import { computed } from 'vue'

const props = withDefaults(defineProps<{
  mode?: 'none' | 'diag' | 'l0' | 'l1'
  width?: number
  vt?: string
}>(), { mode: 'none', width: 250, vt: undefined })

const arms = ['Aux', 'Soft'] as const
const C = 78
const X0 = 92
const Y0 = 46

function tint(r: number, c: number) {
  const isSoft = (a: number) => a === 1
  switch (props.mode) {
    case 'diag':
      if (r === c)
        return isSoft(r) ? 'var(--viz-red-soft)' : 'var(--viz-grid)'
      return 'white'
    case 'l0':
      return isSoft(r) ? 'var(--viz-red-soft)' : 'var(--viz-grid)'
    case 'l1':
      return isSoft(c) ? 'var(--viz-red-soft)' : 'var(--viz-grid)'
    default:
      return 'white'
  }
}
const rowStrong = computed(() => props.mode === 'l0')
const colStrong = computed(() => props.mode === 'l1')
</script>

<template>
  <svg :viewBox="`0 0 ${X0 + 2 * C + 4} ${Y0 + 2 * C + 4}`" :width="props.width" class="fx" role="img" :style="vt ? { viewTransitionName: vt } : undefined">
    <text :x="X0 + C" y="14" text-anchor="middle" class="fx-axis" :class="{ strong: colStrong }">第 1–11 層</text>
    <text v-for="(a, c) in arms" :key="`c${a}`" :x="X0 + c * C + C / 2" y="38" text-anchor="middle" class="fx-arm">{{ a }}</text>
    <text :x="14" :y="Y0 + C" text-anchor="middle" class="fx-axis" :class="{ strong: rowStrong }" :transform="`rotate(-90 14 ${Y0 + C})`">第 0 層</text>
    <text v-for="(a, r) in arms" :key="`r${a}`" :x="X0 - 10" :y="Y0 + r * C + C / 2" text-anchor="end" dominant-baseline="central" class="fx-arm">{{ a }}</text>
    <g v-for="r in [0, 1]" :key="`row${r}`">
      <g v-for="c in [0, 1]" :key="`cell${r}${c}`">
        <rect
          class="fx-cell"
          :x="X0 + c * C + 2"
          :y="Y0 + r * C + 2"
          :width="C - 4"
          :height="C - 4"
          rx="6"
          :style="{ fill: tint(r, c) }"
          stroke="var(--google-border)"
        />
        <text :x="X0 + c * C + C / 2" :y="Y0 + r * C + C / 2" text-anchor="middle" dominant-baseline="central" class="fx-code">
          {{ (r ? 'S' : 'A') + (c ? 'S' : 'A') }}
        </text>
      </g>
    </g>
  </svg>
</template>

<style scoped>
.fx {
  display: block;
  max-width: 100%;
  height: auto;
  overflow: visible;
  font-family: var(--deck-font-sans);
}
.fx-cell {
  transition: fill var(--dur-step) var(--ease-standard);
}
.fx-axis {
  font-size: 15px;
  fill: var(--viz-text-muted);
  font-weight: 500;
  transition: fill var(--dur-step);
}
.fx-axis.strong {
  fill: var(--viz-text);
  font-weight: 700;
}
.fx-arm {
  font-size: 14px;
  fill: var(--viz-text-muted);
}
.fx-code {
  font-size: 18px;
  font-weight: 600;
  fill: var(--viz-text);
  font-family: var(--slidev-code-font-family);
}
</style>
