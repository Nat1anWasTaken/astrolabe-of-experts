<script setup lang="ts">
/**
 * Signal-to-noise of the two candidate measuring sticks: ANOVA F across
 * routers on a log axis, with the F = 1 line where signal equals seed noise.
 *
 *   <Ch1FRatio :at="$clicks" />   0 = bpb only, 1 = + held-out loss
 */
import { computed } from 'vue'

const props = withDefaults(defineProps<{
  at?: number
  width?: number
  vt?: string
}>(), {
  at: 99,
  width: 470,
  vt: undefined,
})

const L = 150
const R = 16
const T = 46
const ROW = 84
const H = T + ROW * 2 + 52

const lo = Math.log10(0.1)
const hi = Math.log10(1000)

function x(v: number) {
  return L + ((Math.log10(v) - lo) / (hi - lo)) * (props.width - L - R)
}

const rows = [
  { label: '下游 bpb', sub: '換 seed 的標準差 0.011', f: 0.6, text: 'F ≈ 0.6', fill: 'var(--viz-gray)', step: 0 },
  { label: 'held-out loss', sub: '換 seed 的標準差 0.0015 nats', f: 200, text: 'F ≈ 200', fill: 'var(--viz-ink)', step: 1 },
]

const ticks = [0.1, 1, 10, 100, 1000]
const oneX = computed(() => x(1))
</script>

<template>
  <svg class="fr" :style="vt ? { viewTransitionName: vt } : undefined" :viewBox="`0 0 ${width} ${H}`" :width="width" role="img" aria-label="ANOVA F of bpb and held-out loss">
    <line
      v-for="t in ticks" :key="`g${t}`"
      :x1="x(t)" :x2="x(t)" :y1="T - 4" :y2="T + ROW * 2 - 4"
      stroke="var(--viz-grid)"
    />
    <line :x1="oneX" :x2="oneX" :y1="T - 22" :y2="T + ROW * 2 - 4" stroke="var(--viz-ink)" stroke-dasharray="4 3" />
    <text :x="oneX + 6" :y="T - 12" class="fr-note">F = 1：router 間差異 = seed 雜訊</text>

    <g v-for="(r, i) in rows" :key="r.label" class="fr-fade" :style="{ opacity: at >= r.step ? 1 : 0 }">
      <text x="0" :y="T + i * ROW + 22" class="fr-label">{{ r.label }}</text>
      <text x="0" :y="T + i * ROW + 42" class="fr-note">{{ r.sub }}</text>
      <line :x1="L" :x2="x(r.f)" :y1="T + i * ROW + 28" :y2="T + i * ROW + 28" stroke="var(--viz-faint)" stroke-width="2" />
      <circle :cx="x(r.f)" :cy="T + i * ROW + 28" r="7" :fill="r.fill" />
      <text
        :x="x(r.f) + (r.f > 10 ? -14 : 30)" :y="T + i * ROW + 22"
        :text-anchor="r.f > 10 ? 'end' : 'start'"
        class="fr-value"
      >{{ r.text }}</text>
    </g>

    <text
      v-for="t in ticks" :key="`t${t}`"
      :x="x(t)" :y="H - 28" text-anchor="middle" class="fr-tick"
    >{{ t }}</text>
    <text :x="(L + width - R) / 2" :y="H - 4" text-anchor="middle" class="fr-note">F 值（對數軸，越大越分得出 router）</text>
  </svg>
</template>

<style scoped>
.fr {
  display: block;
  max-width: 100%;
  height: auto;
  overflow: visible;
  font-family: var(--deck-font-sans);
}

.fr-fade {
  transition: opacity var(--dur-step) var(--ease-standard);
}

.fr-label {
  font-size: 17px;
  font-weight: 600;
  fill: var(--viz-text);
}

.fr-value {
  paint-order: stroke;
  stroke: white;
  stroke-width: 5px;
  font-size: 17px;
  font-weight: 600;
  fill: var(--viz-text);
  font-variant-numeric: tabular-nums;
}

.fr-note {
  font-size: 13px;
  fill: var(--viz-text-muted);
}

.fr-tick {
  font-size: 12.5px;
  fill: var(--viz-text-muted);
  font-variant-numeric: tabular-nums;
}
</style>
