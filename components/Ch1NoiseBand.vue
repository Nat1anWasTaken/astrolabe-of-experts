<script setup lang="ts">
/**
 * The decision rule as a number line: difference of two 2-seed means.
 * Grey band = |Δ| < 0.003 nats (within seed noise, the same band Ch2 draws
 * around B1); dark sliver = paired sampling SE 0.00012.
 *
 *   <Ch1NoiseBand :at="$clicks" />   0 = band, 1 = + sampling SE
 */
withDefaults(defineProps<{
  at?: number
  width?: number
}>(), {
  at: 99,
  width: 852,
})

const D = 0.008
const L = 10
const R = 10
const AXIS_Y = 200
const H = 256

function x(v: number, width: number) {
  return L + ((v + D) / (2 * D)) * (width - L - R)
}

const ticks = [-0.006, -0.003, 0, 0.003, 0.006]

function fmt(t: number) {
  if (t === 0)
    return '0'
  return `${t > 0 ? '+' : '−'}${Math.abs(t).toFixed(3)}`
}
</script>

<template>
  <svg class="nb" :viewBox="`0 0 ${width} ${H}`" :width="width" role="img" aria-label="Seed noise band">
    <rect :x="x(-0.003, width)" y="40" :width="x(0.003, width) - x(-0.003, width)" :height="AXIS_Y - 40" fill="var(--viz-band)" />
    <text :x="x(0, width)" y="28" text-anchor="middle" class="nb-label">seed 雜訊內</text>
    <text :x="(x(-D, width) + x(-0.003, width)) / 2" y="28" text-anchor="middle" class="nb-label">超出雜訊</text>
    <text :x="(x(D, width) + x(0.003, width)) / 2" y="28" text-anchor="middle" class="nb-label">超出雜訊</text>

    <g class="nb-fade" :style="{ opacity: at >= 1 ? 1 : 0 }">
      <rect :x="x(-0.00012, width)" y="40" :width="x(0.00012, width) - x(-0.00012, width)" :height="AXIS_Y - 40" fill="var(--viz-ink)" />
      <text :x="x(0, width) + 12" y="70" class="nb-note">評測集本身的抽樣誤差</text>
      <text :x="x(0, width) + 12" y="88" class="nb-note">0.00012</text>
    </g>

    <line :x1="L" :x2="width - R" :y1="AXIS_Y" :y2="AXIS_Y" stroke="var(--viz-ink)" />
    <g v-for="t in ticks" :key="t">
      <line :x1="x(t, width)" :x2="x(t, width)" :y1="AXIS_Y" :y2="AXIS_Y + 5" stroke="var(--viz-ink)" />
      <text :x="x(t, width)" :y="AXIS_Y + 22" text-anchor="middle" class="nb-tick">{{ fmt(t) }}</text>
    </g>
    <text :x="x(0, width)" :y="AXIS_Y + 48" text-anchor="middle" class="nb-note">兩組 2-seed 平均的 held-out loss 差（nats）</text>
  </svg>
</template>

<style scoped>
.nb {
  display: block;
  max-width: 100%;
  height: auto;
  overflow: visible;
  font-family: var(--deck-font-sans);
}

.nb-fade {
  transition: opacity var(--dur-step) var(--ease-standard);
}

.nb-label {
  font-size: 15px;
  font-weight: 600;
  fill: var(--viz-text);
}

.nb-note {
  font-size: 13px;
  fill: var(--viz-text-muted);
}

.nb-tick {
  font-size: 13px;
  fill: var(--viz-text-muted);
  font-variant-numeric: tabular-nums;
}
</style>
