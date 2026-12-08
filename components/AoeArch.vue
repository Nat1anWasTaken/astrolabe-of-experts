<script setup lang="ts">
/**
 * One AoE transformer block, left to right: xₜ → Attention (+ residual) →
 * 32 routed experts, each scoring itself with ‖xAₑ‖ and carrying its own bias
 * bₑ in front of the Top-4 gate → selected experts finish → weighted sum with
 * the shared expert → residual → next block (× 12 at S scale).
 * Rows shown: experts 1–4, ⋮, 31–32; selected ones are orange.
 *
 * mode
 *   plain    the architecture
 *   utility  R2-H: one backward pass gives g at the layer output; every expert
 *            (selected or not) gets an estimated utility uₑ, compared with its norm
 *   check    consistency check: actually swap an expert (4 → 3) and rerun the
 *            rest of the network for the true loss change
 */
import { computed, useId } from 'vue'

const props = withDefaults(defineProps<{ width?: number, vt?: string, mode?: 'plain' | 'utility' | 'check' }>(), {
  width: 860,
  vt: undefined,
  mode: 'plain',
})

const uid = useId()
const arrowId = `aa-arrow-${uid}`
const arrowHotId = `aa-arrow-hot-${uid}`

const rows: { id: string, sub: string, y: number }[] = [
  { id: '1', sub: '₁', y: 52 },
  { id: '2', sub: '₂', y: 94 },
  { id: '3', sub: '₃', y: 136 },
  { id: '4', sub: '₄', y: 178 },
  { id: '…', sub: '', y: 220 },
  { id: '31', sub: '₃₁', y: 262 },
  { id: '32', sub: '₃₂', y: 304 },
]
const SHARED_Y = 352
const MID = 200
const SUM_X = 690

const util = computed(() => props.mode !== 'plain')
const check = computed(() => props.mode === 'check')
const selected = computed(() => new Set(check.value ? ['2', '3', '31'] : ['2', '4', '31']))
const OUT_X = computed(() => (util.value ? 608 : 552))
</script>

