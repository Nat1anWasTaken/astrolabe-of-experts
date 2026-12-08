<script setup lang="ts">
/**
 * Range bars on one shared x axis: each row is a spread (min–max across
 * recipes), not a confidence interval. Used for R2-L Δ vs its control.
 * Rows reveal with `step` + `:at="$clicks"`.
 */
import { computed } from 'vue'

type Tone = 'blue' | 'orange' | 'green' | 'ink' | 'gray'

interface Row {
  id: string
  label: string
  sub?: string
  lo: number
  hi: number
  tone?: Tone
  step?: number
}

const props = withDefaults(defineProps<{
  rows: Row[]
  domain: [number, number]
  ticks: number[]
  band?: { lo: number, hi: number, label?: string, step?: number }
  refs?: { value: number, label?: string, step?: number }[]
  at?: number
  width?: number
  rowHeight?: number
  labelWidth?: number
  valueWidth?: number
  decimals?: number
  axisLabel?: string
}>(), {
  band: undefined,
  refs: () => [],
  at: 99,
  width: 852,
  rowHeight: 44,
  labelWidth: 220,
  valueWidth: 170,
  decimals: 4,
  axisLabel: '',
})

const toneVar: Record<Tone, string> = {
  blue: 'var(--viz-blue)',
  orange: 'var(--viz-orange)',
  green: 'var(--viz-green)',
  ink: 'var(--viz-ink)',
  gray: 'var(--viz-gray)',
}

const TOP = 30
const x0 = computed(() => props.labelWidth + 16)
const x1 = computed(() => props.width - props.valueWidth)
const bottom = computed(() => TOP + props.rows.length * props.rowHeight)
const height = computed(() => bottom.value + (props.axisLabel ? 48 : 28))

function x(v: number) {
  const [d0, d1] = props.domain
  return x0.value + ((v - d0) / (d1 - d0)) * (x1.value - x0.value)
}

function fmt(v: number, d = props.decimals) {
  const s = Math.abs(v).toFixed(d)
  return v < 0 ? `−${s}` : v > 0 ? `+${s}` : s
}

function tickFmt(v: number) {
  return v === 0 ? '0' : fmt(v, 2)
}

const shown = (step?: number) => (step ?? 0) <= props.at
</script>

<template>
  <svg class="rangeplot" :viewBox="`0 0 ${width} ${height}`" :width="width" role="img">
    <g v-if="band" class="rp-fade" :style="{ opacity: shown(band.step) ? 1 : 0 }">
      <rect :x="x(band.lo)" :y="TOP - 6" :width="x(band.hi) - x(band.lo)" :height="bottom - TOP + 6" fill="var(--viz-band)" />
      <text v-if="band.label" :x="x(band.hi) + 6" :y="TOP - 12" class="rp-note">{{ band.label }}</text>
    </g>

    <g v-for="t in ticks" :key="t">
      <line :x1="x(t)" :x2="x(t)" :y1="TOP - 6" :y2="bottom" stroke="var(--viz-grid)" />
      <text :x="x(t)" :y="bottom + 20" text-anchor="middle" class="rp-tick">{{ tickFmt(t) }}</text>
    </g>
    <text v-if="axisLabel" :x="(x0 + x1) / 2" :y="bottom + 42" text-anchor="middle" class="rp-note">{{ axisLabel }}</text>

    <g v-for="r in refs" :key="r.value" class="rp-fade" :style="{ opacity: shown(r.step) ? 1 : 0 }">
      <line :x1="x(r.value)" :x2="x(r.value)" :y1="TOP - 6" :y2="bottom" stroke="var(--viz-ink)" stroke-width="1.5" />
      <text v-if="r.label" :x="x(r.value)" :y="TOP - 12" text-anchor="middle" class="rp-note">{{ r.label }}</text>
    </g>

    <g
      v-for="(r, i) in rows" :key="r.id" class="rp-fade"
      :style="{ opacity: shown(r.step) ? 1 : 0 }"
    >
      <text :x="labelWidth" :y="TOP + i * rowHeight + rowHeight / 2" text-anchor="end" dominant-baseline="central" class="rp-label">
        <tspan class="rp-main">{{ r.label }}</tspan>
        <tspan v-if="r.sub" class="rp-sub" dx="8">{{ r.sub }}</tspan>
      </text>
      <line
        :x1="x(r.lo)" :x2="x(r.hi)"
        :y1="TOP + i * rowHeight + rowHeight / 2" :y2="TOP + i * rowHeight + rowHeight / 2"
        :stroke="toneVar[r.tone || 'gray']" stroke-width="10" stroke-linecap="round"
      />
      <text :x="width - 4" :y="TOP + i * rowHeight + rowHeight / 2" text-anchor="end" dominant-baseline="central" class="rp-value">
        {{ fmt(r.lo) }}–{{ fmt(r.hi) }}
      </text>
    </g>
  </svg>
</template>

<style scoped>
.rangeplot {
  display: block;
  max-width: 100%;
  height: auto;
  overflow: visible;
  font-family: var(--deck-font-sans);
}
.rp-fade {
  transition: opacity var(--dur-step) var(--ease-standard);
}
.rp-label {
  font-size: 17px;
  fill: var(--viz-text);
}
.rp-main {
  font-weight: 600;
}
.rp-sub {
  font-size: 14px;
  fill: var(--viz-text-muted);
}
.rp-value {
  font-size: 16px;
  fill: var(--viz-text);
  font-variant-numeric: tabular-nums;
}
.rp-tick {
  font-size: 13px;
  fill: var(--viz-text-muted);
  font-variant-numeric: tabular-nums;
}
.rp-note {
  font-size: 13px;
  fill: var(--viz-text-muted);
}
</style>
