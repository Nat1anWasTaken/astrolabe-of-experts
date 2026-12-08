<script setup lang="ts">
/**
 * One row per pretrained model on a 0–1 axis (R2-E):
 *   gray dot      what an even split would give
 *   orange range  what norm routing gives, over the 5 pause nodes
 * Used for the top-1 combine weight (even = 1/k) and for the share of tokens
 * that pick the busiest expert (even = k/E; norm = load max/mean × k/E).
 */
withDefaults(defineProps<{
  rows: { label: string, even: number, lo: number, hi: number, text?: string, evenText?: string }[]
  ticks?: { v: number, text: string }[]
  width?: number
}>(), {
  ticks: () => [{ v: 0, text: '0' }, { v: 0.5, text: '0.5' }, { v: 1, text: '1' }],
  width: 420,
})

const X0 = 96
const X1 = 400
const RH = 58
const TOP = 20

function x(v: number) {
  return X0 + v * (X1 - X0)
}
</script>

<template>
  <svg class="tw" :viewBox="`0 0 420 ${TOP + RH * rows.length + 30}`" :width="width" role="img">
    <g v-for="t in ticks" :key="t.v">
      <line :x1="x(t.v)" :x2="x(t.v)" :y1="TOP - 6" :y2="TOP + RH * rows.length - 10" stroke="var(--viz-grid)" />
      <text :x="x(t.v)" :y="TOP + RH * rows.length + 10" text-anchor="middle" class="tw-tick">{{ t.text }}</text>
    </g>
    <g v-for="(r, i) in rows" :key="r.label" :transform="`translate(0, ${TOP + RH * i + 16})`">
      <text :x="X0 - 14" y="0" text-anchor="end" dominant-baseline="central" class="tw-label">{{ r.label }}</text>
      <line :x1="x(r.lo)" :x2="x(r.hi)" y1="0" y2="0" stroke="var(--viz-orange)" stroke-width="12" stroke-linecap="round" />
      <circle :cx="x(r.even)" cy="0" r="7" fill="var(--viz-gray)" stroke="white" stroke-width="2" />
      <text v-if="r.text" :x="x((r.lo + r.hi) / 2)" y="-14" text-anchor="middle" class="tw-val">{{ r.text }}</text>
      <text v-if="r.evenText" :x="x(r.even)" y="-14" text-anchor="middle" class="tw-val tw-even">{{ r.evenText }}</text>
    </g>
  </svg>
</template>

<style scoped>
.tw {
  display: block;
  max-width: 100%;
  height: auto;
  overflow: visible;
  font-family: var(--deck-font-sans);
}
.tw-label { font-size: 17px; font-weight: 600; fill: var(--viz-text); }
.tw-val { font-size: 14px; font-weight: 600; fill: var(--viz-text); font-variant-numeric: tabular-nums; }
.tw-even { font-weight: 400; fill: var(--viz-text-muted); }
.tw-tick { font-size: 13px; fill: var(--viz-text-muted); font-variant-numeric: tabular-nums; }
</style>