<template>
  <svg
    class="aa"
    viewBox="0 0 900 400"
    :width="width"
    :style="vt ? { viewTransitionName: vt } : undefined"
    role="img"
    aria-label="AoE transformer block"
  >
    <defs>
      <marker :id="arrowId" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M0,0 L10,5 L0,10 Z" fill="var(--viz-ink)" />
      </marker>
      <marker :id="arrowHotId" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M0,0 L10,5 L0,10 Z" fill="var(--viz-orange)" />
      </marker>
    </defs>

    <!-- input -->
    <text x="14" :y="MID + 6" class="aa-sym">xₜ</text>
    <path :d="`M34,${MID} L58,${MID}`" class="aa-line" :marker-end="`url(#${arrowId})`" />

    <!-- attention + residual -->
    <rect x="62" :y="MID - 30" width="96" height="60" rx="10" fill="var(--viz-band)" stroke="var(--viz-ink)" stroke-width="1.5" />
    <text x="110" :y="MID + 6" text-anchor="middle" class="aa-box">Attention</text>
    <path :d="`M158,${MID} L174,${MID}`" class="aa-line" :marker-end="`url(#${arrowId})`" />
    <path :d="`M44,${MID} L44,16 L186,16 L186,${MID - 16}`" class="aa-res" :marker-end="`url(#${arrowId})`" />
    <circle cx="186" :cy="MID" r="11" fill="white" stroke="var(--viz-ink)" stroke-width="1.5" />
    <text x="186" :y="MID + 5" text-anchor="middle" class="aa-op">+</text>

    <!-- fan-out bus -->
    <path :d="`M197,${MID} L212,${MID}`" class="aa-line" />
    <line x1="212" x2="212" :y1="rows[0].y" :y2="SHARED_Y" stroke="var(--viz-ink)" stroke-width="1.5" />

    <!-- routed experts -->
    <template v-for="r in rows" :key="r.id">
      <text v-if="r.id === '…'" x="262" :y="r.y + 6" text-anchor="middle" class="aa-dots">⋮</text>
      <template v-else>
        <path :d="`M212,${r.y} L226,${r.y}`" class="aa-line" :marker-end="`url(#${arrowId})`" />
        <rect
          x="230" :y="r.y - 15" width="72" height="30" rx="6"
          class="aa-fill"
          :style="{ fill: util ? 'var(--viz-orange-soft)' : 'white' }"
          stroke="var(--viz-ink)" stroke-width="1.2"
        />
        <text x="266" :y="r.y + 5" text-anchor="middle" class="aa-score">‖xA{{ r.sub }}‖</text>
        <path :d="`M302,${r.y} L316,${r.y}`" class="aa-line" :marker-end="`url(#${arrowId})`" />
        <circle cx="334" :cy="r.y" r="15" fill="var(--viz-blue-soft)" stroke="var(--viz-blue)" stroke-width="1.5" />
        <text x="334" :y="r.y + 5" text-anchor="middle" class="aa-bias">b{{ r.sub }}</text>
        <path :d="`M349,${r.y} L370,${r.y}`" class="aa-line" />
        <path
          :d="`M410,${r.y} L436,${r.y}`"
          :class="selected.has(r.id) ? 'aa-line' : 'aa-off'"
          :marker-end="selected.has(r.id) ? `url(#${arrowId})` : undefined"
        />
        <rect
          x="440" :y="r.y - 15" width="112" height="30" rx="6"
          class="aa-fill"
          :style="{
            fill: selected.has(r.id) ? 'var(--viz-orange)' : 'white',
            stroke: selected.has(r.id) ? 'var(--viz-orange)' : util ? 'var(--viz-ink)' : 'var(--viz-faint)',
          }"
          stroke-width="1.2"
        />
        <text x="496" :y="r.y + 5" text-anchor="middle" :class="selected.has(r.id) ? 'aa-exp on' : util ? 'aa-exp ink' : 'aa-exp'">專家 {{ r.id }}</text>

        <!-- estimated utility per expert -->
        <g class="aa-fade" :style="{ opacity: util ? 1 : 0 }">
          <rect x="562" :y="r.y - 13" width="44" height="26" rx="13" fill="var(--viz-orange-soft)" stroke="var(--viz-orange)" stroke-width="1.2" />
          <text x="584" :y="r.y + 5" text-anchor="middle" class="aa-u">u{{ r.sub }}</text>
        </g>

        <path
          v-if="selected.has(r.id)"
          :d="`M${OUT_X},${r.y} L${SUM_X - 14},${MID}`"
          class="aa-line"
          :style="{ stroke: check && r.id === '3' ? 'var(--viz-orange)' : undefined }"
          :stroke-dasharray="check && r.id === '3' ? '5 4' : undefined"
        />
      </template>
    </template>

    <!-- Top-4 gate -->
    <rect x="370" :y="rows[0].y - 22" width="40" :height="rows[6].y - rows[0].y + 44" rx="8" fill="white" stroke="var(--viz-ink)" stroke-width="1.5" />
    <text x="390" :y="(rows[0].y + rows[6].y) / 2" text-anchor="middle" dominant-baseline="central" class="aa-box" :transform="`rotate(-90 390 ${(rows[0].y + rows[6].y) / 2})`">Top-4</text>

    <!-- shared expert -->
    <path :d="`M212,${SHARED_Y} L436,${SHARED_Y}`" class="aa-line" :marker-end="`url(#${arrowId})`" />
    <rect x="440" :y="SHARED_Y - 15" width="112" height="30" rx="6" fill="var(--viz-band)" stroke="var(--viz-ink)" stroke-width="1.2" />
    <text x="496" :y="SHARED_Y + 5" text-anchor="middle" class="aa-exp ink">共享專家</text>
    <path :d="`M552,${SHARED_Y} L640,${SHARED_Y} L${SUM_X - 10},${MID + 10}`" class="aa-line" />

    <!-- combine + residual -->
    <circle :cx="SUM_X" :cy="MID" r="16" fill="white" stroke="var(--viz-ink)" stroke-width="1.5" />
    <text :x="SUM_X" :y="MID + 6" text-anchor="middle" class="aa-box">Σ</text>
    <text :x="SUM_X + 14" :y="MID - 28" class="aa-note aa-fade" :style="{ opacity: util ? 0 : 1 }">softmax(n) 加權</text>
    <path :d="`M${SUM_X + 16},${MID} L${SUM_X + 48},${MID}`" class="aa-line" :marker-end="`url(#${arrowId})`" />
    <path :d="`M200,${MID} L200,388 L${SUM_X + 60},388 L${SUM_X + 60},${MID + 16}`" class="aa-res" :marker-end="`url(#${arrowId})`" />
    <circle :cx="SUM_X + 60" :cy="MID" r="11" fill="white" stroke="var(--viz-ink)" stroke-width="1.5" />
    <text :x="SUM_X + 60" :y="MID + 5" text-anchor="middle" class="aa-op">+</text>
    <path :d="`M${SUM_X + 71},${MID} L${SUM_X + 100},${MID}`" class="aa-line" :marker-end="`url(#${arrowId})`" />
    <text :x="SUM_X + 106" :y="MID + 6" class="aa-sym">yₜ</text>

    <!-- block repeat -->
    <g class="aa-fade" :style="{ opacity: util ? 0 : 1 }">
      <path :d="`M40,6 L40,0 L${SUM_X + 80},0 L${SUM_X + 80},6`" fill="none" stroke="var(--viz-text-muted)" stroke-width="1" />
      <text :x="SUM_X + 88" y="10" class="aa-note">× 12 層</text>
    </g>

    <!-- backward pass: g at the layer output feeds every expert's estimate -->
    <g class="aa-fade" :style="{ opacity: util ? 1 : 0 }">
      <path
        :d="`M${SUM_X + 116},${MID - 16} L${SUM_X + 116},26 L628,26`"
        fill="none" stroke="var(--viz-orange)" stroke-width="2" stroke-dasharray="6 4"
        :marker-end="`url(#${arrowHotId})`"
      />
      <text :x="(SUM_X + 116 + 628) / 2" y="16" text-anchor="middle" class="aa-hot">反向傳播一次</text>
      <text x="584" y="31" text-anchor="middle" class="aa-head hot">幫多少</text>
      <text x="266" y="31" text-anchor="middle" class="aa-head">出價</text>
    </g>

    <!-- consistency check: swap for real, rerun the rest -->
    <g class="aa-fade" :style="{ opacity: check ? 1 : 0 }">
      <text :x="SUM_X + 74" :y="MID + 42" class="aa-hot">真的換掉重跑</text>
      <text :x="SUM_X + 74" :y="MID + 62" class="aa-note ink">對照估出的幫多少</text>
    </g>
  </svg>
