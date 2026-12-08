<script setup lang="ts">
/**
 * The six competing hypotheses from X6 (why Soft-load loses to Aux).
 * Tiles keep fixed positions (H1–H6); their status changes as Ch6 rules
 * each one in or out, so the board doubles as the chapter's progress map.
 *
 *   <HypothesisBoard />                                     all open
 *   <HypothesisBoard :status="{ H2: 'unsupported' }" focus="H3" vt />
 *
 * With `vt`, each tile carries view-transition-name `hyp-Hn`; a
 * <HypothesisChip id="H3" /> on the next slide then grows out of its tile.
 * Never put the board and a chip with the same id on one slide.
 *
 * `compact` turns the board into a one-row strip (id + one-line verdict from
 * STATUS_SHORT; `verdicts` is ignored) for each Ch6 detail slide; consecutive slides then morph tile by tile as
 * statuses change.
 */
import { computed } from 'vue'
import { HYPOTHESES, STATUS_SHORT, STATUS_TEXT } from './hypotheses'
import type { HypId, HypStatus } from './hypotheses'

const props = withDefaults(defineProps<{
  status?: Partial<Record<HypId, HypStatus>>
  /** Short verdict per tile, overrides the status default */
  verdicts?: Partial<Record<HypId, string>>
  focus?: HypId | HypId[] | null
  /** Ids to show; others are not rendered (keeps grid positions) */
  only?: HypId[] | null
  compact?: boolean
  vt?: boolean
}>(), {
  status: () => ({}),
  verdicts: () => ({}),
  focus: null,
  only: null,
  compact: false,
  vt: false,
})

const focusList = computed<HypId[]>(() => (props.focus == null ? [] : Array.isArray(props.focus) ? props.focus : [props.focus]))

const tiles = computed(() => HYPOTHESES.map((h) => {
  const st = props.status[h.id] ?? 'open'
  return {
    ...h,
    st,
    verdict: props.compact ? STATUS_SHORT[st] : (props.verdicts[h.id] ?? STATUS_TEXT[st]),
    dim: focusList.value.length > 0 && !focusList.value.includes(h.id),
    hidden: props.only != null && !props.only.includes(h.id),
  }
}))
</script>

<template>
  <div class="hyp-board" :class="{ compact }">
    <div
      v-for="t in tiles"
      :key="t.id"
      class="hyp-tile"
      :class="[`st-${t.st}`, { dim: t.dim, focus: focusList.includes(t.id), hidden: t.hidden }]"
      :style="vt && !t.hidden ? { viewTransitionName: `hyp-${t.id}` } : undefined"
    >
      <div class="hyp-head">
        <span class="hyp-id">{{ t.id }}</span>
        <span v-if="!compact" class="hyp-code">{{ t.code }}</span>
      </div>
      <div v-if="!compact" class="hyp-title">{{ t.title }}</div>
      <div v-if="t.verdict" class="hyp-verdict">{{ t.verdict }}</div>
    </div>
  </div>
</template>

<style scoped>
.hyp-board {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.9rem;
  width: 100%;
}

.hyp-tile {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  min-height: 7.4rem;
  padding: 0.95rem 1.1rem;
  border: 1px solid var(--google-border);
  border-radius: 1rem;
  background: white;
  transition: opacity var(--dur-step) var(--ease-standard), background-color var(--dur-step), border-color var(--dur-step);
}

.compact {
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 0.5rem;
}

.compact .hyp-tile {
  min-height: 0;
  gap: 0.1rem;
  padding: 0.4rem 0.7rem;
  border-radius: 0.7rem;
}

.compact .hyp-id {
  font-size: 16px;
}

.compact .hyp-verdict {
  margin-top: 0;
  overflow: hidden;
  font-size: 12.5px;
  line-height: 1.3;
  white-space: nowrap;
}

.hyp-tile.hidden {
  visibility: hidden;
}

.hyp-tile.dim {
  opacity: 0.4;
}

.hyp-tile.focus {
  border-color: var(--viz-ink);
  box-shadow: 0 1px 2px rgb(0 0 0 / 0.05);
}

.hyp-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
}

.hyp-id {
  font-size: 20px;
  font-weight: 700;
}

.hyp-code {
  color: var(--google-muted);
  font-family: var(--slidev-code-font-family);
  font-size: 13px;
}

.hyp-title {
  font-size: 17px;
  line-height: 1.35;
}

.hyp-verdict {
  margin-top: auto;
  font-size: 14px;
  font-weight: 600;
}

.st-unsupported {
  background: var(--viz-band);
}

.st-unsupported .hyp-title,
.st-unsupported .hyp-verdict {
  color: var(--google-muted);
}

.st-localized {
  border-color: var(--viz-blue);
}

.st-localized .hyp-verdict {
  color: var(--google-blue-dark);
}

.st-fixed {
  border-color: var(--viz-green);
  background: var(--viz-green-soft);
}

.st-fixed .hyp-verdict {
  color: var(--google-green-dark);
}

.st-partial .hyp-verdict {
  color: var(--google-ink);
}
</style>
