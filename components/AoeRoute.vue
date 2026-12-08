<script setup lang="ts">
/**
 * One AoE routing layer, opened up: the pipeline strip on top
 * (Attention → ‖xAₑ‖ → + bias → Top-4 → softmax(n) weights → Σ), one token's
 * 32 expert norms as bars with the selection score n + b as a tick on each,
 * and the batch load per expert underneath.
 *
 * Phases (one prop, everything morphs in place):
 *   norm | bias | combine     build the layer up (illustrative values)
 *   healthy                   step ~1,900, layer 0, all experts in use
 *   lead                      step ~2,850, expert 31 at 17.6 (others 6–15), MaxVio 7
 *   runaway                   step 4,750+, expert 31 at 56–61 (others 2–30);
 *                             bias at most −1.9 (1e-3 × 1,900 steps)
 *   aux                       Aux-loss run, step 4,750: norms 43.6 ± 0.3, no bias,
 *                             eval MaxVio 2.33
 * Norm numbers: R2 Stage 1 seed 0, layer 0 (collapse-check); aux: R2 fix-check.
 */
import { computed, useId } from 'vue'

type Phase = 'norm' | 'bias' | 'combine' | 'healthy' | 'lead' | 'runaway' | 'aux'

const props = withDefaults(defineProps<{ phase?: Phase, width?: number, vt?: string }>(), {
  phase: 'healthy',
  width: 840,
  vt: undefined,
})

const uid = useId()
const arrowId = `ar-arrow-${uid}`
const arrowHotId = `ar-arrow-hot-${uid}`

const E = 32
const LEAD = 31

function jitter(i: number) {
  const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453
  return s - Math.floor(s)
}

const baseNorm = Array.from({ length: E }, (_, i) => (i === LEAD ? 11.5 : 6 + 9 * jitter(i)))
const baseBias = Array.from({ length: E }, (_, i) => (jitter(i + 50) - 0.5) * 3)
const mildLoad = Array.from({ length: E }, (_, i) => 0.8 + 0.4 * jitter(i + 30))

function collapsedLoad(hot: number, top: number) {
  const rest = Array.from({ length: E }, (_, i) => (i === hot ? 0 : 0.85 + 0.3 * jitter(i + 70)))
  const sum = rest.reduce((a, b) => a + b, 0)
  return rest.map((v, i) => (i === hot ? top : (v / sum) * (E - top)))
}

const state = computed(() => {
  switch (props.phase) {
    case 'lead':
      return {
        norm: baseNorm.map((v, i) => (i === LEAD ? 17.6 : v)),
        bias: baseBias.map((v, i) => (i === LEAD ? -0.45 : v)),
        load: collapsedLoad(LEAD, 8),
        yMax: 20,
        maxVio: '7',
        hot: LEAD,
        leadText: '17.6',
      }
    case 'runaway':
      return {
        norm: Array.from({ length: E }, (_, i) => (i === LEAD ? 58.5 : 2 + 28 * jitter(i + 17))),
        bias: baseBias.map((v, i) => (i === LEAD ? -1.9 : v)),
        load: collapsedLoad(LEAD, 8),
        yMax: 64,
        maxVio: '7',
        hot: LEAD,
        leadText: '56–61',
      }
    case 'aux':
      return {
        norm: Array.from({ length: E }, (_, i) => 43.6 + (jitter(i + 90) - 0.5) * 1.06),
        bias: Array.from({ length: E }, () => 0),
        load: collapsedLoad(9, 3.33),
        yMax: 64,
        maxVio: '2.3',
        hot: 9,
        leadText: '',
      }
    default:
      return { norm: baseNorm, bias: baseBias, load: mildLoad, yMax: 20, maxVio: '', hot: LEAD, leadText: '' }
  }
})

const showBias = computed(() => props.phase !== 'norm' && props.phase !== 'aux')
const showSelect = computed(() => props.phase !== 'norm')
const showCombine = computed(() => !['norm', 'bias'].includes(props.phase))

