<script setup lang="ts">
/**
 * Small scatter for Ch2 (X4 compute vs loss, X5 balance vs loss).
 * Thin marks, hairline grid, direct labels only on the points that carry a
 * `label`. Points above `yDomain[1]` draw a chevron at the top edge.
 *
 *   <Ch2Scatter :points="pts" :x-domain="[0.005, 10]" x-log :y-domain="[2.995, 3.045]" />
 *
 * `step` on points / pairs / labels reveals them with `:at="$clicks"`;
 * `highlight` keeps the listed ids strong and fades the rest.
 */
import { computed } from 'vue'

type Tone = 'blue' | 'orange' | 'red' | 'green' | 'ink' | 'gray'

interface Pt {
  id: string
  x: number
  y: number
  tone?: Tone
  hollow?: boolean
  /** Direct label; shown from `labelStep` on */
  label?: string
  /** Muted second part of the label (the code) */
  sub?: string
  labelStep?: number
  /** Label offset in px from the mark (default right of it) */
  dx?: number
  dy?: number
  anchor?: 'start' | 'middle' | 'end'
  step?: number
}

interface Pair {
  a: string
  b: string
  label?: string
  step?: number
  /** Label offset from the pair midpoint */
  dx?: number
  dy?: number
  anchor?: 'start' | 'middle' | 'end'
  dashed?: boolean
}

const props = withDefaults(defineProps<{
  points: Pt[]
  pairs?: Pair[]
  xDomain: [number, number]
  yDomain: [number, number]
  xLog?: boolean
  xTicks?: number[]
  yTicks?: number[]
  xFmt?: (v: number) => string
  yDecimals?: number
  xLabel?: string
  yLabel?: string
  at?: number
  highlight?: string[]
  width?: number
  height?: number
  vt?: string
}>(), {
  pairs: () => [],
  xLog: false,
  xTicks: undefined,
  yTicks: undefined,
  xFmt: undefined,
  yDecimals: 2,
  xLabel: '',
  yLabel: '',
  at: 99,
  highlight: () => [],
  width: 600,
  height: 380,
  vt: undefined,
})

const toneVar: Record<Tone, string> = {
  blue: 'var(--viz-blue)',
  orange: 'var(--viz-orange)',
  red: 'var(--viz-red)',
  green: 'var(--viz-green)',
  ink: 'var(--viz-ink)',
  gray: 'var(--viz-gray)',
}

const PAD = { l: 58, r: 16, t: 22, b: 46 }
const x0 = PAD.l
const x1 = computed(() => props.width - PAD.r)
const y0 = PAD.t
const y1 = computed(() => props.height - PAD.b)

function tx(v: number) {
  const [d0, d1] = props.xDomain
  const t = props.xLog
    ? (Math.log10(v) - Math.log10(d0)) / (Math.log10(d1) - Math.log10(d0))
    : (v - d0) / (d1 - d0)
  return x0 + Math.min(1, Math.max(0, t)) * (x1.value - x0)
}

function ty(v: number) {
  const [d0, d1] = props.yDomain
  const t = (v - d0) / (d1 - d0)
  return y1.value - Math.min(1, Math.max(0, t)) * (y1.value - y0)
}

const xt = computed(() => props.xTicks ?? props.xDomain)
const yt = computed(() => props.yTicks ?? props.yDomain)

function fx(v: number) {
  return props.xFmt ? props.xFmt(v) : String(v)
}

function visible(step?: number) {
  return (step ?? 0) <= props.at
}

function strong(id: string) {
  return props.highlight.length === 0 || props.highlight.includes(id)
}

const byId = computed(() => Object.fromEntries(props.points.map(p => [p.id, p])))

const marks = computed(() => props.points.map(p => ({
  ...p,
  cx: tx(p.x),
  cy: ty(p.y),
  above: p.y > props.yDomain[1],
})))

const pairLines = computed(() => props.pairs.map((pr) => {
  const a = byId.value[pr.a]
  const b = byId.value[pr.b]
  const ax = tx(a.x)
  const ay = ty(a.y)
  const bx = tx(b.x)
  const by = ty(b.y)
  return { ...pr, ax, ay, bx, by, mx: (ax + bx) / 2, my: (ay + by) / 2 }
}))
</script>

