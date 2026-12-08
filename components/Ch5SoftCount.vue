<script setup lang="ts">
/**
 * Schematic: one token's 32 expert norms (sorted), the midpoint threshold τ
 * between the 4th and 5th, and the soft count σ((n − τ)/(m·s)) each expert
 * receives. `sharp` switches m = 1 (blurry) to m = 0.05. The norm shape is
 * illustrative (logistic quantiles); only ρ labels are plan numbers.
 */
import { computed } from 'vue'

const props = withDefaults(defineProps<{
  sharp?: boolean
  width?: number
  vt?: string
  /** Print the m value and its ρ under the plot */
  showState?: boolean
}>(), { sharp: false, width: 470, vt: undefined, showState: true })

const E = 32
const K = 4
const norms = Array.from({ length: E }, (_, j) => {
  const p = 1 - (j + 0.5) / E
  return 5 + 0.55 * Math.log(p / (1 - p))
})
const mean = norms.reduce((a, b) => a + b, 0) / E
const s = Math.sqrt(norms.reduce((a, b) => a + (b - mean) ** 2, 0) / E)
const tau = (norms[K - 1] + norms[K]) / 2

const m = computed(() => (props.sharp ? 0.05 : 1))
const soft = computed(() => norms.map(n => 1 / (1 + Math.exp(-(n - tau) / (m.value * s)))))

const W = 470
const PAD_L = 92
const PLOT_W = W - PAD_L - 6
const slot = PLOT_W / E
const barW = slot - 3

// top panel: norms, drawn from a floor below the minimum (no axis values)
const N_TOP = 6
const N_H = 110
const floor = Math.min(...norms) - 0.4
const nMax = Math.max(...norms)
function nh(n: number) {
  return ((n - floor) / (nMax - floor)) * N_H
}
const tauY = N_TOP + N_H - nh(tau)

// bottom panel: soft count 0–1
const S_TOP = 160
const S_H = 92
</script>

<template>
  <svg :viewBox="`0 0 ${W} 300`" :width="width" class="sc" role="img" :style="vt ? { viewTransitionName: vt } : undefined">
    <!-- norms -->
    <text :x="PAD_L - 12" :y="N_TOP + N_H / 2" text-anchor="end" dominant-baseline="central" class="sc-row">分數</text>
    <rect
      v-for="(n, i) in norms"
      :key="`n${i}`"
      :x="PAD_L + i * slot + 1.5"
      :y="N_TOP + N_H - nh(n)"
      :width="barW"
      :height="nh(n)"
      rx="1.5"
      :fill="i < K ? 'var(--viz-ink)' : 'var(--viz-faint)'"
    />
    <line :x1="PAD_L" :x2="W - 4" :y1="tauY" :y2="tauY" stroke="var(--viz-red)" stroke-width="1.5" stroke-dasharray="5 4" />
    <text :x="W - 4" :y="tauY - 8" text-anchor="end" class="sc-tau">τ</text>
    <line :x1="PAD_L" :x2="W - 4" :y1="N_TOP + N_H" :y2="N_TOP + N_H" stroke="var(--viz-faint)" />

    <!-- soft counts -->
    <text :x="PAD_L - 12" :y="S_TOP + S_H / 2" text-anchor="end" dominant-baseline="central" class="sc-row">軟計數</text>
    <rect
      v-for="i in E"
      :key="`h${i}`"
      :x="PAD_L + (i - 1) * slot + 1.5"
      :y="S_TOP"
      :width="barW"
      :height="S_H"
      rx="1.5"
      fill="none"
      :stroke="i <= K ? 'var(--viz-ink)' : 'none'"
      stroke-width="1"
      stroke-dasharray="2 2"
    />
    <rect
      v-for="(q, i) in soft"
      :key="`s${i}`"
      class="sc-bar"
      :x="PAD_L + i * slot + 1.5"
      :width="barW"
      :style="{ y: `${S_TOP + S_H - q * S_H}px`, height: `${q * S_H}px` }"
      rx="1.5"
      fill="var(--viz-red)"
    />
    <line :x1="PAD_L" :x2="W - 4" :y1="S_TOP + S_H" :y2="S_TOP + S_H" stroke="var(--viz-faint)" />
    <text :x="PAD_L - 12" :y="S_TOP + 4" text-anchor="end" dominant-baseline="central" class="sc-tick">1</text>
    <text :x="PAD_L - 12" :y="S_TOP + S_H" text-anchor="end" dominant-baseline="central" class="sc-tick">0</text>

    <text :x="W - 4" :y="S_TOP - 12" text-anchor="end" class="sc-tick">虛線框：真實的 0/1 計數</text>

    <!-- state label -->
    <g class="sc-fade" :style="{ opacity: showState && !sharp ? 1 : 0 }">
      <text :x="PAD_L" :y="S_TOP + S_H + 34" class="sc-state">m = 1</text>
      <text :x="PAD_L + 84" :y="S_TOP + S_H + 34" class="sc-rho">與真實負載 CV² 的 ρ = 0.218</text>
    </g>
    <g class="sc-fade" :style="{ opacity: showState && sharp ? 1 : 0 }">
      <text :x="PAD_L" :y="S_TOP + S_H + 34" class="sc-state">m = 0.05</text>
      <text :x="PAD_L + 84" :y="S_TOP + S_H + 34" class="sc-rho">與真實負載 CV² 的 ρ = 0.938</text>
    </g>
  </svg>
</template>

<style scoped>
.sc {
  display: block;
  max-width: 100%;
  height: auto;
  overflow: visible;
  font-family: var(--deck-font-sans);
}
.sc-bar {
  transition: y var(--dur-morph) var(--ease-standard), height var(--dur-morph) var(--ease-standard);
}
.sc-fade {
  transition: opacity var(--dur-step) var(--ease-standard);
}
.sc-row {
  font-size: 15px;
  fill: var(--viz-text);
}
.sc-tick {
  font-size: 12px;
  fill: var(--viz-text-muted);
}
.sc-tau {
  font-size: 16px;
  font-style: italic;
  fill: var(--viz-text);
}
.sc-state {
  font-size: 17px;
  font-weight: 600;
  fill: var(--viz-text);
  font-variant-numeric: tabular-nums;
}
.sc-rho {
  font-size: 16px;
  fill: var(--viz-text-muted);
  font-variant-numeric: tabular-nums;
}
</style>
