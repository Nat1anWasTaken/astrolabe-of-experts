<script setup lang="ts">
/**
 * R2-B6 diagnostic: per-source routing KL for the three most specialised
 * source groups (plan values; starcoder is a range across models).
 */
const props = withDefaults(defineProps<{ width?: number }>(), { width: 380 })

const rows = [
  { label: '程式碼', code: 'starcoder', lo: 0.35, hi: 0.39, text: '0.35–0.39' },
  { label: '問答', code: 'stackexchange', lo: 0.18, hi: 0.18, text: '~0.18' },
  { label: '論文', code: 'pes2o', lo: 0.09, hi: 0.09, text: '~0.09' },
]
const W = 380
const LW = 170
const VW = 86
const RH = 34
const max = 0.4
function w(v: number) {
  return (v / max) * (W - LW - VW)
}
</script>

<template>
  <svg :viewBox="`0 0 ${W} ${rows.length * RH + 4}`" :width="props.width" class="sb" role="img">
    <g v-for="(r, i) in rows" :key="r.label" :transform="`translate(0, ${i * RH + 2})`">
      <text :x="LW - 10" :y="RH / 2" text-anchor="end" dominant-baseline="central" class="sb-label">{{ r.label }}<tspan class="sb-code" dx="6">{{ r.code }}</tspan></text>
      <rect :x="LW" :y="RH / 2 - 9" :width="w(r.lo)" height="18" rx="2" fill="var(--viz-gray)" />
      <rect v-if="r.hi > r.lo" :x="LW + w(r.lo)" :y="RH / 2 - 9" :width="w(r.hi) - w(r.lo)" height="18" rx="2" fill="var(--viz-faint)" />
      <text :x="LW + w(r.hi) + 8" :y="RH / 2" dominant-baseline="central" class="sb-val">{{ r.text }}</text>
    </g>
  </svg>
</template>

<style scoped>
.sb {
  display: block;
  max-width: 100%;
  height: auto;
  font-family: var(--deck-font-sans);
}
.sb-label {
  font-size: 15px;
  fill: var(--viz-text);
}
.sb-code {
  font-size: 12px;
  fill: var(--viz-text-muted);
  font-family: var(--slidev-code-font-family);
}
.sb-val {
  font-size: 15px;
  fill: var(--viz-text);
  font-variant-numeric: tabular-nums;
}
</style>
