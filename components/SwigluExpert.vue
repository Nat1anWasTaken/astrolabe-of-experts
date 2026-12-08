<script setup lang="ts">
/**
 * One SwiGLU expert as a computation graph, with a movable pause node.
 *
 * Everything left of the pause has to run for all 32 experts (coloured);
 * the rest runs only for the Top-4 that get picked (grey). Moving `node`
 * slides the pause line and recolours the ops, which is the trade-off the
 * whole of Ch3–Ch4 is about: earlier = cheaper, later = more information.
 *
 *   <SwigluExpert node="down" />                          AoE (low-rank gate)
 *   <SwigluExpert :node="['gate','up','act','inter','out'][$clicks]" :low-rank="false" />
 *   <SwigluExpert node="act" mod="norm" />                R2-N
 *   <SwigluExpert node="down" mod="lowrank-up" />         R2-L
 *   <SwigluExpert node="inter" mod="uoe" :low-rank="false" />   R2-U (UoE)
 */
import { computed, useId } from 'vue'

type NodeId = 'down' | 'gate' | 'up' | 'act' | 'inter' | 'out'
type Op = 'A' | 'B' | 'Wg' | 'Wup' | 'silu' | 'mul' | 'Wdown'

const props = withDefaults(defineProps<{
  node?: NodeId | null
  /** Gate as Aₑ·Bₑ (AoE). false = full-rank W_g. */
  lowRank?: boolean
  mod?: 'norm' | 'lowrank-up' | 'uoe' | null
  tone?: 'orange' | 'blue'
  /** Show the share of one expert's FLOPs that every expert pays */
  showCost?: boolean
  /** Hide the "all 32 / only Top-4" labels by the pause line */
  bare?: boolean
  width?: number
  vt?: string
}>(), {
  node: 'down',
  lowRank: true,
  mod: null,
  tone: 'orange',
  showCost: false,
  bare: false,
  width: 800,
  vt: undefined,
})

const uid = useId()
const arrowId = `sw-arrow-${uid}`

const NODES: Record<NodeId, { x: number, y: number }> = {
  down: { x: 186, y: 96 },
  gate: { x: 300, y: 96 },
  up: { x: 300, y: 214 },
  act: { x: 426, y: 96 },
  inter: { x: 516, y: 155 },
  out: { x: 712, y: 155 },
}

const accent = computed(() => (props.tone === 'orange' ? 'var(--viz-orange)' : 'var(--viz-blue)'))
const accentSoft = computed(() => (props.tone === 'orange' ? 'var(--viz-orange-soft)' : 'var(--viz-blue-soft)'))

const lowRankGate = computed(() => props.lowRank && props.mod !== 'uoe')
const upFromC = computed(() => props.mod === 'lowrank-up')
const isUoe = computed(() => props.mod === 'uoe')

const litOps = computed<Set<Op>>(() => {
  const gate: Op[] = lowRankGate.value ? ['A', 'B'] : ['Wg']
  const up: Op[] = upFromC.value ? ['A', 'Wup'] : ['Wup']
  const need: Record<NodeId, Op[]> = {
    down: ['A'],
    gate,
    up,
    act: [...gate, 'silu'],
    inter: [...gate, 'silu', ...up, 'mul'],
    out: [...gate, 'silu', ...up, 'mul', 'Wdown'],
  }
  return new Set(props.node ? need[props.node] : [])
})

function opFill(op: Op) {
  if (!litOps.value.has(op) || isUoe.value)
    return 'white'
  return accentSoft.value
}

function opStroke(op: Op) {
  return litOps.value.has(op) ? accent.value : 'var(--viz-faint)'
}

function opText(op: Op) {
  return litOps.value.has(op) ? 'sw-op' : 'sw-op off'
}

