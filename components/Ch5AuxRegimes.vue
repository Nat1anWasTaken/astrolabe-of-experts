<script setup lang="ts">
/**
 * Schematic: the router softmax over experts in three regimes and how much
 * restoring force Switch Aux loss has in each. Flat (P ≈ 1/32) and saturated
 * softmax both leave little force; shapes are illustrative, no values.
 */
const props = withDefaults(defineProps<{ width?: number }>(), { width: 420 })

const N = 16
const PANEL_W = 120
const GAP = 30
const BAR_TOP = 8
const BAR_H = 96

function shape(kind: 'flat' | 'mid' | 'sat') {
  return Array.from({ length: N }, (_, i) => {
    if (kind === 'flat')
      return 0.16
    if (kind === 'mid')
      return 0.08 + 0.62 * Math.exp(-i / 3.2)
    return i === 0 ? 1 : 0.015
  })
}

const panels = [
  { kind: 'flat' as const, label: 'softmax 過平', force: 0.18 },
  { kind: 'mid' as const, label: '中間', force: 1 },
  { kind: 'sat' as const, label: 'softmax 飽和', force: 0.18 },
]
const slot = PANEL_W / N
</script>

<template>
  <svg :viewBox="`0 0 ${PANEL_W * 3 + GAP * 2} 186`" :width="props.width" class="ar" role="img">
    <g v-for="(p, pi) in panels" :key="p.kind" :transform="`translate(${pi * (PANEL_W + GAP)}, 0)`">
      <rect
        v-for="(v, i) in shape(p.kind)"
        :key="i"
        :x="i * slot + 1"
        :y="BAR_TOP + BAR_H - v * BAR_H"
        :width="slot - 2"
        :height="v * BAR_H"
        rx="1"
        fill="var(--viz-orange)"
      />
      <line x1="0" :x2="PANEL_W" :y1="BAR_TOP + BAR_H" :y2="BAR_TOP + BAR_H" stroke="var(--viz-faint)" />
      <text :x="PANEL_W / 2" :y="BAR_TOP + BAR_H + 24" text-anchor="middle" class="ar-label">{{ p.label }}</text>
      <rect x="0" :y="BAR_TOP + BAR_H + 44" :width="PANEL_W" height="10" rx="5" fill="var(--viz-band)" />
      <rect x="0" :y="BAR_TOP + BAR_H + 44" :width="PANEL_W * p.force" height="10" rx="5" fill="var(--viz-ink)" />
    </g>
    <text x="0" :y="BAR_TOP + BAR_H + 78" class="ar-sub">推力</text>
  </svg>
</template>

<style scoped>
.ar {
  display: block;
  max-width: 100%;
  height: auto;
  overflow: visible;
  font-family: var(--deck-font-sans);
}
.ar-label {
  font-size: 15px;
  fill: var(--viz-text);
}
.ar-sub {
  font-size: 13px;
  fill: var(--viz-text-muted);
}
</style>