</template>

<style scoped>
.aa {
  display: block;
  max-width: 100%;
  height: auto;
  overflow: visible;
  font-family: var(--deck-font-sans);
}
.aa-fade { transition: opacity var(--dur-step) var(--ease-standard); }
.aa-fill { transition: fill var(--dur-step) var(--ease-standard), stroke var(--dur-step) var(--ease-standard); }
.aa-line { stroke: var(--viz-ink); stroke-width: 1.5; fill: none; }
.aa-off { stroke: var(--viz-faint); stroke-width: 1.5; fill: none; stroke-dasharray: 3 3; }
.aa-res { stroke: var(--viz-text-muted); stroke-width: 1.2; fill: none; }
.aa-box { font-size: 16px; font-weight: 600; fill: var(--viz-text); }
.aa-op { font-size: 17px; fill: var(--viz-text); }
.aa-sym { font-size: 18px; font-style: italic; fill: var(--viz-text); }
.aa-score { font-size: 14px; fill: var(--viz-text); }
.aa-bias { font-size: 14px; font-weight: 600; fill: var(--viz-blue); }
.aa-u { font-size: 14px; font-weight: 600; fill: var(--viz-orange); }
.aa-exp { font-size: 14px; fill: var(--viz-text-muted); }
.aa-exp.on { fill: white; font-weight: 600; }
.aa-exp.ink { fill: var(--viz-text); }
.aa-dots { font-size: 20px; fill: var(--viz-text-muted); }
.aa-note { font-size: 13px; fill: var(--viz-text-muted); }
.aa-note.ink { fill: var(--viz-text); }
.aa-hot { font-size: 14px; font-weight: 600; fill: var(--viz-orange); }
.aa-head { font-size: 15px; font-weight: 600; fill: var(--viz-text); }
.aa-head.hot { fill: var(--viz-orange); }
</style>