// FLOPs per token for one expert (d = 768, f = 512, r = 128; R2-L f = 832)
const cost = computed(() => {
  const d = 768
  const f = upFromC.value ? 832 : 512
  const r = 128
  const sizes: Record<Op, number> = {
    A: lowRankGate.value ? d * r : 0,
    B: lowRankGate.value ? r * f : 0,
    Wg: lowRankGate.value ? 0 : d * f,
    Wup: upFromC.value ? r * f : d * f,
    silu: 0,
    mul: 0,
    Wdown: f * d,
  }
  const total = Object.values(sizes).reduce((a, b) => a + b, 0)
  let paid = 0
  for (const op of litOps.value) paid += sizes[op]
  if (isUoe.value)
    paid = (16 / 512) * (sizes.Wg + sizes.Wup)
  return paid / total
})

const pause = computed(() => (props.node ? NODES[props.node] : null))

const wupBox = computed(() => (upFromC.value
  ? { x: 212, w: 60 }
  : { x: 100, w: 172 }))
</script>

<template>
  <svg
    class="swiglu"
    viewBox="0 0 800 300"
    :width="width"
    :style="vt ? { viewTransitionName: vt } : undefined"
    role="img"
    aria-label="SwiGLU expert"
  >
    <defs>
      <marker :id="arrowId" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M0,0 L10,5 L0,10 Z" fill="var(--viz-ink)" />
      </marker>
    </defs>

    <!-- pause line -->
    <g v-if="pause" class="sw-move" :style="{ transform: `translateX(${pause.x}px)` }">
      <line x1="0" x2="0" y1="40" y2="262" :stroke="accent" stroke-width="1.5" stroke-dasharray="4 4" />
      <text v-if="!bare" x="-10" y="34" text-anchor="end" class="sw-side">32 位都要算</text>
      <text v-if="!bare" x="10" y="34" class="sw-side">只有 Top-4 算</text>
    </g>

    <!-- input -->
    <rect x="24" y="119" width="18" height="72" rx="4" fill="white" stroke="var(--viz-ink)" stroke-width="1.5" />
    <text x="33" y="214" text-anchor="middle" class="sw-sym">x</text>
    <path d="M46,155 L72,155 L72,96 L94,96" class="sw-edge" fill="none" :marker-end="`url(#${arrowId})`" />
    <path
      d="M72,155 L72,214 L94,214"
      class="sw-edge sw-fade"
      :style="{ opacity: upFromC ? 0.12 : 1 }"
      fill="none"
      :marker-end="`url(#${arrowId})`"
    />

    <!-- gate branch: low-rank Aₑ · Bₑ -->
    <g class="sw-fade" :style="{ opacity: lowRankGate ? 1 : 0 }">
      <rect x="100" y="74" width="60" height="44" rx="8" class="sw-box" :style="{ fill: opFill('A'), stroke: opStroke('A') }" />
      <text x="130" y="94" text-anchor="middle" :class="opText('A')">Aₑ</text>
      <text x="130" y="111" text-anchor="middle" class="sw-dim">768→128</text>
      <path d="M160,96 L176,96" class="sw-edge" fill="none" />
      <path d="M196,96 L208,96" class="sw-edge" fill="none" :marker-end="`url(#${arrowId})`" />
      <rect x="212" y="74" width="60" height="44" rx="8" class="sw-box" :style="{ fill: opFill('B'), stroke: opStroke('B') }" />
      <text x="242" y="94" text-anchor="middle" :class="opText('B')">Bₑ</text>
      <text x="242" y="111" text-anchor="middle" class="sw-dim">128→{{ upFromC ? 832 : 512 }}</text>
      <circle cx="186" cy="96" r="6" fill="white" stroke="var(--viz-ink)" stroke-width="1.5" />
      <text x="186" y="134" text-anchor="middle" class="sw-node">down</text>
    </g>

    <!-- gate branch: full-rank W_g -->
    <g class="sw-fade" :style="{ opacity: lowRankGate ? 0 : 1 }">
      <rect x="100" y="74" width="172" height="44" rx="8" class="sw-box" :style="{ fill: opFill('Wg'), stroke: opStroke('Wg') }" />
      <rect v-if="isUoe" x="100" y="74" width="172" height="9" rx="4" :fill="accent" class="sw-fade" :style="{ opacity: litOps.has('Wg') ? 1 : 0 }" />
      <text x="186" y="96" text-anchor="middle" :class="opText('Wg')">W<tspan class="sw-sub" dy="4">g</tspan></text>
      <text x="186" y="112" text-anchor="middle" class="sw-dim">768→512</text>
    </g>

    <path d="M272,96 L292,96" class="sw-edge" fill="none" />
    <path d="M308,96 L322,96" class="sw-edge" fill="none" :marker-end="`url(#${arrowId})`" />

    <!-- SiLU -->
    <rect x="326" y="74" width="72" height="44" rx="8" class="sw-box" :style="{ fill: opFill('silu'), stroke: opStroke('silu') }" />
    <rect v-if="isUoe" x="326" y="74" width="72" height="9" rx="4" :fill="accent" class="sw-fade" :style="{ opacity: litOps.has('silu') ? 1 : 0 }" />
    <text x="362" y="101" text-anchor="middle" :class="opText('silu')">SiLU</text>
    <path d="M398,96 L418,96" class="sw-edge" fill="none" />
    <path d="M434,96 L470,96 L470,133" class="sw-edge" fill="none" :marker-end="`url(#${arrowId})`" />

    <!-- up branch -->
    <rect
      y="192" height="44" rx="8"
      class="sw-box sw-geo"
      :style="{ x: `${wupBox.x}px`, width: `${wupBox.w}px`, fill: opFill('Wup'), stroke: opStroke('Wup') }"
    />
    <rect
      v-if="isUoe"
      x="100" y="192" width="172" height="9" rx="4" :fill="accent"
      class="sw-fade" :style="{ opacity: litOps.has('Wup') ? 1 : 0 }"
    />
    <g class="sw-move" :style="{ transform: `translateX(${wupBox.x + wupBox.w / 2}px)` }">
      <text x="0" y="214" text-anchor="middle" :class="opText('Wup')">
        <template v-if="upFromC">U′<tspan class="sw-sub" dy="4">e</tspan></template>
        <template v-else>W<tspan class="sw-sub" dy="4">up</tspan></template>
      </text>
      <text x="0" y="231" text-anchor="middle" class="sw-dim">{{ upFromC ? '128→832' : '768→512' }}</text>
    </g>
    <path
      d="M186,102 L186,176 L206,176 L206,190"
      class="sw-edge sw-fade"
      :style="{ opacity: upFromC ? 1 : 0 }"
      fill="none"
      :marker-end="`url(#${arrowId})`"
    />
    <path d="M272,214 L292,214" class="sw-edge" fill="none" />
    <path d="M308,214 L470,214 L470,177" class="sw-edge" fill="none" :marker-end="`url(#${arrowId})`" />

    <!-- gate / up / act nodes -->
    <circle cx="300" cy="96" r="6" fill="white" stroke="var(--viz-ink)" stroke-width="1.5" />
    <text x="300" y="134" text-anchor="middle" class="sw-node">gate</text>
    <circle cx="300" cy="214" r="6" fill="white" stroke="var(--viz-ink)" stroke-width="1.5" />
    <text x="300" y="252" text-anchor="middle" class="sw-node">up</text>
    <circle cx="426" cy="96" r="6" fill="white" stroke="var(--viz-ink)" stroke-width="1.5" />
    <text x="426" y="134" text-anchor="middle" class="sw-node">act</text>

    <!-- multiply → inter -->
    <circle cx="470" cy="155" r="16" class="sw-box" :style="{ fill: opFill('mul'), stroke: opStroke('mul') }" />
    <text x="470" y="161" text-anchor="middle" :class="opText('mul')">⊙</text>
    <path d="M486,155 L510,155" class="sw-edge" fill="none" />
    <circle cx="516" cy="155" r="6" fill="white" stroke="var(--viz-ink)" stroke-width="1.5" />
    <text x="516" y="186" text-anchor="middle" class="sw-node">inter</text>
    <path d="M522,155 L540,155" class="sw-edge" fill="none" :marker-end="`url(#${arrowId})`" />

    <!-- W_down → out -->
    <rect x="544" y="133" width="136" height="44" rx="8" class="sw-box" :style="{ fill: opFill('Wdown'), stroke: opStroke('Wdown') }" />
    <text x="612" y="155" text-anchor="middle" :class="opText('Wdown')">W<tspan class="sw-sub" dy="4">down</tspan></text>
    <text x="612" y="171" text-anchor="middle" class="sw-dim">{{ upFromC ? 832 : 512 }}→768</text>
    <path d="M680,155 L706,155" class="sw-edge" fill="none" />
    <circle cx="712" cy="155" r="6" fill="white" stroke="var(--viz-ink)" stroke-width="1.5" />
    <text x="712" y="186" text-anchor="middle" class="sw-node">out</text>
    <path d="M718,155 L738,155" class="sw-edge" fill="none" :marker-end="`url(#${arrowId})`" />
    <rect x="744" y="119" width="18" height="72" rx="4" fill="white" stroke="var(--viz-ink)" stroke-width="1.5" />
    <text x="753" y="214" text-anchor="middle" class="sw-sym">Eₑ(x)</text>

    <!-- probe at the pause node -->
    <g v-if="pause" class="sw-move" :style="{ transform: `translate(${pause.x}px, ${pause.y}px)` }">
      <circle r="11" fill="none" :stroke="accent" stroke-width="2.5" />
    </g>

    <!-- R2-N: per-expert normalisation of the score -->
    <g v-if="pause" class="sw-move sw-fade" :style="{ transform: `translateX(${pause.x}px)`, opacity: mod === 'norm' ? 1 : 0 }">
      <rect x="-74" y="272" width="148" height="26" rx="13" fill="white" :stroke="accent" stroke-width="1.5" />
      <text x="0" y="290" text-anchor="middle" class="sw-tag">(‖·‖ − μₑ) / σₑ</text>
    </g>

    <!-- UoE: the 16-dim slices of all 32 experts sum to a virtual shared expert -->
    <g class="sw-fade" :style="{ opacity: isUoe ? 1 : 0 }">
      <text x="186" y="64" text-anchor="middle" class="sw-tag">前 16 維 × 32 位</text>
      <text x="612" y="252" text-anchor="middle" class="sw-tag">32 × 16 維 → 虛擬共享專家</text>
    </g>

    <text v-if="showCost && pause" x="800" y="296" text-anchor="end" class="sw-cost">
      每位專家先付 {{ Math.round(cost * 100) }}% 的計算
    </text>
  </svg>
