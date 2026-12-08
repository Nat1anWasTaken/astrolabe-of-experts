<script setup lang="ts">
/**
 * X5: global MaxVio (log) vs held-out loss for the 14 Stage 1 methods (10B).
 * F1 sits above the plot (3.1080) and draws as a chevron.
 * Steps: 0 all points · 1 the four drivers of ρ = +0.67 · 2 B0 vs B1 ·
 * 3 R2's worst layer (L0 = 7.0).
 */
import { computed } from 'vue'

const props = withDefaults(defineProps<{ at?: number, width?: number, height?: number }>(), {
  at: 99,
  width: 580,
  height: 400,
})

const DRIVERS = ['R2', 'R3', 'D2', 'A1']

const points = [
  { id: 'A2', x: 0.070, y: 2.9985, tone: 'blue' },
  { id: 'R1', x: 0.118, y: 3.0014, tone: 'blue' },
  { id: 'B1', x: 0.079, y: 3.0016, tone: 'blue', label: '主基準', sub: 'B1', labelStep: 2, dx: -10, dy: 6, anchor: 'end' },
  { id: 'O1', x: 0.080, y: 3.0036, tone: 'blue' },
  { id: 'B0', x: 0.065, y: 3.0036, tone: 'blue', label: '經典配方', sub: 'B0', labelStep: 2, dx: -10, dy: -12, anchor: 'end' },
  { id: 'B2', x: 0.204, y: 3.0044, tone: 'blue' },
  { id: 'D1', x: 0.076, y: 3.0112, tone: 'blue' },
  { id: 'D2', x: 1.054, y: 3.0124, tone: 'blue', label: 'ReLU 路由', sub: 'D2', labelStep: 1, dx: -10, dy: -14, anchor: 'end' },
  { id: 'C1', x: 0.111, y: 3.0129, tone: 'blue' },
  { id: 'A1', x: 0.235, y: 3.0201, tone: 'blue', label: 'Top-p 路由', sub: 'A1', labelStep: 1 },
  { id: 'F2', x: 0.109, y: 3.0316, tone: 'gray', label: '凍結隨機', sub: 'F2', labelStep: 0, dx: -10, dy: -10, anchor: 'end' },
  { id: 'R2', x: 0.685, y: 3.0321, tone: 'orange', label: 'AoE', sub: 'R2', labelStep: 1, dx: -10, dy: 16, anchor: 'end' },
  { id: 'R3', x: 0.675, y: 3.0407, tone: 'gray', label: '線上分群', sub: 'R3', labelStep: 1, dx: -10, anchor: 'end' },
  { id: 'F1', x: 0.007, y: 3.1080, tone: 'gray', label: '按 Token ID 分派 3.1080', sub: 'F1', labelStep: 0, dx: 10, dy: 0 },
  { id: 'R2L0', x: 7.0, y: 3.0321, tone: 'orange', hollow: true, step: 3, label: 'AoE 第 0 層', labelStep: 3, dx: 0, dy: -18, anchor: 'end' },
]

const highlight = computed(() => {
  if (props.at === 1)
    return DRIVERS
  if (props.at === 2)
    return ['B0', 'B1']
  if (props.at >= 3)
    return ['R2', 'R2L0']
  return []
})

const fmt = (v: number) => (v >= 1 ? String(v) : String(v))
</script>

<template>
  <Ch2Scatter
    :points="points"
    :pairs="[{ a: 'R2', b: 'R2L0', step: 3, dashed: true }]"
    :x-domain="[0.005, 10]"
    x-log
    :x-ticks="[0.01, 0.1, 1, 10]"
    :x-fmt="fmt"
    :y-domain="[2.995, 3.045]"
    :y-ticks="[3.00, 3.01, 3.02, 3.03, 3.04]"
    :y-decimals="2"
    x-label="整體 MaxVio（12 層平均），越右越不平衡，對數刻度"
    y-label="held-out loss（越低越好）"
    :at="at"
    :highlight="highlight"
    :width="width"
    :height="height"
  />
</template>
