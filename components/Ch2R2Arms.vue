<script setup lang="ts">
/**
 * AoE at 10B: Stage 1 version (bias balancing, layer 0 collapsed) vs the
 * fixed version (Aux loss), then the two equal-compute arms. B1 and F2 as
 * anchors. Same rows on both slides so the plot holds still while the arms
 * reveal (`at` 1 = equal FLOPs per token, 2 = equal total training FLOPs).
 * `fixOnly` drops the arm rows; same width, so the plot grows downward when
 * the next slide morphs to the full version.
 */
import { computed } from 'vue'

const props = withDefaults(defineProps<{ at?: number, rowHeight?: number, fixOnly?: boolean, vt?: string }>(), { at: 99, rowHeight: 24, fixOnly: false, vt: 'ch2-r2' })

const allRows = [
  { id: 'B1', label: '主基準', sub: 'B1', value: 3.0016, tone: 'blue' },
  { id: 'F2', label: '凍結隨機 router', sub: 'F2', value: 3.0316, tone: 'gray' },
  { id: 'R2o', label: 'AoE', sub: 'bias 平衡，第 0 層崩潰', value: 3.0321, tone: 'orange', hollow: true, gap: true },
  { id: 'R2a', label: 'AoE', sub: 'Aux loss 平衡', value: 3.0328, tone: 'orange' },
  { id: 'Ao', label: '每 token 算力對齊', sub: 'bias 平衡', value: 3.0357, tone: 'orange', step: 1, gap: true },
  { id: 'Aa', label: '', sub: 'Aux loss 平衡', value: 3.0375, tone: 'orange', step: 1 },
  { id: 'Bo', label: '總訓練算力對齊', sub: 'bias 平衡', value: 3.0451, tone: 'orange', step: 2, gap: true },
  { id: 'Ba', label: '', sub: 'Aux loss 平衡', value: 3.0427, tone: 'orange', step: 2 },
]

const rows = computed(() => (props.fixOnly ? allRows.slice(0, 4) : allRows))
</script>

<template>
  <DotPlot
    :rows="rows"
    :domain="[2.998, 3.050]"
    :ticks="[3.00, 3.01, 3.02, 3.03, 3.04, 3.05]"
    :refs="[{ value: 3.0016, label: 'B1' }, { value: 3.0316, label: 'F2', tone: 'gray' }]"
    :at="at"
    :row-height="rowHeight"
    :label-width="330"
    :value-width="80"
    :width="860"
    axis-label="held-out loss（nats，越左越好）"
    :vt="vt"
  />
</template>
