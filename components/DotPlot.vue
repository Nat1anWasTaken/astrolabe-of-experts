<script setup lang="ts">
/**
 * Horizontal dot / interval plot. One row per arm, one shared x axis.
 * Covers the loss leaderboard (Ch2), the UoE ladder (Ch4) and every paired
 * delta with a 95% CI (Ch5, Ch6).
 *
 * Reveal rows step by step with `:at="$clicks"` and `step` on rows (set the
 * slide's `clicks:` frontmatter to the highest step). Change `domain` or
 * `highlight` between steps and the marks glide to their new place.
 */
import { computed } from 'vue'

type Tone = 'blue' | 'orange' | 'red' | 'green' | 'ink' | 'gray'

interface Row {
  id: string
  /** Main label, usually the arm code (`B1`, `hard-STE`) */
  label: string
  /** Secondary label in muted text (`Sigmoid + loss-free bias`) */
  sub?: string
  value: number
  /** Interval ends (95% CI, seed range). Drawn as a 2px line. */
  lo?: number
  hi?: number
  tone?: Tone
  /** Open marker: collapsed runs, cross-hardware references */
  hollow?: boolean
  /** Printed instead of the formatted value */
  valueText?: string
  /** Visible when `at >= step` (default 0) */
  step?: number
  /** Extra space above this row, to separate groups */
  gap?: boolean
}

interface RefLine {
  value: number
  label?: string
  tone?: Tone
  step?: number
}

