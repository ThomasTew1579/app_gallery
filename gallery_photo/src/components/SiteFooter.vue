/** Footer block from index.json (links and text). */
<script setup lang="ts">
import { computed } from 'vue'
import { useGallery } from '@/composables/useGallery'
import type { FooterBlock } from '@/types'

const { state } = useGallery()

const footer = computed(() =>
  state.index.homepage?.find((b) => b.type === 'footer') as FooterBlock | undefined,
)
</script>

<template>
  <footer v-if="footer" class="site-footer">
    <div class="container">
      <p>{{ footer.text }}</p>
      <div class="footer-links">
        <a v-for="(l, i) in footer.links" :key="i" :href="l.url">{{ l.label }}</a>
      </div>
    </div>
  </footer>
</template>

<style scoped>
.site-footer {
  border-top: 1px solid var(--border);
  padding: 32px 0;
  margin-top: auto;
  text-align: center;
  font-size: 13px;
  color: var(--text-muted);
}

.footer-links {
  display: flex;
  gap: 16px;
  justify-content: center;
  margin-top: 12px;
  flex-wrap: wrap;
}
</style>
