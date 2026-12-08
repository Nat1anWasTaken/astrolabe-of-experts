<script setup lang="ts">
/**
 * R2-E logic, before the result (示意, no data): on a held-out loss axis the
 * original router is the bar to beat, random routing the floor, and a good
 * norm signal should land between them.
 */
withDefaults(defineProps<{ width?: number }>(), { width: 852 })

const X0 = 40
const XR = 200
const XN0 = 250
const XN1 = 560
const XQ = 640
const X1 = 812
const Y = 70
</script>

<template>
  <svg class="ex" :viewBox="`0 0 ${width} 120`" :width="width" role="img" aria-label="預期：norm 落在原 router 與隨機之間">
    <line :x1="X0" :x2="X1" :y1="Y" :y2="Y" stroke="var(--viz-faint)" stroke-width="2" />
    <text :x="X0" :y="Y + 32" class="ex-axis">held-out loss 低（好）</text>
    <text :x="X1" :y="Y + 32" text-anchor="end" class="ex-axis">高（差）</text>

    <line :x1="XR" :x2="XR" :y1="Y - 22" :y2="Y + 12" stroke="var(--viz-blue)" stroke-width="3" />
    <text :x="XR" :y="Y - 32" text-anchor="middle" class="ex-lab">原 router</text>

    <rect :x="XN0" :y="Y - 7" :width="XN1 - XN0" height="14" rx="7" fill="var(--viz-orange)" opacity="0.85" />
    <text :x="(XN0 + XN1) / 2" :y="Y - 22" text-anchor="middle" class="ex-lab">norm 若是好訊號，應落在這段</text>

    <line :x1="XQ" :x2="XQ" :y1="Y - 22" :y2="Y + 12" stroke="var(--viz-gray)" stroke-width="3" stroke-dasharray="5 4" />
    <text :x="XQ" :y="Y - 32" text-anchor="middle" class="ex-lab">隨機挑</text>
  </svg>
</template>

<style scoped>
.ex {
  display: block;
  max-width: 100%;
  height: auto;
  overflow: visible;
  font-family: var(--deck-font-sans);
}

.ex-lab {
  font-size: 17px;
  fill: var(--viz-text);
}

.ex-axis {
  font-size: 14px;
  fill: var(--viz-text-muted);
}
</style>