const score = computed(() => state.value.norm.map((n, i) => n + (showBias.value ? state.value.bias[i] : 0)))
const order = computed(() => score.value.map((s, i) => [s, i] as const).sort((a, b) => b[0] - a[0]))
const selected = computed(() => new Set(order.value.slice(0, 4).map(([, i]) => i)))
const threshold = computed(() => (order.value[3][0] + order.value[4][0]) / 2)

// Strip
const lit = computed(() => ({
  attn: false,
  norm: true,
  bias: props.phase !== 'norm' && props.phase !== 'aux',
  top: props.phase !== 'norm',
  comb: showCombine.value,
}))

// Chart geometry
const CL = 150
const SLOT = 20
const BW = 12
const CT = 128
const CB = 288
const LT = 312
const LB = 360
const LOAD_MAX = 8

function cy(v: number) {
  return CB - (Math.max(0, v) / state.value.yMax) * (CB - CT)
}
function bx(i: number) {
  return CL + i * SLOT + (SLOT - BW) / 2
}
function lh(v: number) {
  return (Math.min(v, LOAD_MAX) / LOAD_MAX) * (LB - LT)
}

const gridTicks = computed(() => (state.value.yMax > 30 ? [0, 20, 40, 60] : [0, 10, 20]))
const meanY = LB - lh(1)
const hot = computed(() => props.phase === 'lead')
</script>

