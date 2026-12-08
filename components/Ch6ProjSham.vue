<script setup lang="ts">
/**
 * Schematic for R2-B3: the balance gradient g_B next to the LM gradient on
 * A_e, then what projE (remove the opposing component, i.e. rotate) and
 * shamE (same path, rescale only) do to it. Not to scale: the real g_B is
 * 1–2% of g_LM and on average slightly aligned; drawn obtuse so projE acts.
 */
const props = withDefaults(defineProps<{ width?: number, at?: number, vt?: string }>(), { width: 470, at: 99, vt: undefined })

const PW = 140
const GAP = 25
const OX = 30
const OY = 92
const LM = 96
// g_B at 115° from g_LM
const ang = (115 * Math.PI) / 180
const gb = { x: Math.cos(ang) * 64, y: -Math.sin(ang) * 64 }
// projE: drop the component along g_LM
const pj = { x: 0, y: gb.y }
const pjLen = Math.abs(gb.y)
const sh = { x: (gb.x / 64) * pjLen, y: (gb.y / 64) * pjLen }

const panels = [
  { key: 'orig', label: '原始', v: gb, step: 0 },
  { key: 'proj', label: '投影：去掉反向分量', v: pj, step: 1 },
  { key: 'sham', label: '對照：只縮短', v: sh, step: 2 },
]
</script>

<template>
  <svg :viewBox="`0 0 ${PW * 3 + GAP * 2} 150`" :width="props.width" class="ps" role="img" :style="vt ? { viewTransitionName: vt } : undefined">
    <defs>
      <marker id="ch6ps-ink" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M0,0 L10,5 L0,10 Z" fill="var(--viz-gray)" />
      </marker>
      <marker id="ch6ps-red" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M0,0 L10,5 L0,10 Z" fill="var(--viz-red)" />
      </marker>
    </defs>
    <g
      v-for="(p, i) in panels"
      :key="p.key"
      class="ps-fade"
      :transform="`translate(${i * (PW + GAP)}, 0)`"
      :style="{ opacity: at >= p.step ? 1 : 0 }"
    >
      <line :x1="OX" :y1="OY" :x2="OX + LM" :y2="OY" stroke="var(--viz-gray)" stroke-width="2.5" marker-end="url(#ch6ps-ink)" />
      <line
        v-if="p.key !== 'orig'"
        :x1="OX" :y1="OY" :x2="OX + gb.x" :y2="OY + gb.y"
        stroke="var(--viz-red)" stroke-width="1.5" stroke-dasharray="3 3" opacity="0.45"
      />
      <line :x1="OX" :y1="OY" :x2="OX + p.v.x" :y2="OY + p.v.y" stroke="var(--viz-red)" stroke-width="2.5" marker-end="url(#ch6ps-red)" />
      <text v-if="i === 0" :x="OX + LM - 4" :y="OY + 20" text-anchor="end" class="ps-vec">語言模型</text>
      <text v-if="i === 0" :x="OX + gb.x - 4" :y="OY + gb.y - 8" class="ps-vec">平衡</text>
      <text :x="PW / 2" :y="OY + 48" text-anchor="middle" class="ps-label">{{ p.label }}</text>
    </g>
  </svg>
</template>

<style scoped>
.ps {
  display: block;
  max-width: 100%;
  height: auto;
  overflow: visible;
  font-family: var(--deck-font-sans);
}
.ps-fade {
  transition: opacity var(--dur-step) var(--ease-standard);
}
.ps-vec {
  font-size: 14px;
  font-style: italic;
  fill: var(--viz-text-muted);
}
.ps-sub {
  font-size: 11px;
}
.ps-label {
  font-size: 15px;
  fill: var(--viz-text);
}
</style>
