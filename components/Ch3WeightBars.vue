<script setup lang="ts">
/**
 * R2-E weighting confound, schematic: the random arm mixes its k = 8 experts
 * with flat 1/k weights, the norm arm with softmax(norms) whose top-1 weight
 * reaches 0.7–0.8. Only the 1/k and the 0.7–0.8 are data; the tail of the
 * softmax row is illustrative (示意).
 */
withDefaults(defineProps<{ width?: number }>(), { width: 400 })

const ROWS = [
  { label: '隨機', w: [0.125, 0.125, 0.125, 0.125, 0.125, 0.125, 0.125, 0.125], tone: 'var(--viz-gray)', note: '每位 1/k' },
  { label: 'norm', w: [0.75, 0.08, 0.05, 0.04, 0.03, 0.02, 0.02, 0.01], tone: 'var(--viz-orange)', note: 'top-1 0.7–0.8' },
]

const BW = 24
const BG = 8
const X0 = 70
const MAXH = 90
</script>

<template>
  <svg class="wb" :viewBox="`0 70 ${width} 200`" :width="width" role="img">
    <g v-for="(r, ri) in ROWS" :key="r.label" :transform="`translate(0, ${ri * 140})`">
      <text :x="X0 - 14" y="96" text-anchor="end" class="wb-label">{{ r.label }}</text>
      <line :x1="X0 - 4" :x2="X0 + 8 * (BW + BG)" y1="100" y2="100" stroke="var(--viz-faint)" />
      <rect
        v-for="(w, i) in r.w" :key="i"
        :x="X0 + i * (BW + BG)" :y="100 - w * MAXH / 0.8" :width="BW" :height="w * MAXH / 0.8"
        rx="2" :fill="r.tone"
      />
      <text :x="X0 + 8 * (BW + BG) + 10" y="96" class="wb-note">{{ r.note }}</text>
    </g>
  </svg>
</template>

<style scoped>
.wb {
  display: block;
  max-width: 100%;
  height: auto;
  overflow: visible;
  font-family: var(--deck-font-sans);
}

.wb-label {
  font-size: 16px;
  font-weight: 600;
  fill: var(--viz-text);
}

.wb-note {
  font-size: 14px;
  fill: var(--viz-text-muted);
}
</style>
