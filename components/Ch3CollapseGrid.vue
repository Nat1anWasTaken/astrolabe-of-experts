<script setup lang="ts">
/**
 * AoE with raw norms (no score normalisation): 3 pause nodes × 5 balancing
 * methods, 2.5B tokens, rank 128, seed 42. Cell = layer-0 collapse onset step
 * (eval-mode route_check: MaxVio ≥ 3 or ≤ 8 experts used, first checkpoint
 * ≥ 230), null = no layer collapsed. Source: R2-N phase 4 grids, "off" row;
 * the down column reuses R2's 2.5B controls.
 *
 * `focus` lights one column and dims the rest.
 */
withDefaults(defineProps<{ focus?: string, width?: number }>(), { focus: undefined, width: 820 })

const cols = [
  { k: 'nobal', label: '不平衡', sub: '' },
  { k: 'soft', label: 'bias 每步 1e-3', sub: '加在 softmax 後' },
  { k: 'n3', label: 'bias 每步 1e-3', sub: '加在 norm 上' },
  { k: 'n2', label: 'bias 每步 1e-2', sub: '加在 norm 上' },
  { k: 'aux', label: 'Aux loss', sub: '係數 1e-2' },
]

const rows: { node: string, score: string, onset: (number | null)[] }[] = [
  { node: 'down', score: '‖xAₑ‖', onset: [690, 2760, 1380, 1840, null] },
  { node: 'gate', score: '‖xW_g‖', onset: [2760, 690, 2990, 2300, null] },
  { node: 'act', score: '‖SiLU(xW_g)‖', onset: [2990, 230, 2990, null, null] },
]

const X0 = 150
const Y0 = 58
const CW = 144
const CH = 62
</script>

<template>
  <svg class="cg" :viewBox="`0 0 ${X0 + CW * 5 + 4} ${Y0 + CH * 3 + 4}`" :width="width" role="img" aria-label="3 pause nodes × 5 balancing methods, layer-0 collapse onset">
    <g v-for="(c, j) in cols" :key="c.k" class="cg-fade" :style="{ opacity: !focus || focus === c.k ? 1 : 0.35 }">
      <text :x="X0 + CW * j + CW / 2" :y="Y0 - 32" text-anchor="middle" class="cg-head">{{ c.label }}</text>
      <text :x="X0 + CW * j + CW / 2" :y="Y0 - 12" text-anchor="middle" class="cg-sub">{{ c.sub }}</text>
    </g>
    <template v-for="(r, i) in rows" :key="r.node">
      <text :x="X0 - 14" :y="Y0 + CH * i + CH / 2 - 9" text-anchor="end" dominant-baseline="central" class="cg-node">{{ r.node }}</text>
      <text :x="X0 - 14" :y="Y0 + CH * i + CH / 2 + 12" text-anchor="end" dominant-baseline="central" class="cg-score">{{ r.score }}</text>
      <g
        v-for="(v, j) in r.onset"
        :key="`${r.node}-${j}`"
        class="cg-fade"
        :style="{ opacity: !focus || focus === cols[j].k ? 1 : 0.35 }"
      >
        <rect
          :x="X0 + CW * j + 4" :y="Y0 + CH * i + 4" :width="CW - 8" :height="CH - 8" rx="8"
          :fill="v === null ? 'white' : 'var(--viz-red-soft)'"
          :stroke="v === null ? 'var(--viz-faint)' : 'none'"
          stroke-width="1.5"
        />
        <text
          :x="X0 + CW * j + CW / 2" :y="Y0 + CH * i + CH / 2" text-anchor="middle" dominant-baseline="central"
          :class="v === null ? 'cg-ok' : 'cg-val'"
        >{{ v === null ? '未崩潰' : v.toLocaleString('en-US') }}</text>
      </g>
    </template>
  </svg>
</template>

<style scoped>
.cg {
  display: block;
  max-width: 100%;
  height: auto;
  font-family: var(--deck-font-sans);
}
.cg-fade { transition: opacity var(--dur-step) var(--ease-standard); }
.cg-head { font-size: 15px; font-weight: 600; fill: var(--viz-text); }
.cg-sub { font-size: 13px; fill: var(--viz-text-muted); font-variant-numeric: tabular-nums; }
.cg-node { font-family: var(--slidev-code-font-family); font-size: 16px; fill: var(--viz-text); }
.cg-score { font-size: 13px; fill: var(--viz-text-muted); }
.cg-val { font-size: 19px; font-weight: 600; fill: var(--viz-red); font-variant-numeric: tabular-nums; }
.cg-ok { font-size: 15px; fill: var(--viz-text-muted); }
</style>
