<script setup lang="ts">
/**
 * Horizontal bars for Ch3: layer fractions (13–15/16 direction-blind),
 * correlations from zero, and plain intervals (+0.063 to +0.113).
 *
 *   mode="bar"       solid from `base` to `lo`, lighter from `lo` to `hi`
 *                    (a range of counts), on a grey track over the domain
 *   mode="interval"  a thick segment lo–hi, or a dot when hi is missing
 *
 * Rows reveal with `step` + `:at="$clicks"`.
 */
import { computed } from 'vue'

type Tone = 'blue' | 'orange' | 'red' | 'green' | 'ink' | 'gray'

interface Row {
  id: string
  label: string
  sub?: string
  lo: number
  hi?: number
  text: string
  tone?: Tone
  step?: number
  gap?: boolean
}

const props = withDefaults(defineProps<{
  rows: Row[]
  domain: [number, number]
  ticks?: number[]
  tickText?: string[]
  mode?: 'bar' | 'interval'
  base?: number
  track?: boolean
  zero?: boolean
  at?: number
  width?: number
  labelWidth?: number
  valueWidth?: number
  rowHeight?: number
  vt?: string
}>(), {
  ticks: () => [],
  tickText: undefined,
  mode: 'bar',
  base: undefined,
  track: true,
  zero: false,
  at: 99,
  width: 500,
  labelWidth: 150,
  valueWidth: 90,
  rowHeight: 34,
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

const TOP = 6
const GAP_H = 16
const AXIS_H = 26

const x0 = computed(() => props.labelWidth + 12)
const x1 = computed(() => props.width - props.valueWidth)

function x(v: number) {
  const [d0, d1] = props.domain
  return x0.value + ((v - d0) / (d1 - d0)) * (x1.value - x0.value)
}

const baseV = computed(() => props.base ?? props.domain[0])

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

const bottom = computed(() => {
  const last = layout.value[layout.value.length - 1]
  return last ? last.cy + props.rowHeight / 2 : TOP
})

const height = computed(() => bottom.value + (props.ticks.length ? AXIS_H : 4))

function seg(a: number, b: number) {
  const xa = x(Math.min(a, b))
  const xb = x(Math.max(a, b))
  return { x: xa, w: Math.max(0, xb - xa) }
}

function shown(step?: number) {
  return (step ?? 0) <= props.at
}
</script>

<template>
  <svg
    class="rb"
    :viewBox="`0 0 ${width} ${height}`"
    :width="width"
    :style="vt ? { viewTransitionName: vt } : undefined"
    role="img"
  >
    <g v-for="(t, i) in ticks" :key="`t${t}`">
      <line :x1="x(t)" :x2="x(t)" :y1="TOP" :y2="bottom" stroke="var(--viz-grid)" />
      <text :x="x(t)" :y="bottom + 18" text-anchor="middle" class="rb-tick">{{ tickText ? tickText[i] : t }}</text>
    </g>
    <line v-if="zero" :x1="x(0)" :x2="x(0)" :y1="TOP - 2" :y2="bottom" stroke="var(--viz-ink)" stroke-width="1.5" />

    <g
      v-for="{ row, cy } in layout"
      :key="row.id"
      class="rb-fade"
      :style="{ opacity: shown(row.step) ? 1 : 0 }"
    >
      <text :x="labelWidth" :y="cy" text-anchor="end" dominant-baseline="central" class="rb-label">
        <tspan class="rb-main">{{ row.label }}</tspan>
        <tspan v-if="row.sub" class="rb-sub" dx="6">{{ row.sub }}</tspan>
      </text>

      <template v-if="mode === 'bar'">
        <rect v-if="track" :x="x0" :y="cy - 8" :width="x1 - x0" height="16" rx="3" fill="var(--viz-band)" />
        <rect
          :x="seg(baseV, row.lo).x" :y="cy - 8" :width="seg(baseV, row.lo).w" height="16" rx="3"
          :fill="toneVar[row.tone || 'gray']"
        />
        <rect
          v-if="row.hi !== undefined"
          :x="seg(row.lo, row.hi).x" :y="cy - 8" :width="seg(row.lo, row.hi).w" height="16" rx="3"
          :fill="toneVar[row.tone || 'gray']" opacity="0.38"
        />
      </template>
      <template v-else>
        <rect
          v-if="row.hi !== undefined"
          :x="seg(row.lo, row.hi).x - 4" :y="cy - 4" :width="seg(row.lo, row.hi).w + 8" height="8" rx="4"
          :fill="toneVar[row.tone || 'gray']"
        />
        <circle v-else :cx="x(row.lo)" :cy="cy" r="6" :fill="toneVar[row.tone || 'gray']" stroke="white" stroke-width="1.5" />
      </template>

      <text :x="width - 4" :y="cy" text-anchor="end" dominant-baseline="central" class="rb-value">{{ row.text }}</text>
    </g>
  </svg>
</template>

<style scoped>
.rb {
  display: block;
  max-width: 100%;
  height: auto;
  overflow: visible;
  font-family: var(--deck-font-sans);
}

.rb-fade {
  transition: opacity var(--dur-step) var(--ease-standard);
}

.rb-label {
  font-size: 16px;
  fill: var(--viz-text);
}

.rb-main {
  font-weight: 600;
}

.rb-sub {
  font-size: 13px;
  fill: var(--viz-text-muted);
}

.rb-value {
  font-size: 16px;
  fill: var(--viz-text);
  font-variant-numeric: tabular-nums;
}

.rb-tick {
  font-size: 12px;
  fill: var(--viz-text-muted);
  font-variant-numeric: tabular-nums;
}
</style>