<template>
  <svg
    class="ar"
    viewBox="0 0 880 372"
    :width="width"
    :style="vt ? { viewTransitionName: vt } : undefined"
    role="img"
    aria-label="AoE routing layer"
  >
    <defs>
      <marker :id="arrowId" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M0,0 L10,5 L0,10 Z" fill="var(--viz-ink)" />
      </marker>
      <marker :id="arrowHotId" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M0,0 L10,5 L0,10 Z" fill="var(--viz-orange)" />
      </marker>
    </defs>

    <!-- pipeline strip -->
    <g>
      <rect x="10" y="44" width="90" height="36" rx="8" fill="white" stroke="var(--viz-faint)" stroke-dasharray="4 3" />
      <text x="55" y="67" text-anchor="middle" class="ar-muted">Attention</text>
      <path d="M102,62 L126,62" stroke="var(--viz-faint)" stroke-width="1.5" fill="none" :marker-end="`url(#${arrowId})`" />

      <g class="ar-fade" :style="{ opacity: lit.norm ? 1 : 0.3 }">
        <rect x="130" y="44" width="110" height="36" rx="8" fill="white" stroke="var(--viz-ink)" stroke-width="1.5" />
        <text x="185" y="67" text-anchor="middle" class="ar-box">‖xAₑ‖</text>
        <path d="M242,62 L266,62" stroke="var(--viz-ink)" stroke-width="1.5" fill="none" :marker-end="`url(#${arrowId})`" />
      </g>
      <g class="ar-fade" :style="{ opacity: lit.bias ? 1 : 0.25 }">
        <rect x="270" y="44" width="90" height="36" rx="8" fill="white" stroke="var(--viz-ink)" stroke-width="1.5" />
        <text x="315" y="67" text-anchor="middle" class="ar-box">+ bias</text>
      </g>
      <path d="M362,62 L386,62" stroke="var(--viz-ink)" stroke-width="1.5" fill="none" class="ar-fade" :style="{ opacity: lit.top ? 1 : 0.3 }" :marker-end="`url(#${arrowId})`" />
      <g class="ar-fade" :style="{ opacity: lit.top ? 1 : 0.3 }">
        <rect x="390" y="44" width="80" height="36" rx="8" fill="white" stroke="var(--viz-ink)" stroke-width="1.5" />
        <text x="430" y="67" text-anchor="middle" class="ar-box">Top-4</text>
        <path d="M472,62 L496,62" stroke="var(--viz-ink)" stroke-width="1.5" fill="none" :marker-end="`url(#${arrowId})`" />
      </g>
      <g class="ar-fade" :style="{ opacity: lit.comb ? 1 : 0.3 }">
        <rect x="500" y="44" width="140" height="36" rx="8" fill="white" stroke="var(--viz-ink)" stroke-width="1.5" />
        <text x="570" y="67" text-anchor="middle" class="ar-box">softmax(n) 加權</text>
        <path d="M642,62 L660,62" stroke="var(--viz-ink)" stroke-width="1.5" fill="none" :marker-end="`url(#${arrowId})`" />
        <circle cx="680" cy="62" r="16" fill="white" stroke="var(--viz-ink)" stroke-width="1.5" />
        <text x="680" y="68" text-anchor="middle" class="ar-box">Σ</text>
        <path d="M698,62 L724,62" stroke="var(--viz-ink)" stroke-width="1.5" fill="none" :marker-end="`url(#${arrowId})`" />
        <text x="734" y="68" class="ar-sym">yₜ</text>
      </g>

      <!-- learning signal: combine-weight gradient back to the norms -->
      <g class="ar-fade" :style="{ opacity: showCombine ? 1 : 0 }">
        <path
          d="M680,44 L680,18 L185,18 L185,40"
          class="ar-stroke"
          :style="{ stroke: hot ? 'var(--viz-orange)' : 'var(--viz-ink)', strokeWidth: hot ? 2.5 : 1.5 }"
          stroke-dasharray="6 4" fill="none"
          :marker-end="`url(#${hot ? arrowHotId : arrowId})`"
        />
        <text x="432" y="12" text-anchor="middle" class="ar-mono">∂L/∂n</text>
      </g>

      <!-- what feeds each knob -->
      <text x="315" y="102" text-anchor="middle" class="ar-note ar-fade" :style="{ opacity: lit.bias ? 1 : 0 }">依負載每步 ±0.001</text>
      <text x="185" y="102" text-anchor="middle" class="ar-note hot ar-fade" :style="{ opacity: phase === 'aux' ? 1 : 0 }">Aux loss 梯度</text>
    </g>

    <!-- norm axis -->
    <g>
      <g v-for="t in gridTicks" :key="`g${t}-${state.yMax}`">
        <line :x1="CL - 4" :x2="CL + E * SLOT" :y1="cy(t)" :y2="cy(t)" stroke="var(--viz-grid)" />
        <text :x="CL - 10" :y="cy(t)" text-anchor="end" dominant-baseline="central" class="ar-tick">{{ t }}</text>
      </g>
      <text :x="CL - 10" :y="CT - 14" text-anchor="end" class="ar-axis">norm</text>
    </g>

    <!-- bars: norm per expert -->
    <rect
      v-for="(n, i) in state.norm"
      :key="`b${i}`"
      class="ar-bar"
      :x="bx(i)"
      :width="BW"
      rx="2"
      :style="{
        y: `${cy(n)}px`,
        height: `${CB - cy(n)}px`,
        fill: showSelect && selected.has(i) ? 'var(--viz-orange)' : 'var(--viz-faint)',
      }"
    />

    <!-- ticks: n + b, what Top-4 actually compares -->
    <g class="ar-fade" :style="{ opacity: showBias ? 1 : 0 }">
      <template v-for="(n, i) in state.norm" :key="`t${i}`">
        <rect
          class="ar-bar"
          :x="bx(i) + BW / 2 - 0.75"
          width="1.5"
          :style="{ y: `${Math.min(cy(n), cy(n + state.bias[i]))}px`, height: `${Math.abs(cy(n) - cy(n + state.bias[i]))}px` }"
          fill="var(--viz-ink)"
        />
        <rect
          class="ar-bar"
          :x="bx(i) - 3"
          :width="BW + 6"
          height="2.5"
          :style="{ y: `${cy(n + state.bias[i]) - 1.25}px` }"
          fill="var(--viz-ink)"
        />
      </template>
    </g>

    <!-- Top-4 cut -->
    <g class="ar-fade" :style="{ opacity: showSelect ? 1 : 0 }">
      <g class="ar-move" :style="{ transform: `translateY(${cy(threshold)}px)` }">
        <line :x1="CL - 4" :x2="CL + E * SLOT + 4" y1="0" y2="0" stroke="var(--viz-text-muted)" stroke-dasharray="3 3" />
        <text :x="CL + E * SLOT + 8" y="0" dominant-baseline="central" class="ar-note">Top-4</text>
      </g>
    </g>

    <!-- leader annotations -->
    <text
      :x="bx(LEAD) + BW / 2" :y="cy(state.norm[LEAD]) - 10" text-anchor="middle"
      class="ar-val ar-fade" :style="{ opacity: state.leadText ? 1 : 0 }"
    >{{ state.leadText }}</text>
    <text
      :x="bx(LEAD) - 8" :y="cy(state.norm[LEAD] + state.bias[LEAD]) + 14" text-anchor="end"
      class="ar-note ink ar-fade" :style="{ opacity: phase === 'runaway' ? 1 : 0 }"
    >bias −1.9</text>

    <!-- load per expert -->
    <g class="ar-fade" :style="{ opacity: showSelect ? 1 : 0 }">
      <text :x="CL - 10" :y="(LT + LB) / 2" text-anchor="end" dominant-baseline="central" class="ar-axis">負載</text>
      <line :x1="CL - 4" :x2="CL + E * SLOT + 4" :y1="LB" :y2="LB" stroke="var(--viz-faint)" />
      <rect
        v-for="(l, i) in state.load"
        :key="`l${i}`"
        class="ar-bar"
        :x="bx(i)"
        :width="BW"
        rx="1.5"
        :style="{ y: `${LB - lh(l)}px`, height: `${lh(l)}px` }"
        fill="var(--viz-gray)"
      />
      <line :x1="CL - 4" :x2="CL + E * SLOT + 4" :y1="meanY" :y2="meanY" stroke="var(--viz-ink)" stroke-width="1" />
      <text :x="CL + E * SLOT + 8" :y="meanY" dominant-baseline="central" class="ar-note">平均</text>
      <text :x="bx(state.hot) + BW + 6" :y="LB - lh(state.load[state.hot]) + 2" dominant-baseline="central" class="ar-val ar-fade" :style="{ opacity: state.maxVio ? 1 : 0 }">MaxVio {{ state.maxVio }}</text>
    </g>
  </svg>
