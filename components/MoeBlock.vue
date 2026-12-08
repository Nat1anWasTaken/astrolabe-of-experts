<script setup lang="ts">
/**
 * One MoE layer, drawn as a dataflow: token → scoring → Top-4 selection →
 * 32 routed experts + 1 shared expert → combine → output, with the balancing
 * loop underneath and the learning signal on top.
 *
 * The five knobs from Ch1 are regions of this one picture:
 *   scoring | selection | combine | balance | signal
 *
 *   <MoeBlock />                                   whole layer
 *   <MoeBlock :focus="['scoring']" />              one knob lit, rest recede
 *   <MoeBlock variant="b0" />                      Aux loss feeds the router
 *   <MoeBlock variant="b1" />                      bias feeds only the selection
 *   <MoeBlock variant="aoe" />                     no router; experts score themselves
 *
 * Changing `variant` or `focus` animates in place (paths, colours, opacity).
 */
import { computed, useId } from 'vue'

type Knob = 'scoring' | 'selection' | 'combine' | 'balance' | 'signal'

const props = withDefaults(defineProps<{
  focus?: Knob[]
  variant?: 'b1' | 'b0' | 'aoe'
  /** Override knob names */
  labels?: Partial<Record<Knob, string>>
  /** Hide knob names (when the slide names them elsewhere) */
  bare?: boolean
  /** Draw only the forward dataflow: hide the balancing loop and the learning signal */
  dataflowOnly?: boolean
  width?: number
  vt?: string
}>(), {
  focus: () => [],
  variant: 'b1',
  labels: () => ({}),
  bare: false,
  dataflowOnly: false,
  width: 880,
  vt: undefined,
})

const uid = useId()
const arrowId = `moe-arrow-${uid}`
const arrowSoftId = `moe-arrow-soft-${uid}`

const knobLabel = computed<Record<Knob, string>>(() => ({
  scoring: 'Scoring',
  selection: 'Selection',
  combine: 'Combine',
  balance: 'Balancing',
  signal: 'Learning signal',
  ...props.labels,
}))

const SELECTED = [5, 13, 22, 28]

function jitter(i: number) {
  const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453
  return s - Math.floor(s)
}

const scores = Array.from({ length: 32 }, (_, i) => {
  const k = SELECTED.indexOf(i)
  return k >= 0 ? 70 - k * 3 : 10 + 40 * jitter(i)
})

const batchLoad = Array.from({ length: 32 }, (_, i) => 12 + 14 * jitter(i + 40))

const cells = Array.from({ length: 32 }, (_, i) => ({
  i,
  x: 476 + (i % 8) * 28,
  y: 117 + Math.floor(i / 8) * 28,
  on: SELECTED.includes(i),
}))

const isAoe = computed(() => props.variant === 'aoe')
const accent = computed(() => (isAoe.value ? 'var(--viz-orange)' : 'var(--viz-blue)'))

const signalPath = computed(() => isAoe.value
  ? 'M847,128 L847,72 L664,72 L664,113'
  : 'M847,128 L847,72 L214,72 L214,128')

const signalText = computed(() => (isAoe.value ? '∂L/∂Aₑ' : '∂L/∂Wᵣ'))
const signalX = computed(() => (isAoe.value ? 756 : 530))

const balancePath = computed(() => props.variant === 'b1'
  ? 'M470,336 L348,336 L348,212'
  : 'M470,336 L168,336 L168,212')

const balanceText = computed(() => ({
  b1: 'bias：只改「選誰」',
  b0: 'Aux loss：梯度進 router',
  aoe: 'Aux loss',
}[props.variant]))

const balanceX = computed(() => (props.variant === 'b1' ? 409 : 319))

const regions: Record<Knob, { x: number, y: number, w: number, h: number }> = {
  scoring: { x: 94, y: 94, w: 148, h: 124 },
  selection: { x: 256, y: 94, w: 184, h: 124 },
  combine: { x: 726, y: 94, w: 88, h: 124 },
  balance: { x: 150, y: 300, w: 600, h: 90 },
  signal: { x: 150, y: 40, w: 718, h: 60 },
}

function lit(k: Knob) {
  return props.focus.length === 0 || props.focus.includes(k)
}

const expertsLit = computed(() => props.focus.length === 0
  || props.focus.includes('selection') || props.focus.includes('combine'))
</script>

