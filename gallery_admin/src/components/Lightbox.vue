/** Full-screen image viewer with keyboard navigation and edit entry point. */
<script setup lang="ts">
import { computed, ref, watch, nextTick } from 'vue'
import { useGalleryStore } from '@/composables/useGalleryStore'
import { photoUrl } from '@/services/galleryApi'

const { state, closeLightbox, toggleFavorite } = useGalleryStore()
const lightboxEl = ref<HTMLElement | null>(null)

const current = computed(() => {
  if (state.lightboxIndex === null) return null
  return state.lightboxPhotos[state.lightboxIndex] ?? null
})

function prev() {
  if (state.lightboxIndex !== null && state.lightboxIndex > 0) state.lightboxIndex--
}

function next() {
  if (state.lightboxIndex !== null && state.lightboxIndex < state.lightboxPhotos.length - 1) state.lightboxIndex++
}

function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape') closeLightbox()
  if (e.key === 'ArrowLeft') prev()
  if (e.key === 'ArrowRight') next()
}

const currentTags = computed(() => {
  if (!current.value) return []
  return state.index.textTags.filter((t) => current.value!.textTagIds.includes(t.id))
})

function openEdit() {
  if (!current.value) return
  const id = current.value.id
  closeLightbox()
  state.rightPanel = { type: 'photo', id }
}

watch(current, async (c) => {
  if (c) await nextTick()
  lightboxEl.value?.focus()
})
</script>

<template>
  <Teleport to="body">
    <div
      v-if="current"
      ref="lightboxEl"
      class="lightbox"
      tabindex="0"
      @keydown="onKey"
      @click.self="closeLightbox"
    >
      <button class="close" @click="closeLightbox">✕</button>
      <button class="nav prev" @click="prev">‹</button>
      <img
        :src="photoUrl(current.filename)"
        :alt="current.filename"
        :style="{ transform: `rotate(${current.rotation}deg)` }"
      />
      <button class="nav next" @click="next">›</button>
      <div class="toolbar">
        <button class="btn" @click="openEdit">Modifier</button>
        <button class="btn" @click="toggleFavorite([current.id])">
          {{ current.favorite ? '♥' : '♡' }} Favori
        </button>
        <div v-if="currentTags.length" class="tag-btns">
          <span
            v-for="tag in currentTags"
            :key="tag.id"
            class="tag-pill"
            :style="{ borderColor: tag.color, color: tag.color }"
          >{{ tag.name }}</span>
        </div>
      </div>
      <span class="counter">{{ (state.lightboxIndex ?? 0) + 1 }} / {{ state.lightboxPhotos.length }}</span>
    </div>
  </Teleport>
</template>

<style scoped>
.lightbox {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.92);
  z-index: 200;
  display: flex;
  align-items: center;
  justify-content: center;
  outline: none;
}

.lightbox img {
  max-width: 85vw;
  max-height: 80vh;
  object-fit: contain;
}

.close {
  position: absolute;
  top: 16px;
  right: 16px;
  font-size: 24px;
  color: #fff;
  z-index: 1;
}

.nav {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  font-size: 48px;
  color: #fff;
  padding: 16px;
  opacity: 0.7;
}

.nav:hover { opacity: 1; }
.prev { left: 8px; }
.next { right: 8px; }

.toolbar {
  position: absolute;
  bottom: 24px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  justify-content: center;
  max-width: 90vw;
}

.tag-btns { display: flex; gap: 6px; flex-wrap: wrap; justify-content: center; }
.tag-pill {
  padding: 4px 10px;
  font-size: 12px;
  border: 1px solid;
  border-radius: 999px;
  background: rgba(0, 0, 0, 0.35);
}

.counter {
  position: absolute;
  top: 20px;
  left: 20px;
  color: #fff;
  font-size: 13px;
}
</style>
