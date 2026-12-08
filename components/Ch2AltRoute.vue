<script setup lang="ts">
/**
 * What an "alternative route" is: one token, one layer, 32 experts.
 * Top row = the 4 experts the router picked; bottom row = an alternative
 * with the same count (here: one expert swapped). Schematic, no data.
 */
withDefaults(defineProps<{ width?: number }>(), { width: 520 })

const PICK = [3, 11, 19, 26]
const ALT = [3, 11, 15, 26]
const N = 32
const LABEL_W = 108
const CELL = 12
const GAP = 1.5
</script>

<template>
  <svg class="ch2-alt" :viewBox="`0 0 ${LABEL_W + N * (CELL + GAP)} 58`" :width="width" role="img">
    <g v-for="(row, r) in [{ name: 'router 選的', set: PICK }, { name: '替代路線', set: ALT }]" :key="r">
      <text :x="LABEL_W - 10" :y="r * 30 + 13" text-anchor="end" dominant-baseline="central" class="alt-lab">{{ row.name }}</text>
      <rect
        v-for="i in N"
        :key="i"
        :x="LABEL_W + (i - 1) * (CELL + GAP)"
        :y="r * 30 + 6"
        :width="CELL"
        :height="CELL"
        rx="2"
        :fill="row.set.includes(i - 1)
          ? (r === 1 && !PICK.includes(i - 1) ? 'var(--viz-ink)' : 'var(--viz-blue)')
          : 'var(--viz-grid)'"
      />
    </g>
  </svg>
</template>

<style scoped>
.ch2-alt { display: block; max-width: 100%; height: auto; overflow: visible; font-family: var(--deck-font-sans); }
.alt-lab { font-size: 14px; fill: var(--viz-text-muted); }
</style>
