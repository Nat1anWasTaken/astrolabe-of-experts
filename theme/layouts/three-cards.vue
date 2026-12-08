<script setup lang="ts">
type Accent = 'blue' | 'red' | 'yellow' | 'green'

// Card icons render only when `cardNumbers` is given: numbering is kept for
// cards the talk refers back to by number, never as decoration.
const props = withDefaults(defineProps<{
  cardColors?: Accent[]
  cardNumbers?: string[]
}>(), {
  cardColors: () => ['blue', 'red', 'green'],
  cardNumbers: () => [],
})
</script>

<template>
  <div class="slidev-layout three-cards">
    <div class="google-layout-header">
      <slot />
    </div>
    <div class="google-card-grid">
      <div v-for="n in 3" :key="n" class="google-card">
        <div v-if="props.cardNumbers[n - 1]" class="google-card-icon" :class="props.cardColors[n - 1] || 'blue'">
          {{ props.cardNumbers[n - 1] }}
        </div>
        <slot :name="`card${n}`" />
      </div>
    </div>
  </div>
</template>
