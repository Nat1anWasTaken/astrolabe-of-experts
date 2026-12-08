<script setup lang="ts">
/**
 * 95% CI half-width of hard-STE − Aux 1e-2: current 4 seeds vs the expected
 * width after the 8-seed run. Widths only, drawn on one shared scale; no
 * centre is implied for the 8-seed interval.
 */
withDefaults(defineProps<{
  width?: number
}>(), {
  width: 360,
})

const LABEL = 92
const HALF = 0.0045
const ROW = 62
const H = ROW * 2 + 6

const rows = [
  { label: '4 seeds', sub: '目前', half: 0.0037, dashed: false },
  { label: '8 seeds', sub: '預期', half: 0.002, dashed: true },
]

function px(v: number, width: number) {
  return (v / HALF) * ((width - LABEL - 76) / 2)
}
</script>

<template>
  <svg class="ci" :viewBox="`0 0 ${width} ${H}`" :width="width" role="img" aria-label="CI half-width, 4 vs 8 seeds">
    <g v-for="(r, i) in rows" :key="r.label">
      <text x="0" :y="i * ROW + 26" class="ci-label">{{ r.label }}</text>
      <text x="0" :y="i * ROW + 44" class="ci-note">{{ r.sub }}</text>
      <g :transform="`translate(${LABEL + (width - LABEL - 76) / 2}, ${i * ROW + 30})`">
        <line
          :x1="-px(r.half, width)" :x2="px(r.half, width)" y1="0" y2="0"
          stroke="var(--viz-green)" stroke-width="3"
          :stroke-dasharray="r.dashed ? '6 4' : undefined"
        />
        <line :x1="-px(r.half, width)" :x2="-px(r.half, width)" y1="-9" y2="9" stroke="var(--viz-green)" stroke-width="2" />
        <line :x1="px(r.half, width)" :x2="px(r.half, width)" y1="-9" y2="9" stroke="var(--viz-green)" stroke-width="2" />
      </g>
      <text :x="width" :y="i * ROW + 36" text-anchor="end" class="ci-value">±{{ r.half.toFixed(4) }}</text>
    </g>
  </svg>
</template>

<style scoped>
.ci {
  display: block;
  max-width: 100%;
  height: auto;
  overflow: visible;
  font-family: var(--deck-font-sans);
}

.ci-label {
  font-size: 16px;
  font-weight: 600;
  fill: var(--viz-text);
}

.ci-note {
  font-size: 13px;
  fill: var(--viz-text-muted);
}

.ci-value {
  font-size: 16px;
  font-weight: 600;
  fill: var(--viz-text);
  font-variant-numeric: tabular-nums;
}
</style>