const props = withDefaults(defineProps<{
  rows: Row[]
  domain: [number, number]
  ticks?: number[]
  refs?: RefLine[]
  /** Shaded band, e.g. seed noise around B1 */
  band?: { lo: number, hi: number, label?: string, step?: number }
  at?: number
  /** Ids kept at full strength; the rest fade back. Empty = all strong. */
  highlight?: string[]
  width?: number
  rowHeight?: number
  labelWidth?: number
  valueWidth?: number
  decimals?: number
  /** Prefix positive values with + (for deltas) */
  signed?: boolean
  axisLabel?: string
  /** Hide the value column */
  hideValues?: boolean
  /** view-transition-name, to morph the plot between consecutive slides */
  vt?: string
}>(), {
  ticks: undefined,
  refs: () => [],
  band: undefined,
  at: 99,
  highlight: () => [],
  width: 860,
  rowHeight: 34,
  labelWidth: 250,
  valueWidth: 96,
  decimals: 4,
  signed: false,
  axisLabel: '',
  hideValues: false,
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

const TOP = 30
const AXIS_H = 44
const GAP_H = 14

const plotX0 = computed(() => props.labelWidth + 12)
const plotX1 = computed(() => props.width - (props.hideValues ? 16 : props.valueWidth))

function x(v: number) {
  const [d0, d1] = props.domain
  const t = (v - d0) / (d1 - d0)
  return plotX0.value + Math.min(1, Math.max(0, t)) * (plotX1.value - plotX0.value)
}

function offscale(v: number) {
  const [d0, d1] = props.domain
  return v < d0 ? -1 : v > d1 ? 1 : 0
}

const layout = computed(() => {
  let y = TOP
  return props.rows.map((row, i) => {
    if (i > 0 && row.gap)
      y += GAP_H
    const cy = y + props.rowHeight / 2
    y += props.rowHeight
    return { row, cy }
  })
})

const plotBottom = computed(() => {
  const last = layout.value[layout.value.length - 1]
  return last ? last.cy + props.rowHeight / 2 : TOP
})

const height = computed(() => plotBottom.value + AXIS_H)

const tickValues = computed(() => {
  if (props.ticks)
    return props.ticks
  const [d0, d1] = props.domain
  return [d0, (d0 + d1) / 2, d1]
})

function fmt(v: number) {
  const s = Math.abs(v).toFixed(props.decimals)
  if (v < 0)
    return `−${s}`
  return props.signed && v > 0 ? `+${s}` : s
}

const tickDecimals = computed(() => Math.min(
  props.decimals,
  Math.max(0, ...tickValues.value.map(t => (String(t).split('.')[1] || '').length)),
))

function tickFmt(v: number) {
  const s = Math.abs(v).toFixed(tickDecimals.value)
  if (v < 0)
    return `−${s}`
  return props.signed && v > 0 ? `+${s}` : s
}

function visible(step?: number) {
  return (step ?? 0) <= props.at
}

function strong(id: string) {
  return props.highlight.length === 0 || props.highlight.includes(id)
}
</script>

<template>
  <svg
    class="dotplot"
    :viewBox="`0 0 ${width} ${height}`"
    :width="width"
    :style="vt ? { viewTransitionName: vt } : undefined"
    role="img"
  >
    <!-- noise band -->
    <g v-if="band" class="dp-fade" :style="{ opacity: visible(band.step) ? 1 : 0 }">
      <rect
        class="dp-geo"
        :style="{ x: `${x(band.lo)}px`, width: `${Math.max(0, x(band.hi) - x(band.lo))}px` }"
        :y="TOP - 6"
        :height="plotBottom - TOP + 6"
        fill="var(--viz-band)"
      />
      <text
        v-if="band.label"
        class="dp-geo dp-band-label"
        :style="{ x: `${(x(band.lo) + x(band.hi)) / 2}px` }"
        :x="(x(band.lo) + x(band.hi)) / 2"
        :y="TOP - 12"
        text-anchor="middle"
      >{{ band.label }}</text>
    </g>

    <!-- gridlines + ticks -->
    <g class="dp-axis">
      <g v-for="t in tickValues" :key="`t${t}`" class="dp-move" :style="{ transform: `translateX(${x(t)}px)` }">
        <line :y1="TOP - 6" :y2="plotBottom" stroke="var(--viz-grid)" stroke-width="1" />
        <text :y="plotBottom + 20" text-anchor="middle" class="dp-tick">{{ tickFmt(t) }}</text>
      </g>
      <text
        v-if="axisLabel"
        :x="(plotX0 + plotX1) / 2"
        :y="plotBottom + 40"
        text-anchor="middle"
        class="dp-axis-label"
      >{{ axisLabel }}</text>
    </g>

    <!-- reference lines -->
    <g
      v-for="r in refs"
      :key="`r${r.value}${r.label}`"
      class="dp-move dp-fade"
      :style="{ transform: `translateX(${x(r.value)}px)`, opacity: visible(r.step) ? 1 : 0 }"
    >
      <line :y1="TOP - 6" :y2="plotBottom" :stroke="r.tone ? toneVar[r.tone] : 'var(--viz-ink)'" stroke-width="1.5" />
      <text v-if="r.label" :y="TOP - 12" text-anchor="middle" class="dp-ref-label">{{ r.label }}</text>
    </g>

    <!-- rows -->
    <g
      v-for="{ row, cy } in layout"
      :key="row.id"
      class="dp-row dp-fade"
      :style="{ opacity: visible(row.step) ? 1 : 0 }"
    >
      <g :style="{ opacity: strong(row.id) ? 1 : 0.3 }" class="dp-fade">
        <text :x="labelWidth" :y="cy" text-anchor="end" dominant-baseline="central" class="dp-label">
          <tspan class="dp-label-main">{{ row.label }}</tspan>
          <tspan v-if="row.sub" class="dp-label-sub" dx="8">{{ row.sub }}</tspan>
        </text>

        <!-- interval -->
        <rect
          v-if="row.lo !== undefined && row.hi !== undefined"
          class="dp-geo"
          :style="{ x: `${x(row.lo)}px`, width: `${Math.max(0, x(row.hi) - x(row.lo))}px` }"
          :y="cy - 1"
          height="2"
          rx="1"
          :fill="toneVar[row.tone || 'gray']"
        />

        <!-- marker -->
        <g class="dp-move" :style="{ transform: `translate(${x(row.value)}px, ${cy}px)` }">
          <template v-if="offscale(row.value) === 0">
            <circle r="7" fill="white" />
            <circle
              r="5.5"
              :fill="row.hollow ? 'white' : toneVar[row.tone || 'gray']"
              :stroke="toneVar[row.tone || 'gray']"
              :stroke-width="row.hollow ? 2 : 0"
            />
          </template>
          <path
            v-else
            :d="offscale(row.value) > 0 ? 'M-6,-6 L4,0 L-6,6 Z' : 'M6,-6 L-4,0 L6,6 Z'"
            :fill="toneVar[row.tone || 'gray']"
          />
        </g>

        <text
          v-if="!hideValues"
          :x="width - 4"
          :y="cy"
          text-anchor="end"
          dominant-baseline="central"
          class="dp-value"
        >{{ row.valueText ?? fmt(row.value) }}</text>
      </g>
    </g>
  </svg>
</template>

<style scoped>
.dotplot {
  display: block;
  max-width: 100%;
  height: auto;
  overflow: visible;
  font-family: var(--deck-font-sans);
}

.dp-move {
  transition: transform var(--dur-morph) var(--ease-standard);
}

.dp-geo {
  transition: x var(--dur-morph) var(--ease-standard), width var(--dur-morph) var(--ease-standard);
}

.dp-fade {
  transition: opacity var(--dur-step) var(--ease-standard);
}

.dp-label {
  font-size: 17px;
  fill: var(--viz-text);
}

.dp-label-main {
  font-weight: 600;
}

.dp-label-sub {
  fill: var(--viz-text-muted);
  font-size: 14px;
  font-weight: 400;
}

.dp-value {
  font-size: 16px;
  fill: var(--viz-text);
  font-variant-numeric: tabular-nums;
}

.dp-tick {
  font-size: 13px;
  fill: var(--viz-text-muted);
  font-variant-numeric: tabular-nums;
}

.dp-axis-label {
  font-size: 14px;
  fill: var(--viz-text-muted);
}

.dp-ref-label,
.dp-band-label {
  font-size: 13px;
  fill: var(--viz-text-muted);
}
</style>
