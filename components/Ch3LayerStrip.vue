<script setup lang="ts">
/**
 * R2-H M8 validity gate (shown as 一致度) across L0–L11 of the S models. Only L0, L5 and L11
 * were measured; the 0.5 threshold is dashed.
 *   at 0  L11 (all pass, 0.84–0.97) and L5 (all pass but nowgrad 0.47)
 *   at 1  L0: 9 of 14 final checkpoints fail, 0.28–0.45
 *   at 2  the unmeasured layers L1–4, L6–10
 */
withDefaults(defineProps<{ at?: number, width?: number }>(), { at: 99, width: 852 })

const N = 12
const X0 = 70
const X1 = 840
const CW = (X1 - X0) / N
const TOP = 34
const PH = 190

function cx(l: number) {
  return X0 + CW * (l + 0.5)
}
function y(v: number) {
  return TOP + PH * (1 - v)
}
const layers = Array.from({ length: N }, (_, i) => i)
const unmeasured = [[1, 4], [6, 10]]
</script>

<template>
  <svg class="ls" :viewBox="`0 0 ${width} ${TOP + PH + 34}`" :width="width" role="img">
    <!-- axis -->
    <g v-for="t in [0, 0.5, 1]" :key="t">
      <text :x="X0 - 10" :y="y(t)" text-anchor="end" dominant-baseline="central" class="ls-tick">{{ t }}</text>
    </g>
    <line :x1="X0" :x2="X1" :y1="y(0)" :y2="y(0)" stroke="var(--viz-grid)" />
    <line :x1="X0" :x2="X1" :y1="y(1)" :y2="y(1)" stroke="var(--viz-grid)" />
    <line :x1="X0" :x2="X1" :y1="y(0.5)" :y2="y(0.5)" stroke="var(--viz-ink)" stroke-width="1.5" stroke-dasharray="6 5" />
    <text :x="X0 - 10" :y="y(1) - 20" text-anchor="end" class="ls-axis">一致度</text>

    <!-- unmeasured layers -->
    <g class="ls-fade" :style="{ opacity: at >= 2 ? 1 : 0 }">
      <g v-for="[a, b] in unmeasured" :key="a">
        <rect
          :x="cx(a) - CW / 2 + 4" :y="y(1)" :width="CW * (b - a + 1) - 8" :height="PH"
          rx="6" fill="var(--viz-band)"
        />
        <text :x="(cx(a) + cx(b)) / 2" :y="y(0.5) - 12" text-anchor="middle" class="ls-un">未量測</text>
      </g>
    </g>

    <!-- L11 -->
    <rect :x="cx(11) - 5" :y="y(0.97)" width="10" :height="y(0.84) - y(0.97)" rx="5" fill="var(--viz-ink)" />
    <text :x="cx(11)" :y="y(0.84) + 24" text-anchor="middle" class="ls-note plain">全部通過</text>
    <text :x="cx(11)" :y="y(0.84) + 42" text-anchor="middle" class="ls-note plain">0.84–0.97</text>

    <!-- L5 -->
    <circle :cx="cx(5)" :cy="y(0.47)" r="6" fill="var(--viz-ink)" />
    <text :x="cx(5)" :y="y(0.47) + 26" text-anchor="middle" class="ls-note plain">stop-gradient 組</text>
    <text :x="cx(5)" :y="y(0.47) + 44" text-anchor="middle" class="ls-note plain">0.47</text>
    <text :x="cx(5)" :y="y(1) - 8" text-anchor="middle" class="ls-note">其餘全部通過</text>

    <!-- L0 -->
    <g class="ls-fade" :style="{ opacity: at >= 1 ? 1 : 0 }">
      <rect :x="cx(0) - 5" :y="y(0.45)" width="10" :height="y(0.28) - y(0.45)" rx="5" fill="var(--viz-ink)" />
      <text :x="cx(0) + 12" :y="y(0.36) - 10" dominant-baseline="central" class="ls-note plain">14 個中 9 個不及格</text>
      <text :x="cx(0) + 12" :y="y(0.36) + 10" dominant-baseline="central" class="ls-note plain">0.28–0.45</text>
    </g>

    <!-- layer labels -->
    <text
      v-for="l in layers" :key="l"
      :x="cx(l)" :y="y(0) + 22" text-anchor="middle"
      class="ls-layer" :class="{ on: [0, 5, 11].includes(l) }"
    >L{{ l }}</text>
  </svg>
</template>

<style scoped>
.ls {
  display: block;
  max-width: 100%;
  height: auto;
  overflow: visible;
  font-family: var(--deck-font-sans);
}

.ls-fade {
  transition: opacity var(--dur-step) var(--ease-standard);
}

.ls-tick {
  font-size: 13px;
  fill: var(--viz-text-muted);
}

.ls-axis {
  font-size: 14px;
  font-weight: 600;
  fill: var(--viz-text-muted);
}

.ls-note {
  font-size: 15px;
  fill: var(--viz-text);
  font-variant-numeric: tabular-nums;
  paint-order: stroke;
  stroke: white;
  stroke-width: 5px;
}

.ls-note.plain {
  stroke: none;
}

.ls-un {
  font-size: 15px;
  fill: var(--viz-text-muted);
}

.ls-layer {
  font-family: var(--slidev-code-font-family);
  font-size: 13px;
  fill: var(--viz-gray);
}

.ls-layer.on {
  fill: var(--viz-text);
  font-weight: 600;
}
</style>
