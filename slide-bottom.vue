<script setup lang="ts">
import { computed } from 'vue'
import { useSlideContext } from '@slidev/client'

// Slide number for Q&A ("back to 34"). Hidden on full-bleed slides.
const { $page, $frontmatter } = useSlideContext()
const hidden = computed(() => ['cover', 'section', 'end'].includes($frontmatter?.layout))
</script>

<template>
  <div v-if="!hidden" class="deck-page-no" aria-hidden="true">
    {{ $page }}
  </div>
</template>
