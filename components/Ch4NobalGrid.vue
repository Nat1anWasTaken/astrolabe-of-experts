<script setup lang="ts">
/**
 * R2-N no-balance row: 4 normalisations × 3 pause nodes, single seed 42.
 * 11 of 12 cells collapse; only act/center survives (3.2526).
 */
withDefaults(defineProps<{ width?: number }>(), { width: 360 })

const norms = ['off', 'center', 'zscore', 'quantile']
const normLabel: Record<string, string> = { off: '不做', center: '減平均', zscore: '標準化', quantile: '分位數' }
const nodes = ['down', 'gate', 'act']
const survivor = { norm: 'center', node: 'act', value: '3.2526' }

const X0 = 92
const Y0 = 34
const CW = 88
const CH = 50
</script>

<template>
  <svg class="nobal" :viewBox="`0 0 ${X0 + CW * 3 + 4} ${Y0 + CH * 4 + 4}`" :width="width" role="img" aria-label="R2-N nobal 4 × 3 grid">
    <text v-for="(n, j) in nodes" :key="n" :x="X0 + CW * j + CW / 2" :y="Y0 - 12" text-anchor="middle" class="ng-head">{{ n }}</text>
    <template v-for="(m, i) in norms" :key="m">
      <text :x="X0 - 12" :y="Y0 + CH * i + CH / 2" text-anchor="end" dominant-baseline="central" class="ng-row">{{ normLabel[m] }}</text>
      <template v-for="(n, j) in nodes" :key="`${m}-${n}`">
        <rect
          :x="X0 + CW * j + 3" :y="Y0 + CH * i + 3" :width="CW - 6" :height="CH - 6" rx="6"
          :fill="m === survivor.norm && n === survivor.node ? 'var(--viz-orange-soft)' : 'var(--viz-band)'"
          :stroke="m === survivor.norm && n === survivor.node ? 'var(--viz-orange)' : 'none'"
          stroke-width="1.5"
        />
        <text
          :x="X0 + CW * j + CW / 2" :y="Y0 + CH * i + CH / 2" text-anchor="middle" dominant-baseline="central"
          :class="m === survivor.norm && n === survivor.node ? 'ng-val' : 'ng-dead'"
        >{{ m === survivor.norm && n === survivor.node ? survivor.value : '崩潰' }}</text>
      </template>
    </template>
  </svg>
</template>

<style scoped>
.nobal {
  display: block;
  max-width: 100%;
  height: auto;
  font-family: var(--deck-font-sans);
}
.ng-head {
  font-family: var(--slidev-code-font-family);
  font-size: 15px;
  fill: var(--viz-text);
}
.ng-row {
  font-size: 15px;
  fill: var(--viz-text);
}
.ng-dead {
  font-size: 14px;
  fill: var(--viz-text-muted);
}
.ng-val {
  font-size: 16px;
  font-weight: 600;
  fill: var(--viz-text);
  font-variant-numeric: tabular-nums;
}
</style>
