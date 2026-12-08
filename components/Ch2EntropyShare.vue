<script setup lang="ts">
/**
 * X4: share of compute that the top-10% highest-entropy positions receive,
 * across the dynamic-k methods (9.7–10.9%), against the uniform 10%.
 */
withDefaults(defineProps<{ width?: number }>(), { width: 380 })

const D0 = 0
const D1 = 20
const L = 12
const R = 16
const Y = 34
</script>

<template>
  <svg class="ch2-ent" :viewBox="`0 0 ${width} 78`" :width="width" role="img">
    <g v-for="t in [0, 5, 10, 15, 20]" :key="t">
      <line :x1="L + (t - D0) / (D1 - D0) * (width - L - R)" :x2="L + (t - D0) / (D1 - D0) * (width - L - R)" :y1="Y - 18" :y2="Y + 18" stroke="var(--viz-grid)" />
      <text :x="L + (t - D0) / (D1 - D0) * (width - L - R)" :y="Y + 36" text-anchor="middle" class="en-tick">{{ t }}%</text>
    </g>
    <rect
      :x="L + (9.7 - D0) / (D1 - D0) * (width - L - R)"
      :y="Y - 9"
      :width="(10.9 - 9.7) / (D1 - D0) * (width - L - R)"
      height="18" rx="3" fill="var(--viz-blue)"
    />
    <line
      :x1="L + (10 - D0) / (D1 - D0) * (width - L - R)" :x2="L + (10 - D0) / (D1 - D0) * (width - L - R)"
      :y1="Y - 18" :y2="Y + 18" stroke="var(--viz-ink)" stroke-width="1.5"
    />
    <text :x="L + (10 - D0) / (D1 - D0) * (width - L - R)" :y="Y - 24" text-anchor="middle" class="en-lab">平均分配 10%</text>
    <text :x="L + (10.9 - D0) / (D1 - D0) * (width - L - R) + 8" :y="Y" dominant-baseline="central" class="en-val">9.7–10.9%</text>
  </svg>
</template>

<style scoped>
.ch2-ent { display: block; max-width: 100%; height: auto; overflow: visible; font-family: var(--deck-font-sans); }
.en-tick { font-size: 13px; fill: var(--viz-text-muted); font-variant-numeric: tabular-nums; }
.en-lab { font-size: 13px; fill: var(--viz-text-muted); }
.en-val { font-size: 15px; fill: var(--viz-text); font-variant-numeric: tabular-nums; }
</style>