<template>
  <svg
    class="moe"
    viewBox="0 0 880 400"
    :width="width"
    :style="vt ? { viewTransitionName: vt } : undefined"
    role="img"
    aria-label="MoE layer"
  >
    <defs>
      <marker :id="arrowId" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M0,0 L10,5 L0,10 Z" fill="var(--viz-ink)" />
      </marker>
      <marker :id="arrowSoftId" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M0,0 L10,5 L0,10 Z" fill="var(--viz-text-muted)" />
      </marker>
    </defs>

    <!-- focus regions -->
    <rect
      v-for="(r, k) in regions"
      :key="`reg-${k}`"
      class="moe-fade"
      :x="r.x" :y="r.y" :width="r.w" :height="r.h" rx="14"
      fill="var(--viz-blue-soft)"
      :style="{ opacity: focus.includes(k as Knob) ? 1 : 0 }"
    />

    <!-- token in -->
    <g class="moe-fade" :style="{ opacity: focus.length ? 0.45 : 1 }">
      <rect x="28" y="134" width="18" height="72" rx="4" fill="white" stroke="var(--viz-ink)" stroke-width="1.5" />
      <line v-for="n in 5" :key="`xi${n}`" x1="28" x2="46" :y1="134 + n * 12" :y2="134 + n * 12" stroke="var(--viz-faint)" />
      <text x="37" y="230" text-anchor="middle" class="moe-sym">xₜ</text>
      <path d="M52,170 L100,170" stroke="var(--viz-ink)" stroke-width="1.5" fill="none" :marker-end="`url(#${arrowId})`" />
    </g>

    <!-- scoring: router (or the experts scoring themselves) -->
    <g class="moe-fade" :style="{ opacity: lit('scoring') ? 1 : 0.3 }">
      <rect
        x="106" y="134" width="124" height="72" rx="12"
        fill="white"
        stroke="var(--viz-ink)"
        stroke-width="1.5"
        class="moe-dash"
        :stroke-dasharray="isAoe ? '5 4' : '0'"
      />
      <g class="moe-fade" :style="{ opacity: isAoe ? 0 : 1 }">
        <text x="168" y="166" text-anchor="middle" class="moe-box">Router</text>
        <text x="168" y="189" text-anchor="middle" class="moe-mono">Wᵣ x</text>
      </g>
      <g class="moe-fade" :style="{ opacity: isAoe ? 1 : 0 }">
        <text x="168" y="166" text-anchor="middle" class="moe-box">‖x Aₑ‖</text>
        <text x="168" y="189" text-anchor="middle" class="moe-note">專家自評</text>
      </g>
      <text v-if="!bare" x="168" y="114" text-anchor="middle" class="moe-knob">{{ knobLabel.scoring }}</text>
      <path d="M234,170 L262,170" stroke="var(--viz-ink)" stroke-width="1.5" fill="none" :marker-end="`url(#${arrowId})`" />
    </g>

    <!-- selection: 32 scores, Top-4 kept -->
    <g class="moe-fade" :style="{ opacity: lit('selection') ? 1 : 0.3 }">
      <rect
        v-for="(s, i) in scores"
        :key="`s${i}`"
        :x="268 + i * 5" :y="206 - s" width="3" :height="s" rx="1"
        class="moe-fill"
        :style="{ fill: SELECTED.includes(i) ? accent : 'var(--viz-faint)' }"
      />
      <line x1="264" x2="432" y1="150" y2="150" stroke="var(--viz-text-muted)" stroke-width="1" stroke-dasharray="3 3" />
      <text x="436" y="154" class="moe-note">Top-4</text>
      <text v-if="!bare" x="348" y="114" text-anchor="middle" class="moe-knob">{{ knobLabel.selection }}</text>
      <path d="M440,170 L468,170" stroke="var(--viz-ink)" stroke-width="1.5" fill="none" :marker-end="`url(#${arrowId})`" />
    </g>

    <!-- experts -->
    <g class="moe-fade" :style="{ opacity: expertsLit ? 1 : 0.45 }">
      <rect
        v-for="c in cells"
        :key="`e${c.i}`"
        :x="c.x" :y="c.y" width="22" height="22" rx="4"
        class="moe-fill"
        :style="{ fill: c.on ? accent : 'white' }"
        :stroke="c.on ? 'none' : 'var(--viz-faint)'"
      />
      <text x="585" y="108" text-anchor="middle" class="moe-note">32 位路由專家</text>
      <rect x="476" y="234" width="218" height="26" rx="6" fill="var(--viz-band)" stroke="var(--viz-ink)" stroke-width="1" />
      <text x="585" y="251" text-anchor="middle" class="moe-note ink">共享專家（每個 token 都走）</text>
    </g>

    <!-- combine -->
    <g class="moe-fade" :style="{ opacity: lit('combine') ? 1 : 0.3 }">
      <path
        v-for="(row, k) in [128, 156, 184, 212]"
        :key="`c${k}`"
        :d="`M700,${row} L752,170`"
        class="moe-stroke"
        :style="{ stroke: accent }"
        stroke-width="1.5"
        fill="none"
      />
      <path d="M700,247 L752,176" stroke="var(--viz-ink)" stroke-width="1.5" fill="none" />
      <circle cx="770" cy="170" r="18" fill="white" stroke="var(--viz-ink)" stroke-width="1.5" />
      <text x="770" y="176" text-anchor="middle" class="moe-box">Σ</text>
      <text v-if="!bare" x="770" y="114" text-anchor="middle" class="moe-knob">{{ knobLabel.combine }}</text>
      <path d="M792,170 L832,170" stroke="var(--viz-ink)" stroke-width="1.5" fill="none" :marker-end="`url(#${arrowId})`" />
    </g>

    <!-- token out -->
    <g class="moe-fade" :style="{ opacity: focus.length ? 0.45 : 1 }">
      <rect x="838" y="134" width="18" height="72" rx="4" fill="white" stroke="var(--viz-ink)" stroke-width="1.5" />
      <line v-for="n in 5" :key="`yi${n}`" x1="838" x2="856" :y1="134 + n * 12" :y2="134 + n * 12" stroke="var(--viz-faint)" />
      <text x="847" y="230" text-anchor="middle" class="moe-sym">yₜ</text>
    </g>

    <!-- balancing loop -->
    <g class="moe-fade" :style="{ opacity: dataflowOnly ? 0 : lit('balance') ? 1 : 0.3 }">
      <rect
        v-for="(l, i) in batchLoad"
        :key="`b${i}`"
        :x="476 + i * 6.8 + 1" :y="352 - l" width="4.8" :height="l" rx="1"
        fill="var(--viz-gray)"
      />
      <line x1="476" x2="694" y1="352" y2="352" stroke="var(--viz-faint)" />
      <text x="700" y="346" class="moe-note">batch 內負載</text>
      <path
        class="moe-path"
        :style="{ d: `path('${balancePath}')` }"
        stroke="var(--viz-text-muted)" stroke-width="1.5" fill="none"
        :marker-end="`url(#${arrowSoftId})`"
      />
      <g class="moe-move" :style="{ transform: `translateX(${balanceX}px)` }">
        <text x="0" y="326" text-anchor="middle" class="moe-note">{{ balanceText }}</text>
      </g>
      <text v-if="!bare" x="585" y="380" text-anchor="middle" class="moe-knob">{{ knobLabel.balance }}</text>
    </g>

    <!-- learning signal -->
    <g class="moe-fade" :style="{ opacity: dataflowOnly ? 0 : lit('signal') ? 1 : 0.3 }">
      <path
        class="moe-path"
        :style="{ d: `path('${signalPath}')` }"
        stroke="var(--viz-ink)" stroke-width="1.5" stroke-dasharray="6 4" fill="none"
        :marker-end="`url(#${arrowId})`"
      />
      <g class="moe-move" :style="{ transform: `translateX(${signalX}px)` }">
        <text v-if="!bare" x="0" y="60" text-anchor="middle" class="moe-knob">{{ knobLabel.signal }}</text>
        <text x="0" y="90" text-anchor="middle" class="moe-mono">{{ signalText }}</text>
      </g>
    </g>
  </svg>
</template>

<style scoped>
.moe {
  display: block;
  max-width: 100%;
  height: auto;
  overflow: visible;
  font-family: var(--deck-font-sans);
}

.moe-fade {
  transition: opacity var(--dur-step) var(--ease-standard);
}

.moe-fill {
  transition: fill var(--dur-step) var(--ease-standard);
}

.moe-stroke {
  transition: stroke var(--dur-step) var(--ease-standard);
}

.moe-path {
  transition: d var(--dur-morph) var(--ease-standard);
}

.moe-move {
  transition: transform var(--dur-morph) var(--ease-standard);
}

.moe-box {
  font-size: 18px;
  font-weight: 600;
  fill: var(--viz-text);
}

.moe-knob {
  font-size: 15px;
  font-weight: 600;
  fill: var(--viz-text);
}

.moe-note {
  font-size: 13px;
  fill: var(--viz-text-muted);
}

.moe-note.ink {
  fill: var(--viz-text);
}

.moe-mono {
  font-family: var(--slidev-code-font-family);
  font-size: 14px;
  fill: var(--viz-text-muted);
}

.moe-sym {
  font-size: 17px;
  font-style: italic;
  fill: var(--viz-text);
}
</style>
