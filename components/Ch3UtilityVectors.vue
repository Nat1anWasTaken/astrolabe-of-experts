<script setup lang="ts">
/**
 * First-order utility as a vector picture (示意, no scale).
 * −g is the direction that lowers the loss; two expert outputs E₁ (short,
 * aligned) and E₂ (long, pointing away), labelled 專家 1 / 專家 2.
 *   at 0  the three arrows
 *   at 1  "Large": the norm picks the longer E₂
 *   at 2  "Right": the angles; E₁ helps (u > 0), E₂ hurts (u < 0)
 */
withDefaults(defineProps<{ at?: number, width?: number }>(), { at: 0, width: 380 })

const O = { x: 70, y: 150 }

function pt(deg: number, len: number) {
  const r = (deg * Math.PI) / 180
  return { x: O.x + len * Math.cos(r), y: O.y - len * Math.sin(r) }
}

const G = pt(38, 170)
const E1 = pt(70, 105)
const E2 = pt(-52, 200)

function arc(a0: number, a1: number, r: number) {
  const p0 = pt(a0, r)
  const p1 = pt(a1, r)
  const large = Math.abs(a1 - a0) > 180 ? 1 : 0
  const sweep = a1 > a0 ? 0 : 1
  return `M${p0.x},${p0.y} A${r},${r} 0 ${large} ${sweep} ${p1.x},${p1.y}`
}

const lab1 = pt(54, 72)
const lab2 = pt(-7, 78)
</script>

<template>
  <svg class="uv" :viewBox="`0 0 ${width} 330`" :width="width" role="img" aria-label="一階效用示意">
    <defs>
      <marker id="uv-ink" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
        <path d="M0,0 L10,5 L0,10 Z" fill="var(--viz-ink)" />
      </marker>
      <marker id="uv-or" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
        <path d="M0,0 L10,5 L0,10 Z" fill="var(--viz-orange)" />
      </marker>
    </defs>

    <!-- angles (Right) -->
    <g class="uv-fade" :style="{ opacity: at >= 2 ? 1 : 0 }">
      <path :d="arc(38, 70, 52)" fill="none" stroke="var(--viz-ink)" stroke-width="1.5" />
      <text :x="lab1.x" :y="lab1.y + 5" text-anchor="middle" class="uv-ang">θ₁</text>
      <path :d="arc(38, -52, 60)" fill="none" stroke="var(--viz-ink)" stroke-width="1.5" />
      <text :x="lab2.x + 4" :y="lab2.y" class="uv-ang">θ₂</text>
      <text :x="E1.x - 16" :y="E1.y + 34" text-anchor="end" class="uv-u good">幫忙</text>
      <text :x="E2.x + 22" :y="E2.y + 30" class="uv-u bad">幫倒忙</text>
    </g>

    <!-- norm pick (Large) -->
    <g class="uv-fade" :style="{ opacity: at >= 1 ? 1 : 0 }">
      <circle :cx="E2.x" :cy="E2.y" r="14" fill="none" stroke="var(--viz-orange)" stroke-width="2" />
      <text :x="E2.x + 22" :y="E2.y + 5" class="uv-pick">norm 選它</text>
    </g>

    <line :x1="O.x" :y1="O.y" :x2="G.x" :y2="G.y" stroke="var(--viz-ink)" stroke-width="2.5" marker-end="url(#uv-ink)" />
    <text :x="G.x + 8" :y="G.y - 4" class="uv-lab">−g</text>
    <text :x="G.x + 8" :y="G.y + 16" class="uv-sub">loss 下降的方向</text>

    <line :x1="O.x" :y1="O.y" :x2="E1.x" :y2="E1.y" stroke="var(--viz-orange)" stroke-width="2.5" marker-end="url(#uv-or)" />
    <text :x="E1.x" :y="E1.y - 12" text-anchor="middle" class="uv-name">專家 1</text>

    <line :x1="O.x" :y1="O.y" :x2="E2.x" :y2="E2.y" stroke="var(--viz-orange)" stroke-width="2.5" marker-end="url(#uv-or)" />
    <text :x="E2.x - 22" :y="E2.y + 4" text-anchor="end" class="uv-name">專家 2</text>

    <circle :cx="O.x" :cy="O.y" r="3.5" fill="var(--viz-ink)" />
  </svg>
</template>

<style scoped>
.uv {
  display: block;
  max-width: 100%;
  height: auto;
  overflow: visible;
  font-family: var(--deck-font-sans);
}

.uv-fade {
  transition: opacity var(--dur-step) var(--ease-standard);
}

.uv-lab {
  font-size: 18px;
  font-style: italic;
  fill: var(--viz-text);
}

.uv-sub,
.uv-pick {
  font-size: 14px;
  fill: var(--viz-text-muted);
}

.uv-ang {
  font-size: 15px;
  font-style: italic;
  fill: var(--viz-text);
}

.uv-u {
  font-size: 15px;
  font-weight: 600;
  fill: var(--viz-text);
}

.uv-u.good { fill: var(--viz-green); }
.uv-u.bad { fill: var(--viz-red); }

.uv-name {
  font-size: 16px;
  fill: var(--viz-text);
}
</style>