</template>

<style scoped>
.ar {
  display: block;
  max-width: 100%;
  height: auto;
  overflow: visible;
  font-family: var(--deck-font-sans);
}
.ar-fade { transition: opacity var(--dur-step) var(--ease-standard); }
.ar-bar {
  transition:
    y var(--dur-morph) var(--ease-standard),
    height var(--dur-morph) var(--ease-standard),
    fill var(--dur-step) var(--ease-standard);
}
.ar-move { transition: transform var(--dur-morph) var(--ease-standard); }
.ar-stroke { transition: stroke var(--dur-step) var(--ease-standard), stroke-width var(--dur-step) var(--ease-standard); }
.ar-box { font-size: 16px; font-weight: 600; fill: var(--viz-text); }
.ar-muted { font-size: 14px; fill: var(--viz-text-muted); }
.ar-sym { font-size: 17px; font-style: italic; fill: var(--viz-text); }
.ar-mono { font-family: var(--slidev-code-font-family); font-size: 14px; fill: var(--viz-text-muted); }
.ar-note { font-size: 13px; fill: var(--viz-text-muted); }
.ar-note.ink { fill: var(--viz-text); }
.ar-note.hot { fill: var(--viz-orange); font-weight: 600; }
.ar-tick { font-size: 13px; fill: var(--viz-text-muted); font-variant-numeric: tabular-nums; }
.ar-axis { font-size: 13px; fill: var(--viz-text-muted); }
.ar-val { font-size: 15px; font-weight: 600; fill: var(--viz-text); font-variant-numeric: tabular-nums; }
</style>
