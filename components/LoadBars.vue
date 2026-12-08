<script setup lang="ts">
/**
 * Token load per expert for one layer: one bar per expert, a hairline at the
 * mean. Bars glide when `loads` or `preset` changes, so one slide can step
 * from a balanced layer to a collapsed one.
 *
 *   <LoadBars preset="uniform" />
 *   <LoadBars :preset="$clicks < 1 ? 'uniform' : 'collapse'" metrics />
 *   <LoadBars :loads="[...32 numbers]" />
 */
import { computed } from 'vue'

type Tone = 'blue' | 'orange' | 'red' | 'green' | 'ink' | 'gray'

const props = withDefaults(defineProps<{
  /** Relative loads, any scale (only ratios to the mean matter) */
  loads?: number[]
  /** uniform | mild (real-looking balanced) | skewed | collapse (4 experts take everything) */
  preset?: 'uniform' | 'mild' | 'skewed' | 'collapse'
  experts?: number
  width?: number
  height?: number
  tone?: Tone
  /** Print MaxVio and CV² for the current loads */
  metrics?: boolean
  /** Mean line label */
  meanLabel?: string
  /** Fixed y max in units of the mean (default fits the data, at least 2) */
  yMax?: number
  vt?: string
}>(), {
  loads: undefined,
  preset: 'mild',
  experts: 32,
  width: 520,
  height: 200,
  tone: 'blue',
  metrics: false,
  meanLabel: '平均',
  yMax: undefined,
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

// Deterministic jitter so "mild" and "skewed" look the same every render
function jitter(i: number) {
  const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453
  return s - Math.floor(s)
}

const values = computed<number[]>(() => {
  if (props.loads)
    return props.loads
  const E = props.experts
  switch (props.preset) {
    case 'uniform':
      return Array.from({ length: E }, () => 1)
    case 'skewed':
      return Array.from({ length: E }, (_, i) => 0.25 + 2.2 * jitter(i) ** 2.2)
    case 'collapse':
      return Array.from({ length: E }, (_, i) => (i % 8 === 3 ? 8 : 0))
    default:
      return Array.from({ length: E }, (_, i) => 0.8 + 0.4 * jitter(i))
  }
})

const mean = computed(() => values.value.reduce((a, b) => a + b, 0) / values.value.length)

const maxVio = computed(() => Math.max(...values.value) / mean.value - 1)

const cv2 = computed(() => {
  const m = mean.value
  const v = values.value.reduce((a, b) => a + (b - m) ** 2, 0) / values.value.length
  return v / (m * m)
})

const PAD_T = 22
const PAD_B = 10
const PAD_L = 4
const PAD_R = 46

const top = computed(() => props.yMax ?? Math.max(2, Math.max(...values.value) / mean.value))
const plotH = computed(() => props.height - PAD_T - PAD_B)
const slot = computed(() => (props.width - PAD_L - PAD_R) / values.value.length)
const barW = computed(() => Math.min(24, slot.value - 2))

function h(v: number) {
  return Math.max(0, (v / mean.value / top.value) * plotH.value)
}

const meanY = computed(() => PAD_T + plotH.value - h(mean.value))
</script>

<template>
  <figure class="loadbars" :style="vt ? { viewTransitionName: vt } : undefined">
    <svg :viewBox="`0 0 ${width} ${height}`" :width="width" role="img">
      <line :x1="PAD_L" :x2="width - PAD_R" :y1="PAD_T + plotH" :y2="PAD_T + plotH" stroke="var(--viz-faint)" stroke-width="1" />
      <rect
        v-for="(v, i) in values"
        :key="i"
        class="lb-bar"
        :x="PAD_L + i * slot + (slot - barW) / 2"
        :width="barW"
        :style="{ y: `${PAD_T + plotH - h(v)}px`, height: `${h(v)}px` }"
        rx="2"
        :fill="toneVar[tone]"
      />
      <g class="lb-mean" :style="{ transform: `translateY(${meanY}px)` }">
        <line :x1="PAD_L" :x2="width - PAD_R + 4" stroke="var(--viz-ink)" stroke-width="1" />
        <text :x="width - PAD_R + 8" dominant-baseline="central" class="lb-label">{{ meanLabel }}</text>
      </g>
    </svg>
    <figcaption v-if="metrics" class="lb-metrics">
      <span>MaxVio <b class="num">{{ maxVio.toFixed(2) }}</b></span>
      <span>CV² <b class="num">{{ cv2.toFixed(2) }}</b></span>
    </figcaption>
  </figure>
</template>

<style scoped>
.loadbars {
  display: inline-flex;
  flex-direction: column;
  gap: 0.4rem;
  margin: 0;
}

.loadbars svg {
  display: block;
  max-width: 100%;
  height: auto;
  overflow: visible;
}

.lb-bar {
  transition: y var(--dur-morph) var(--ease-standard), height var(--dur-morph) var(--ease-standard);
}

.lb-mean {
  transition: transform var(--dur-morph) var(--ease-standard);
}

.lb-label {
  font-size: 13px;
  fill: var(--viz-text-muted);
}

.lb-metrics {
  display: flex;
  gap: 1.4rem;
  color: var(--google-muted);
  font-size: 15px;
}

.lb-metrics b {
  color: var(--google-ink);
  font-weight: 600;
}
</style>
