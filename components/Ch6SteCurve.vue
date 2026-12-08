<script setup lang="ts">
/**
 * Schematic for hard-STE: the value used in the forward pass is the hard
 * Top-4 count h (a step at τ); the gradient in the backward pass follows the
 * slope of the midpoint sigmoid q. z = h + q − sg(q). No axis values.
 */
const props = withDefaults(defineProps<{ width?: number }>(), { width: 380 })

const W = 380
const H = 190
const L = 20
const R = 20
const T = 18
const B = 40
const PW = W - L - R
const PH = H - T - B
const cx = L + PW / 2
function px(u: number) {
  return cx + u * (PW / 2)
}
function py(v: number) {
  return T + (1 - v) * PH
}
const sig = Array.from({ length: 81 }, (_, i) => {
  const u = -1 + i / 40
  return `${px(u)},${py(1 / (1 + Math.exp(-u * 9)))}`
}).join(' ')
</script>

<template>
  <svg :viewBox="`0 0 ${W} ${H}`" :width="props.width" class="ste" role="img">
    <line :x1="L" :x2="W - R" :y1="py(0)" :y2="py(0)" stroke="var(--viz-faint)" />
    <line :x1="cx" :x2="cx" :y1="T - 6" :y2="py(0) + 6" stroke="var(--viz-faint)" stroke-dasharray="3 3" />
    <text :x="cx" :y="py(0) + 22" text-anchor="middle" class="ste-tau">τ</text>
    <text :x="L - 6" :y="py(1)" text-anchor="end" dominant-baseline="central" class="ste-tick">1</text>
    <text :x="L - 6" :y="py(0)" text-anchor="end" dominant-baseline="central" class="ste-tick">0</text>
    <polyline :points="sig" fill="none" stroke="var(--viz-ink)" stroke-width="1.8" stroke-dasharray="5 4" />
    <polyline
      :points="`${px(-1)},${py(0)} ${cx},${py(0)} ${cx},${py(1)} ${px(1)},${py(1)}`"
      fill="none"
      stroke="var(--viz-green)"
      stroke-width="3"
    />
    <text :x="px(1)" :y="py(1) - 8" text-anchor="end" class="ste-label">前向：真實的 0/1 計數</text>
    <text :x="px(1)" :y="py(0) - 14" text-anchor="end" class="ste-label muted">反向：平滑斜率</text>
  </svg>
</template>

<style scoped>
.ste {
  display: block;
  max-width: 100%;
  height: auto;
  overflow: visible;
  font-family: var(--deck-font-sans);
}
.ste-tau {
  font-size: 15px;
  font-style: italic;
  fill: var(--viz-text);
}
.ste-tick {
  font-size: 12px;
  fill: var(--viz-text-muted);
}
.ste-label {
  font-size: 15px;
  fill: var(--viz-text);
}
.ste-label.muted {
  fill: var(--viz-text-muted);
}
</style>