</template>

<style scoped>
.swiglu {
  display: block;
  max-width: 100%;
  height: auto;
  overflow: visible;
  font-family: var(--deck-font-sans);
}

.sw-move {
  transition: transform var(--dur-morph) var(--ease-standard), opacity var(--dur-step) var(--ease-standard);
}

.sw-fade {
  transition: opacity var(--dur-step) var(--ease-standard);
}

.sw-geo {
  transition: x var(--dur-morph) var(--ease-standard), width var(--dur-morph) var(--ease-standard), fill var(--dur-step), stroke var(--dur-step);
}

.sw-box {
  stroke-width: 1.5;
  transition: fill var(--dur-step) var(--ease-standard), stroke var(--dur-step) var(--ease-standard);
}

.sw-edge {
  stroke: var(--viz-ink);
  stroke-width: 1.5;
}

.sw-op {
  font-size: 17px;
  font-weight: 600;
  fill: var(--viz-text);
  transition: fill var(--dur-step);
}

.sw-op.off {
  fill: var(--viz-gray);
}

.sw-sub {
  font-size: 12px;
}

.sw-dim {
  font-family: var(--slidev-code-font-family);
  font-size: 11px;
  fill: var(--viz-text-muted);
}

.sw-node {
  font-family: var(--slidev-code-font-family);
  font-size: 14px;
  fill: var(--viz-text);
  paint-order: stroke;
  stroke: white;
  stroke-width: 6px;
  stroke-linejoin: round;
}

.sw-sym {
  font-size: 15px;
  font-style: italic;
  fill: var(--viz-text);
}

.sw-side {
  font-size: 13px;
  fill: var(--viz-text-muted);
}

.sw-tag {
  font-size: 14px;
  fill: var(--viz-text);
}

.sw-cost {
  font-size: 14px;
  fill: var(--viz-text-muted);
}
</style>