<template>
  <svg
    class="ch2-scatter"
    :viewBox="`0 0 ${width} ${height}`"
    :width="width"
    :style="vt ? { viewTransitionName: vt } : undefined"
    role="img"
  >
    <!-- grid -->
    <g v-for="t in yt" :key="`y${t}`">
      <line :x1="x0" :x2="x1" :y1="ty(t)" :y2="ty(t)" stroke="var(--viz-grid)" stroke-width="1" />
      <text :x="x0 - 8" :y="ty(t)" text-anchor="end" dominant-baseline="central" class="sc-tick">{{ t.toFixed(yDecimals) }}</text>
    </g>
    <g v-for="t in xt" :key="`x${t}`">
      <line :x1="tx(t)" :x2="tx(t)" :y1="y0" :y2="y1" stroke="var(--viz-grid)" stroke-width="1" />
      <text :x="tx(t)" :y="y1 + 18" text-anchor="middle" class="sc-tick">{{ fx(t) }}</text>
    </g>
    <text v-if="xLabel" :x="(x0 + x1) / 2" :y="height - 6" text-anchor="middle" class="sc-axis">{{ xLabel }}</text>
    <text v-if="yLabel" x="0" :y="y0 - 12" class="sc-axis">{{ yLabel }}</text>

    <!-- pairs -->
    <g
      v-for="pr in pairLines"
      :key="`p${pr.a}${pr.b}`"
      class="sc-fade"
      :style="{ opacity: visible(pr.step) ? 1 : 0 }"
    >
      <line
        :x1="pr.ax" :y1="pr.ay" :x2="pr.bx" :y2="pr.by"
        stroke="var(--viz-ink)" stroke-width="1.25"
        :stroke-dasharray="pr.dashed ? '3 3' : undefined"
      />
      <text
        v-if="pr.label"
        :x="pr.mx + (pr.dx ?? 8)"
        :y="pr.my + (pr.dy ?? 0)"
        :text-anchor="pr.anchor ?? 'start'"
        dominant-baseline="central"
        class="sc-pair"
      >{{ pr.label }}</text>
    </g>

    <!-- points -->
    <g
      v-for="m in marks"
      :key="m.id"
      class="sc-fade"
      :style="{ opacity: visible(m.step) ? (strong(m.id) ? 1 : 0.28) : 0 }"
    >
      <template v-if="!m.above">
        <circle :cx="m.cx" :cy="m.cy" r="6.5" fill="white" />
        <circle
          :cx="m.cx" :cy="m.cy" r="5"
          :fill="m.hollow ? 'white' : toneVar[m.tone || 'gray']"
          :stroke="toneVar[m.tone || 'gray']"
          :stroke-width="m.hollow ? 1.75 : 0"
        />
      </template>
      <path
        v-else
        :transform="`translate(${m.cx}, ${y0 + 2})`"
        d="M-6,5 L0,-5 L6,5 Z"
        :fill="toneVar[m.tone || 'gray']"
      />
      <text
        v-if="m.label"
        class="sc-label sc-fade"
        :style="{ opacity: visible(m.labelStep) ? 1 : 0 }"
        :x="m.cx + (m.dx ?? 10)"
        :y="(m.above ? y0 + 2 : m.cy) + (m.dy ?? 0)"
        :text-anchor="m.anchor ?? 'start'"
        dominant-baseline="central"
      >{{ m.label }}<tspan v-if="m.sub" class="sc-sub" dx="5">{{ m.sub }}</tspan></text>
    </g>
  </svg>
</template>

<style scoped>
.ch2-scatter {
  display: block;
  max-width: 100%;
  height: auto;
  overflow: visible;
  font-family: var(--deck-font-sans);
}

.sc-fade {
  transition: opacity var(--dur-step) var(--ease-standard);
}

.sc-tick {
  font-size: 13px;
  fill: var(--viz-text-muted);
  font-variant-numeric: tabular-nums;
}

.sc-axis {
  font-size: 14px;
  fill: var(--viz-text-muted);
}

.sc-label {
  font-size: 15px;
  font-weight: 600;
  fill: var(--viz-text);
}

.sc-sub {
  font-size: 13px;
  font-weight: 400;
  fill: var(--viz-text-muted);
}

.sc-pair {
  font-size: 14px;
  fill: var(--viz-text);
  font-variant-numeric: tabular-nums;
}
</style>
