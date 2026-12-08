<script setup lang="ts">
/**
 * R2-E small multiples: held-out loss when a frozen pretrained MoE routes by
 * the L2 norm at each of the 5 pause nodes, one bar group per model, each with
 * its own y scale (zero-based). The original router and uniform random routing
 * are drawn as reference lines labelled at the right edge. Panels reveal with `:at="$clicks"`.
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
    domain: [0, 4] as [number, number],
    ticks: [0, 2, 4],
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
const LABEL_W = 56
const PLOT_X0 = AXIS_W + 4
const PLOT_X1 = PW - LABEL_W
const BAND = (PLOT_X1 - PLOT_X0) / NODES.length
const BAR_W = BAND * 0.66
const PLOT_TOP = 62
const PLOT_H = 190
const H = PLOT_TOP + PLOT_H + 30

function px(i: number) {
  return PLOT_X0 + BAND * (i + 0.5)
}

function py(v: number, d: [number, number]) {
  return PLOT_TOP + PLOT_H - ((v - d[0]) / (d[1] - d[0])) * PLOT_H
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
        <line :x1="PLOT_X0" :x2="PLOT_X1" :y1="py(t, p.domain)" :y2="py(t, p.domain)" stroke="var(--viz-grid)" />
        <text :x="AXIS_W" :y="py(t, p.domain)" text-anchor="end" dominant-baseline="central" class="nl-tick">{{ t }}</text>
      </g>

      <!-- norm routing at the 5 nodes -->
      <g v-for="(v, i) in p.loss" :key="i">
        <rect
          :x="px(i) - BAR_W / 2" :y="py(v, p.domain)"
          :width="BAR_W" :height="PLOT_TOP + PLOT_H - py(v, p.domain)"
          fill="var(--viz-orange)"
        />
        <text :x="px(i)" :y="py(v, p.domain) - 6" text-anchor="middle" class="nl-val">{{ v.toFixed(2) }}</text>
      </g>

      <!-- references -->
      <line :x1="PLOT_X0" :x2="PLOT_X1" :y1="py(p.router, p.domain)" :y2="py(p.router, p.domain)" stroke="var(--viz-blue)" stroke-width="2" />
      <text :x="PLOT_X1 + 6" :y="py(p.router, p.domain)" class="nl-ref">
        <tspan :x="PLOT_X1 + 6" dy="-0.2em">原 router</tspan>
        <tspan :x="PLOT_X1 + 6" dy="1.2em">{{ p.router.toFixed(3) }}</tspan>
      </text>
      <line :x1="PLOT_X0" :x2="PLOT_X1" :y1="py(p.random, p.domain)" :y2="py(p.random, p.domain)" stroke="var(--viz-gray)" stroke-width="2" stroke-dasharray="5 4" />
      <text :x="PLOT_X1 + 6" :y="py(p.random, p.domain)" class="nl-ref">
        <tspan :x="PLOT_X1 + 6" dy="-0.2em">隨機</tspan>
        <tspan :x="PLOT_X1 + 6" dy="1.2em">{{ p.random.toFixed(3) }}</tspan>
      </text>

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
