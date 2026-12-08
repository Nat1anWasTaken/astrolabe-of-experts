<script setup lang="ts">
/**
 * The compact HypothesisBoard strip under the title of every Ch6 detail
 * slide, with a fixed tile height so nothing below it moves when a tile
 * gains its verdict.
 */
import HypothesisBoard from './HypothesisBoard.vue'
import type { HypId, HypStatus } from './hypotheses'

withDefaults(defineProps<{
  status?: Partial<Record<HypId, HypStatus>>
  verdicts?: Partial<Record<HypId, string>>
  focus?: HypId | null
}>(), {
  status: () => ({}),
  verdicts: () => ({}),
  focus: null,
})
</script>

<template>
  <div class="ch6-strip">
    <HypothesisBoard compact vt :status="status" :verdicts="verdicts" :focus="focus" />
  </div>
</template>

<style scoped>
.ch6-strip {
  margin: 0.5rem 0 0.9rem;
}
.ch6-strip :deep(.hyp-tile) {
  height: 3.4rem;
}
</style>
