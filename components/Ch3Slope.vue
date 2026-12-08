<script setup lang="ts">
/**
 * R2-H2: correlation between the first-order estimate and the fp32 true
 * utility at L0, with downstream routing free (left) vs frozen (right).
 *   at 0  left points only
 *   at 1  the frozen side, the slopes and the 0.96–1.00 band (the slide text names the band)
 */
withDefaults(defineProps<{ at?: number, width?: number }>(), { at: 99, width: 560 })

const XL = 190
const XR = 400
const TOP = 50
const PH = 230
const D: [number, number] = [0.2, 1]

function y(v: number) {
  return TOP + PH * (1 - (v - D[0]) / (D[1] - D[0]))
}

const LINES = [
  { label: 'AoE 10B', a: 0.40, b: 0.995, at: '0.40', bt: '0.995', tone: 'var(--viz-orange)' },
  { label: 'stop-gradient 組', a: 0.29, b: 0.96, at: '0.29', bt: '0.96', tone: 'var(--viz-gray)' },
]
</script>

<template>
  <svg class="sl" :viewBox="`0 0 ${width} ${TOP + PH + 40}`" :width="width" role="img">
    <text :x="XL" :y="TOP - 28" text-anchor="middle" class="sl-col">後面各層可換專家</text>
    <text :x="XR" :y="TOP - 28" text-anchor="middle" class="sl-col">後面各層不能換</text>

    <text x="112" :y="TOP - 28" text-anchor="end" class="sl-tick">一致度</text>
    <g v-for="t in [0.2, 0.6, 1]" :key="t">
      <line x1="120" :x2="XR + 40" :y1="y(t)" :y2="y(t)" stroke="var(--viz-grid)" />
      <text x="112" :y="y(t)" text-anchor="end" dominant-baseline="central" class="sl-tick">{{ t }}</text>
    </g>

    <g class="sl-fade" :style="{ opacity: at >= 1 ? 1 : 0 }">
      <rect :x="XR - 14" :y="y(1) - 3" width="28" :height="y(0.96) - y(1) + 6" rx="4" fill="var(--viz-band)" stroke="var(--viz-faint)" />
    </g>

    <g v-for="(l, i) in LINES" :key="l.label">
      <line
        class="sl-fade" :style="{ opacity: at >= 1 ? 1 : 0 }"
        :x1="XL" :y1="y(l.a)" :x2="XR" :y2="y(l.b)" :stroke="l.tone" stroke-width="2.5"
      />
      <circle :cx="XL" :cy="y(l.a)" r="6" :fill="l.tone" stroke="white" stroke-width="1.5" />
      <text :x="XL - 14" :y="y(l.a)" text-anchor="end" dominant-baseline="central" class="sl-lab">
        <tspan class="sl-name">{{ l.label }}</tspan><tspan dx="6">{{ l.at }}</tspan>
      </text>
      <g class="sl-fade" :style="{ opacity: at >= 1 ? 1 : 0 }">
        <circle :cx="XR" :cy="y(l.b)" r="6" :fill="l.tone" stroke="white" stroke-width="1.5" />
        <text :x="XR + 24" :y="y(l.b) + (i === 0 ? -6 : 14)" dominant-baseline="central" class="sl-lab">
          {{ l.bt }}
        </text>
      </g>
    </g>
  </svg>
</template>

<style scoped>
.sl {
  display: block;
  max-width: 100%;
  height: auto;
  overflow: visible;
  font-family: var(--deck-font-sans);
}

.sl-fade {
  transition: opacity var(--dur-step) var(--ease-standard);
}

.sl-col {
  font-size: 15px;
  font-weight: 600;
  fill: var(--viz-text);
}

.sl-tick {
  font-size: 13px;
  fill: var(--viz-text-muted);
}

.sl-lab {
  font-size: 15px;
  fill: var(--viz-text);
  font-variant-numeric: tabular-nums;
}

.sl-name {
  font-weight: 600;
}

.sl-band {
  font-size: 14px;
  fill: var(--viz-text-muted);
}
</style>
