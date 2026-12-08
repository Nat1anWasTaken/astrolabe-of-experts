<script setup lang="ts">
/**
 * What the rank correlation in R2-H measures, for one token: the same experts
 * ranked twice (left by the score, right by the quantity it is compared with),
 * joined by a line per expert. Three cases: same order (+1), unrelated (0),
 * reversed (−1). The middle permutation [2, 4, 1, 3] has Spearman ρ = 0.
 * Schematic, 4 experts instead of 32.
 */
withDefaults(defineProps<{ left?: string, right?: string, width?: number }>(), {
  left: '出價',
  right: '幫多少',
  width: 330,
})

const PW = 110
const XL = 28
const XR = 82
const Y0 = 34
const DY = 24

const panels = [
  { rho: '+1', text: '順序相同', to: [0, 1, 2, 3] },
  { rho: '0', text: '無關', to: [1, 3, 0, 2] },
  { rho: '−1', text: '順序相反', to: [3, 2, 1, 0] },
]
</script>

<template>
  <svg class="rm" :viewBox="`0 0 ${PW * 3} 176`" :width="width" role="img" aria-label="排序相關：順序相同 +1，無關 0，順序相反 −1">
    <text x="6" :y="Y0" dominant-baseline="central" class="rm-end">高</text>
    <text x="6" :y="Y0 + DY * 3" dominant-baseline="central" class="rm-end">低</text>
    <g v-for="(p, j) in panels" :key="p.rho" :transform="`translate(${PW * j}, 0)`">
      <text :x="XL" y="12" text-anchor="middle" class="rm-head">{{ left }}</text>
      <text :x="XR" y="12" text-anchor="middle" class="rm-head">{{ right }}</text>
      <line
        v-for="(t, i) in p.to" :key="i"
        :x1="XL" :x2="XR" :y1="Y0 + DY * i" :y2="Y0 + DY * t"
        stroke="var(--viz-orange)" stroke-width="2"
      />
      <template v-for="i in 4" :key="`d${i}`">
        <circle :cx="XL" :cy="Y0 + DY * (i - 1)" r="5" fill="var(--viz-ink)" />
        <circle :cx="XR" :cy="Y0 + DY * (i - 1)" r="5" fill="var(--viz-ink)" />
      </template>
      <text :x="(XL + XR) / 2" y="140" text-anchor="middle" class="rm-rho">{{ p.rho }}</text>
      <text :x="(XL + XR) / 2" y="164" text-anchor="middle" class="rm-text">{{ p.text }}</text>
    </g>
  </svg>
</template>

<style scoped>
.rm {
  display: block;
  max-width: 100%;
  height: auto;
  overflow: visible;
  font-family: var(--deck-font-sans);
}
.rm-head { font-size: 12px; fill: var(--viz-text-muted); }
.rm-end { font-size: 11px; fill: var(--viz-text-muted); }
.rm-rho { font-size: 22px; font-weight: 600; fill: var(--viz-text); font-variant-numeric: tabular-nums; }
.rm-text { font-size: 13px; fill: var(--viz-text-muted); }
</style>
