<script setup lang="ts">
/**
 * R2 Stage 1, layer 0: the leading expert's activation norm against the
 * range of its peers at two points in training (numbers from report-plan).
 * Peers = grey range bar, leader = orange mark / range. `at` reveals the
 * second time point.
 */
const props = withDefaults(defineProps<{
  at?: number
  width?: number
  height?: number
}>(), {
  at: 99,
  width: 360,
  height: 300,
})

const PAD = { l: 44, r: 20, t: 18, b: 40 }
const Y_MAX = 70

function ty(v: number) {
  return props.height - PAD.b - (v / Y_MAX) * (props.height - PAD.t - PAD.b)
}

const cols = [
  { key: 'a', step: 0, x: 0.3, label: '第 ~2,850 步', peers: [6, 15], lead: [17.6, 17.6], leadText: '17.6' },
  { key: 'b', step: 1, x: 0.75, label: '第 4,750 步後', peers: [2, 30], lead: [56, 61], leadText: '56–61' },
]

function cx(t: number) {
  return PAD.l + t * (props.width - PAD.l - PAD.r)
}
</script>

<template>
  <svg class="ch2-norm" :viewBox="`0 0 ${width} ${height}`" :width="width" role="img">
    <g v-for="t in [0, 20, 40, 60]" :key="t">
      <line :x1="PAD.l" :x2="width - PAD.r" :y1="ty(t)" :y2="ty(t)" stroke="var(--viz-grid)" />
      <text :x="PAD.l - 8" :y="ty(t)" text-anchor="end" dominant-baseline="central" class="nr-tick">{{ t }}</text>
    </g>
    <text :x="PAD.l - 8" :y="PAD.t - 6" text-anchor="end" class="nr-axis">norm</text>

    <g
      v-for="c in cols"
      :key="c.key"
      class="nr-fade"
      :style="{ opacity: c.step <= at ? 1 : 0 }"
    >
      <rect :x="cx(c.x) - 7" :y="ty(c.peers[1])" width="14" :height="ty(c.peers[0]) - ty(c.peers[1])" rx="3" fill="var(--viz-faint)" />
      <text :x="cx(c.x) - 14" :y="(ty(c.peers[0]) + ty(c.peers[1])) / 2" text-anchor="end" dominant-baseline="central" class="nr-val muted">{{ c.peers[0] }}–{{ c.peers[1] }}</text>
      <rect
        v-if="c.lead[0] !== c.lead[1]"
        :x="cx(c.x) - 4" :y="ty(c.lead[1])" width="8" :height="ty(c.lead[0]) - ty(c.lead[1])" rx="4"
        fill="var(--viz-orange)"
      />
      <circle v-else :cx="cx(c.x)" :cy="ty(c.lead[0])" r="5.5" fill="var(--viz-orange)" />
      <text :x="cx(c.x) + 14" :y="(ty(c.lead[0]) + ty(c.lead[1])) / 2" dominant-baseline="central" class="nr-val">{{ c.leadText }}</text>
      <text :x="cx(c.x)" :y="height - PAD.b + 22" text-anchor="middle" class="nr-tick">{{ c.label }}</text>
    </g>
  </svg>
</template>

<style scoped>
.ch2-norm {
  display: block;
  max-width: 100%;
  height: auto;
  overflow: visible;
  font-family: var(--deck-font-sans);
}
.nr-fade { transition: opacity var(--dur-step) var(--ease-standard); }
.nr-tick { font-size: 13px; fill: var(--viz-text-muted); font-variant-numeric: tabular-nums; }
.nr-axis { font-size: 13px; fill: var(--viz-text-muted); }
.nr-val { font-size: 15px; fill: var(--viz-text); font-variant-numeric: tabular-nums; }
.nr-val.muted { fill: var(--viz-text-muted); }
</style>
