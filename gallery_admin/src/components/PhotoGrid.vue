/** Masonry photo grid with selection, date separators, and lightbox trigger. */
<script setup lang="ts">
import { computed } from 'vue'
import { useGalleryStore } from '@/composables/useGalleryStore'
import { photoUrl } from '@/services/galleryApi'
import type { Photo } from '@/types'

const { state, visiblePhotos, toggleSelect, openLightbox } = useGalleryStore()

const gridStyle = computed(() => ({
  gridTemplateColumns: `repeat(${state.gridColumns}, 1fr)`,
}))

function formatSep(date: string, mode: typeof state.dateSeparator): string {
  const d = new Date(date)
  if (mode === 'year') return String(d.getFullYear())
  if (mode === 'month') return d.toLocaleDateString('fr-FR', { year: 'numeric', month: 'long' })
  if (mode === 'day') return d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
  return ''
}

type GridItem =
  | { type: 'sep'; label: string; level?: 'city' | 'place' }
  | { type: 'photo'; photo: Photo; index: number }

const gridItems = computed((): GridItem[] => {
  const nav = state.navView
  const photos = visiblePhotos.value
  const items: GridItem[] = []

  if (nav.kind === 'places' && nav.country) {
    let lastCity = ''
    let lastPlace = ''

    photos.forEach((photo, index) => {
      const city = photo.location?.city || 'Sans ville'
      const place = photo.location?.place || 'Sans lieu'

      if (!nav.city) {
        if (city !== lastCity) {
          items.push({ type: 'sep', label: city, level: 'city' })
          lastCity = city
          lastPlace = ''
        }
        if (place !== lastPlace) {
          items.push({ type: 'sep', label: place, level: 'place' })
          lastPlace = place
        }
      } else if (!nav.place) {
        if (place !== lastPlace) {
          items.push({ type: 'sep', label: place, level: 'place' })
          lastPlace = place
        }
      }

      items.push({ type: 'photo', photo, index })
    })
    return items
  }

  let lastSep = ''
  photos.forEach((photo, index) => {
    if (state.dateSeparator !== 'all') {
      const sep = formatSep(photo.createdAt, state.dateSeparator)
      if (sep !== lastSep) {
        items.push({ type: 'sep', label: sep })
        lastSep = sep
      }
    }
    items.push({ type: 'photo', photo, index })
  })
  return items
})

const showPlacesPrompt = computed(
  () => state.navView.kind === 'places' && !state.navView.country,
)

const singleSelectedId = computed(() =>
  state.selectedPhotoIds.size === 1 ? [...state.selectedPhotoIds][0] : null,
)

function onClick(e: MouseEvent, photo: Photo) {
  toggleSelect(photo.id, e.ctrlKey || e.metaKey)
}

function onDblClick(index: number) {
  openLightbox(visiblePhotos.value, index)
}

function onDragStart(e: DragEvent, photo: Photo) {
  const ids = state.selectedPhotoIds.has(photo.id)
    ? [...state.selectedPhotoIds]
    : [photo.id]
  e.dataTransfer?.setData('photoIds', JSON.stringify(ids))
}
</script>

<template>
  <div v-if="showPlacesPrompt" class="places-prompt">
    <p>Sélectionnez un pays dans la sidebar Places</p>
  </div>

  <div v-else class="grid" :style="gridStyle">
    <template v-for="(item, i) in gridItems" :key="i">
      <div
        v-if="item.type === 'sep'"
        class="separator-label"
        :class="item.level"
      >{{ item.label }}</div>
      <div
        v-else
        class="cell"
        :class="{ selected: state.selectedPhotoIds.has(item.photo.id) }"
        draggable="true"
        @click="onClick($event, item.photo)"
        @dblclick="onDblClick(item.index)"
        @dragstart="onDragStart($event, item.photo)"
      >
        <img
          :src="photoUrl(item.photo.filename)"
          :alt="item.photo.filename"
          :style="{ transform: `rotate(${item.photo.rotation}deg)`, objectFit: state.coverMode ? 'cover' : 'contain' }"
        />
        <svg v-if="item.photo.favorite" class="heart" viewBox="0 0 24 24" fill="#ef4444">
          <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
        </svg>
        <button
          v-if="singleSelectedId === item.photo.id"
          class="edit-hover"
          @click.stop="state.rightPanel = { type: 'photo', id: item.photo.id }"
        >Modifier</button>
      </div>
    </template>
    <p v-if="!gridItems.length" class="empty">Aucune photo</p>
  </div>
</template>

<style scoped>
.grid {
  display: grid;
  gap: 4px;
  padding: 12px;
}

.cell {
  position: relative;
  aspect-ratio: 1;
  overflow: hidden;
  border-radius: 4px;
  background: var(--surface2);
  cursor: pointer;
  border: 2px solid transparent;
}

.cell.selected { border-color: var(--accent); }

.cell:hover .edit-hover { opacity: 1; }

.edit-hover {
  position: absolute;
  bottom: 6px;
  right: 6px;
  padding: 3px 8px;
  font-size: 10px;
  font-weight: 600;
  background: rgba(0, 0, 0, 0.8);
  color: #fff;
  border: none;
  border-radius: 4px;
  opacity: 0;
  transition: opacity 0.15s;
  cursor: pointer;
  pointer-events: auto;
  z-index: 2;
}

.cell img {
  width: 100%;
  height: 100%;
  display: block;
}

.heart {
  position: absolute;
  top: 6px;
  right: 6px;
  width: 18px;
  height: 18px;
  filter: drop-shadow(0 1px 2px rgba(0,0,0,0.6));
}

.empty, .places-prompt {
  grid-column: 1 / -1;
  text-align: center;
  color: var(--text-muted);
  padding: 48px;
}

.places-prompt { padding: 48px 12px; }

.separator-label.city {
  font-size: 14px;
  font-weight: 600;
  padding-top: 16px;
}

.separator-label.place {
  font-size: 12px;
  font-weight: 500;
  color: var(--text-muted);
  padding-left: 8px;
}
</style>
