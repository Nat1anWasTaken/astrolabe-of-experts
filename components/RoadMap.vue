<script setup lang="ts">
/**
 * The talk's route: Ch1–Ch7 on one line, grouped by the question each part
 * answers. Ch0 shows it large; every section divider shows it small with the
 * current chapter lit. With `vt`, consecutive slides morph the map in place.
 *
 *   <RoadMap />                          overview, all chapters equal
 *   <RoadMap current="ch3" dark vt />    on a blue section slide
 *   <RoadMap :at="$clicks" />            reveal parts one click at a time
 */
import { computed } from 'vue'

type Ch = 'ch1' | 'ch2' | 'ch3' | 'ch4' | 'ch5' | 'ch6' | 'ch7'

const props = withDefaults(defineProps<{
  current?: Ch | null
  dark?: boolean
  /** Show the question each part answers */
  questions?: boolean
  /** Reveal parts up to this index (0 = first part only) */
  at?: number
  vt?: boolean
}>(), {
  current: null,
  dark: false,
  questions: true,
  at: 99,
  vt: false,
})

const PARTS: { q: string, chapters: { id: Ch, label: string, codes: string }[] }[] = [
  {
    q: '',
    chapters: [{ id: 'ch1', label: '共同語言', codes: 'MoE 與量尺' }],
  },
  {
    q: '學一個 router 值多少？',
    chapters: [{ id: 'ch2', label: '14 種 router', codes: '建立比較座標' }],
  },
  {
    q: '拿掉 router 可行嗎？',
    chapters: [
      { id: 'ch3', label: 'AoE 的前提', codes: 'norm 可信嗎？' },
      { id: 'ch4', label: '架構補救', codes: '補得回差距嗎？' },
    ],
  },
  {
    q: '更準的平衡目標，為何更差？',
    chapters: [
      { id: 'ch5', label: '平衡的意外', codes: '更平衡卻更差' },
      { id: 'ch6', label: '六個可能原因', codes: '排除與修正' },
    ],
  },
  {
    q: '',
    chapters: [{ id: 'ch7', label: '結論與下一步', codes: '' }],
  },
]

const order: Ch[] = ['ch1', 'ch2', 'ch3', 'ch4', 'ch5', 'ch6', 'ch7']
const currentIdx = computed(() => (props.current ? order.indexOf(props.current) : -1))

function state(id: Ch) {
  if (currentIdx.value < 0)
    return 'idle'
  const i = order.indexOf(id)
  return i < currentIdx.value ? 'past' : i === currentIdx.value ? 'now' : 'next'
}
</script>

<template>
  <div class="roadmap" :class="{ dark }" :style="vt ? { viewTransitionName: 'roadmap' } : undefined">
    <div
      v-for="(part, pi) in PARTS"
      :key="pi"
      class="rm-part"
      :class="{ hidden: pi > at }"
      :style="{ gridColumn: `span ${part.chapters.length}` }"
    >
      <div v-if="questions" class="rm-q">{{ part.q }}</div>
      <div class="rm-chapters">
        <div v-for="c in part.chapters" :key="c.id" class="rm-ch" :class="`rm-${state(c.id)}`">
          <div class="rm-bar" />
          <div class="rm-label">{{ c.label }}</div>
          <div v-if="c.codes" class="rm-codes">{{ c.codes }}</div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.roadmap {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  column-gap: 0.7rem;
  width: 100%;
  color: var(--google-ink);
}

.rm-part {
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
  min-width: 0;
  transition: opacity var(--dur-step) var(--ease-standard);
}

.rm-part.hidden {
  opacity: 0;
}

.rm-q {
  display: flex;
  align-items: flex-end;
  min-height: 2.6em;
  color: var(--google-muted);
  font-size: 14px;
  font-weight: 500;
  line-height: 1.3;
}

.rm-chapters {
  display: grid;
  grid-auto-columns: minmax(0, 1fr);
  grid-auto-flow: column;
  column-gap: 0.7rem;
}

.rm-ch {
  min-width: 0;
  transition: opacity var(--dur-step) var(--ease-standard);
}

.rm-bar {
  height: 6px;
  margin-bottom: 0.55rem;
  border-radius: 3px;
  background: var(--google-border);
  transition: background-color var(--dur-step) var(--ease-standard);
}

.rm-label {
  font-size: 16px;
  font-weight: 600;
  line-height: 1.3;
}

.rm-codes {
  margin-top: 0.2rem;
  color: var(--google-muted);
  font-size: 12.5px;
  font-variant-numeric: tabular-nums;
}

.rm-idle .rm-bar,
.rm-now .rm-bar {
  background: var(--google-blue);
}

.rm-past .rm-bar {
  background: var(--google-gray);
}

.rm-past,
.rm-next {
  opacity: 0.5;
}

/* on the blue section background */
.dark {
  color: white;
}

.dark .rm-q,
.dark .rm-codes {
  color: rgba(255, 255, 255, 0.78);
}

.dark .rm-bar {
  background: rgba(255, 255, 255, 0.3);
}

.dark .rm-now .rm-bar {
  background: white;
}

.dark .rm-past .rm-bar {
  background: rgba(255, 255, 255, 0.55);
}
</style>
