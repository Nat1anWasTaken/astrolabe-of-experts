<script setup lang="ts">
/**
 * Stage 1 leaderboard: all 14 methods at 10B (2-seed mean held-out loss),
 * B1 reference line, ±0.003 nats seed-noise band around B1.
 * Row label = plain name, sub-label = code.
 * `zoom` narrows the domain to the top cluster (the DotPlot glides) and
 * swaps the value column to Δ vs B1 and z.
 * Reveal order: anchors (0) → top learned cluster + band (1) → the rest of
 * the learned routers (2) → AoE, online clustering (3).
 */
import { computed } from 'vue'

const props = withDefaults(defineProps<{
  at?: number
  zoom?: boolean
  rowHeight?: number
  vt?: string
}>(), { at: 99, zoom: false, rowHeight: 22, vt: 'ch2-board' })

const B1 = 3.0016

const base = [
  { id: 'A2', label: '空專家', sub: 'A2', value: 2.9985, tone: 'blue', step: 1, z: '−0.0031 · z −2.0' },
  { id: 'R1', label: '對齊 loss', sub: 'R1', value: 3.0014, tone: 'blue', step: 1, z: '−0.0001 · z −0.1' },
  { id: 'B1', label: '主基準', sub: 'B1', value: 3.0016, tone: 'blue', step: 0, z: '0' },
  { id: 'O1', label: 'router 改用 AdamW', sub: 'O1', value: 3.0036, tone: 'blue', step: 1, z: '+0.0020 · z +1.3' },
  { id: 'B0', label: '經典配方', sub: 'B0', value: 3.0036, tone: 'blue', step: 0, z: '+0.0020 · z +1.3' },
  { id: 'B2', label: '√softplus 打分', sub: 'B2', value: 3.0044, tone: 'blue', step: 1, z: '+0.0028 · z +1.9' },
  { id: 'D1', label: '補密集梯度', sub: 'D1', value: 3.0112, tone: 'blue', step: 2, z: '' },
  { id: 'D2', label: 'ReLU 路由', sub: 'D2', value: 3.0124, tone: 'blue', step: 2, z: '' },
  { id: 'C1', label: '專家挑 token', sub: 'C1', value: 3.0129, tone: 'blue', step: 2, z: '' },
  { id: 'A1', label: 'Top-p 路由', sub: 'A1', value: 3.0201, tone: 'blue', step: 2, z: '' },
  { id: 'F2', label: '凍結隨機 router', sub: 'F2', value: 3.0316, tone: 'gray', step: 0, z: '' },
  { id: 'R2', label: 'AoE', sub: 'R2', value: 3.0321, tone: 'orange', step: 3, z: '' },
  { id: 'R3', label: '線上分群 router', sub: 'R3', value: 3.0407, tone: 'gray', step: 3, z: '' },
  { id: 'F1', label: '按 Token ID 分派', sub: 'F1', value: 3.1080, tone: 'gray', step: 0, z: '' },
] as const

const TOP6 = ['A2', 'R1', 'B1', 'O1', 'B0', 'B2']

const rows = computed(() => base.map(r => ({
  ...r,
  valueText: props.zoom && TOP6.includes(r.id)
    ? (r.id === 'B1' ? '3.0016' : r.z)
    : r.value.toFixed(4),
})))
</script>

<template>
  <DotPlot
    :rows="rows"
    :domain="zoom ? [2.9975, 3.0055] : [2.995, 3.045]"
    :ticks="zoom ? [2.998, 3.000, 3.002, 3.004] : [3.00, 3.01, 3.02, 3.03, 3.04]"
    :refs="[{ value: B1, label: 'B1' }]"
    :band="{ lo: B1 - 0.003, hi: B1 + 0.003, step: 1 }"
    :at="at"
    :highlight="zoom ? TOP6 : []"
    :row-height="rowHeight"
    :label-width="220"
    :value-width="150"
    :width="860"
    axis-label="held-out loss（nats/token），越左越好"
    :vt="vt"
  />
</template>
