<script setup lang="ts">
/**
 * R2-B Phase 4 (GB200, 2 seeds): global balance B vs held-out loss.
 * Aux dose sweep (ink, connected) and dose-matched Soft-load β=1e-3 (red).
 * Soft-load β=1e-2 has no B value in the plan, so it is not plotted here.
 *   at 0: Aux sweep · 1: + Soft-load · 2: + gap bracket
 */
const props = withDefaults(defineProps<{ at?: number, width?: number }>(), { at: 99, width: 520 })

const W = 520
const H = 330
const L = 70
const R = 20
const T = 20
const B = 58
const xd: [number, number] = [0.2, 0.7]
const yd: [number, number] = [3.229, 3.240]
function x(v: number) {
  return L + ((v - xd[0]) / (xd[1] - xd[0])) * (W - L - R)
}
function y(v: number) {
  return T + (1 - (v - yd[0]) / (yd[1] - yd[0])) * (H - T - B)
}

const aux = [
  { b: 0.635, l: 3.2303, label: 'Aux 1e-3', ref: false, dy: 26, anchor: 'middle' },
  { b: 0.386, l: 3.2319, label: 'Aux 1e-2', ref: true, dy: 28, anchor: 'middle' },
  { b: 0.243, l: 3.2336, label: 'Aux 1e-1', ref: false, dy: -16, anchor: 'start' },
]
const soft = { b: 0.357, l: 3.2380, label: 'Soft-load β = 1e-3' }
const xt = [0.2, 0.3, 0.4, 0.5, 0.6, 0.7]
const yt = [3.230, 3.232, 3.234, 3.236, 3.238]
</script>

<template>
  <svg :viewBox="`0 0 ${W} ${H}`" :width="props.width" class="bl" role="img">
    <g v-for="t in yt" :key="`y${t}`">
      <line :x1="L" :x2="W - R" :y1="y(t)" :y2="y(t)" stroke="var(--viz-grid)" />
      <text :x="L - 8" :y="y(t)" text-anchor="end" dominant-baseline="central" class="bl-tick">{{ t.toFixed(3) }}</text>
    </g>
    <g v-for="t in xt" :key="`x${t}`">
      <text :x="x(t)" :y="H - B + 20" text-anchor="middle" class="bl-tick">{{ t.toFixed(1) }}</text>
    </g>
    <line :x1="L" :x2="W - R" :y1="H - B" :y2="H - B" stroke="var(--viz-faint)" />
    <text :x="(L + W - R) / 2" :y="H - 8" text-anchor="middle" class="bl-axis">B：平均 MaxVio（越低越平衡）</text>
    <text :x="16" :y="(T + H - B) / 2" text-anchor="middle" class="bl-axis" :transform="`rotate(-90 16 ${(T + H - B) / 2})`">held-out loss（越低越好）</text>

    <polyline :points="aux.map(p => `${x(p.b)},${y(p.l)}`).join(' ')" fill="none" stroke="var(--viz-ink)" stroke-width="1.5" />
    <g v-for="p in aux" :key="p.label">
      <circle :cx="x(p.b)" :cy="y(p.l)" r="7" fill="white" />
      <circle :cx="x(p.b)" :cy="y(p.l)" r="5.5" :fill="p.ref ? 'var(--viz-ink)' : 'white'" stroke="var(--viz-ink)" stroke-width="2" />
      <text :x="p.anchor === 'start' ? x(p.b) - 8 : x(p.b)" :y="y(p.l) + p.dy" :text-anchor="p.anchor" class="bl-label">{{ p.label }}</text>
    </g>

    <g class="bl-fade" :style="{ opacity: at >= 1 ? 1 : 0 }">
      <circle :cx="x(soft.b)" :cy="y(soft.l)" r="7" fill="white" />
      <circle :cx="x(soft.b)" :cy="y(soft.l)" r="5.5" fill="var(--viz-red)" />
      <text :x="x(soft.b) - 8" :y="y(soft.l) - 16" class="bl-label">{{ soft.label }}</text>
    </g>

    <g class="bl-fade" :style="{ opacity: at >= 2 ? 1 : 0 }">
      <line :x1="x(soft.b) + 10" :x2="x(0.47)" :y1="y(3.2380)" :y2="y(3.2380)" stroke="var(--viz-faint)" stroke-dasharray="3 3" />
      <line :x1="x(0.386) + 10" :x2="x(0.47)" :y1="y(3.2319)" :y2="y(3.2319)" stroke="var(--viz-faint)" stroke-dasharray="3 3" />
      <line :x1="x(0.47)" :x2="x(0.47)" :y1="y(3.2319)" :y2="y(3.2380)" stroke="var(--viz-ink)" stroke-width="1.5" />
      <line :x1="x(0.47) - 4" :x2="x(0.47) + 4" :y1="y(3.2319)" :y2="y(3.2319)" stroke="var(--viz-ink)" stroke-width="1.5" />
      <line :x1="x(0.47) - 4" :x2="x(0.47) + 4" :y1="y(3.2380)" :y2="y(3.2380)" stroke="var(--viz-ink)" stroke-width="1.5" />
      <text :x="x(0.47) + 10" :y="(y(3.2319) + y(3.2380)) / 2 - 10" dominant-baseline="central" class="bl-gap">+0.0061</text>
      <text :x="x(0.47) + 10" :y="(y(3.2319) + y(3.2380)) / 2 + 12" dominant-baseline="central" class="bl-tick">雜訊門檻 0.0053</text>
    </g>
  </svg>
</template>

<style scoped>
.bl {
  display: block;
  max-width: 100%;
  height: auto;
  overflow: visible;
  font-family: var(--deck-font-sans);
}
.bl-fade {
  transition: opacity var(--dur-step) var(--ease-standard);
}
.bl-tick {
  font-size: 13px;
  fill: var(--viz-text-muted);
  font-variant-numeric: tabular-nums;
}
.bl-axis {
  font-size: 14px;
  fill: var(--viz-text-muted);
}
.bl-label {
  font-size: 15px;
  fill: var(--viz-text);
}
.bl-gap {
  font-size: 16px;
  font-weight: 600;
  fill: var(--viz-text);
  font-variant-numeric: tabular-nums;
}
</style>
