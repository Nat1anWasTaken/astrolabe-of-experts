<script setup lang="ts">
/**
 * R2-E small multiples: held-out loss when a frozen pretrained MoE routes by
 * the L2 norm at each of the 5 pause nodes, one panel per model, each with
 * its own y scale. The original router and uniform random routing are drawn
 * as labelled reference lines. Panels reveal with `:at="$clicks"`.
 */
const props = withDefaults(defineProps<{
  at?: number
  width?: number
}>(), {
  at: 99,
  width: 852,
})

const NODES = ['gate', 'up', 'act', 'inter', 'out']

const PANELS = [
  {
    name: 'Mixtral-8x7B',
    ek: '8 / 2',
    mmlu: 'MMLU 56.4%，norm 保留 93%',
    loss: [2.520, 2.338, 2.122, 2.108, 2.087],
    router: 1.928,
    random: 3.682,
    domain: [1.5, 4] as [number, number],
    ticks: [2, 3, 4],
  },
  {
    name: 'OLMoE-1B-7B',
    ek: '64 / 8',
    mmlu: 'MMLU 45.6% → ~25%',
    loss: [12.159, 12.174, 12.804, 13.069, 13.491],
    router: 2.345,
    random: 9.156,
    domain: [0, 16] as [number, number],
    ticks: [0, 5, 10, 15],
  },
  {
    name: 'Qwen3-30B-A3B',
    ek: '128 / 8',
    mmlu: 'MMLU 60.8% → ~25%',
    loss: [12.313, 13.419, 15.672, 15.069, 14.088],
    router: 2.281,
    random: 8.977,
    domain: [0, 16] as [number, number],
    ticks: [0, 5, 10, 15],
  },
]

const GAP = 34
const PW = (props.width - GAP * 2) / 3
const AXIS_W = 30
const PLOT_TOP = 62
const PLOT_H = 190
const H = PLOT_TOP + PLOT_H + 30

function px(i: number) {
  const inner = PW - AXIS_W - 18
  return AXIS_W + 14 + (i / (NODES.length - 1)) * inner
}

function py(v: number, d: [number, number]) {
  return PLOT_TOP + PLOT_H - ((v - d[0]) / (d[1] - d[0])) * PLOT_H
}

function path(p: typeof PANELS[number]) {
  return p.loss.map((v, i) => `${i ? 'L' : 'M'}${px(i)},${py(v, p.domain)}`).join(' ')
}
</script>

<template>
  <svg class="nl" :viewBox="`0 0 ${width} ${H}`" :width="width" role="img">
    <g
      v-for="(p, pi) in PANELS"
      :key="p.name"
      class="nl-fade"
      :transform="`translate(${pi * (PW + GAP)},0)`"
      :style="{ opacity: pi <= at ? 1 : 0 }"
    >
      <text x="0" y="16" class="nl-title">{{ p.name }} <tspan class="nl-ek" dx="4">E/k {{ p.ek }}</tspan></text>
      <text x="0" y="38" class="nl-mmlu">{{ p.mmlu }}</text>

      <!-- y axis -->
      <g v-for="t in p.ticks" :key="t">
        <line :x1="AXIS_W + 4" :x2="PW" :y1="py(t, p.domain)" :y2="py(t, p.domain)" stroke="var(--viz-grid)" />
        <text :x="AXIS_W" :y="py(t, p.domain)" text-anchor="end" dominant-baseline="central" class="nl-tick">{{ t }}</text>
      </g>

      <!-- references -->
      <line :x1="AXIS_W + 4" :x2="PW" :y1="py(p.router, p.domain)" :y2="py(p.router, p.domain)" stroke="var(--viz-blue)" stroke-width="2" />
      <text :x="AXIS_W + 8" :y="py(p.router, p.domain) - 6" class="nl-ref">原 router {{ p.router.toFixed(3) }}</text>
      <line :x1="AXIS_W + 4" :x2="PW" :y1="py(p.random, p.domain)" :y2="py(p.random, p.domain)" stroke="var(--viz-gray)" stroke-width="2" stroke-dasharray="5 4" />
      <text :x="AXIS_W + 8" :y="py(p.random, p.domain) - 6" class="nl-ref">隨機 {{ p.random.toFixed(3) }}</text>

      <!-- norm routing at the 5 nodes -->
      <path :d="path(p)" fill="none" stroke="var(--viz-orange)" stroke-width="2" />
      <g v-for="(v, i) in p.loss" :key="i">
        <circle :cx="px(i)" :cy="py(v, p.domain)" r="4.5" fill="var(--viz-orange)" stroke="white" stroke-width="1.5" />
        <text :x="px(i)" :y="py(v, p.domain) - 10" text-anchor="middle" class="nl-val">{{ v.toFixed(3) }}</text>
      </g>

      <!-- nodes -->
      <text
        v-for="(n, i) in NODES" :key="n"
        :x="px(i)" :y="PLOT_TOP + PLOT_H + 20" text-anchor="middle" class="nl-node"
      >{{ n }}</text>
    </g>
  </svg>
</template>

<style scoped>
.nl {
  display: block;
  max-width: 100%;
  height: auto;
  overflow: visible;
  font-family: var(--deck-font-sans);
}

.nl-fade {
  transition: opacity var(--dur-step) var(--ease-standard);
}

.nl-title {
  font-size: 17px;
  font-weight: 600;
  fill: var(--viz-text);
}

.nl-ek {
  font-size: 13px;
  font-weight: 400;
  fill: var(--viz-text-muted);
}

.nl-mmlu {
  font-size: 13px;
  fill: var(--viz-text-muted);
}

.nl-tick {
  font-size: 12px;
  fill: var(--viz-text-muted);
  font-variant-numeric: tabular-nums;
}

.nl-ref {
  font-size: 12px;
  fill: var(--viz-text-muted);
  font-variant-numeric: tabular-nums;
  paint-order: stroke;
  stroke: white;
  stroke-width: 4px;
}

.nl-val {
  font-size: 11.5px;
  fill: var(--viz-text);
  font-variant-numeric: tabular-nums;
  paint-order: stroke;
  stroke: white;
  stroke-width: 4px;
}

.nl-node {
  font-family: var(--slidev-code-font-family);
  font-size: 12px;
  fill: var(--viz-text-muted);
}
</style>
