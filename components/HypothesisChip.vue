<script setup lang="ts">
/**
 * One hypothesis as a compact header chip for its detail slide. Shares the
 * view-transition-name with its HypothesisBoard tile, so going from the board
 * to the detail slide moves the tile into this chip.
 *
 *   <HypothesisChip id="H3" />
 *   <HypothesisChip id="H3" status="unsupported" />
 */
import { computed } from 'vue'
import { HYPOTHESES, STATUS_TEXT } from './hypotheses'
import type { HypId, HypStatus } from './hypotheses'

const props = withDefaults(defineProps<{
  id: HypId
  status?: HypStatus
  verdict?: string
  vt?: boolean
}>(), {
  status: 'open',
  verdict: undefined,
  vt: true,
})

const h = computed(() => HYPOTHESES.find(x => x.id === props.id)!)
const verdictText = computed(() => props.verdict ?? STATUS_TEXT[props.status])
</script>

<template>
  <div
    class="hyp-chip"
    :class="`st-${status}`"
    :style="vt ? { viewTransitionName: `hyp-${id}` } : undefined"
  >
    <span class="hyp-chip-id">{{ h.id }}</span>
    <span class="hyp-chip-title">{{ h.title }}</span>
    <span class="hyp-chip-code">{{ h.code }}</span>
    <span v-if="verdictText" class="hyp-chip-verdict">{{ verdictText }}</span>
  </div>
</template>

<style scoped>
.hyp-chip {
  display: inline-flex;
  align-items: baseline;
  gap: 0.7rem;
  padding: 0.4rem 0.95rem;
  border: 1px solid var(--google-border);
  border-radius: 999px;
  background: white;
  font-size: 16px;
  transition: background-color var(--dur-step), border-color var(--dur-step);
}

.hyp-chip-id {
  font-weight: 700;
}

.hyp-chip-code {
  color: var(--google-muted);
  font-family: var(--slidev-code-font-family);
  font-size: 13px;
}

.hyp-chip-verdict {
  font-size: 14px;
  font-weight: 600;
}

.st-unsupported {
  background: var(--viz-band);
}

.st-unsupported .hyp-chip-verdict {
  color: var(--google-muted);
}

.st-localized {
  border-color: var(--viz-blue);
}

.st-localized .hyp-chip-verdict {
  color: var(--google-blue-dark);
}

.st-fixed {
  border-color: var(--viz-green);
  background: var(--viz-green-soft);
}

.st-fixed .hyp-chip-verdict {
  color: var(--google-green-dark);
}
</style>
