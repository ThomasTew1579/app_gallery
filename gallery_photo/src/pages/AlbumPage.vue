/** Single album view: hero cover, filters, masonry grid, lightbox, cart selection. */
<script setup lang="ts">
import { computed, ref, onMounted, onUnmounted, watch, nextTick } from 'vue'
import { RouterLink } from 'vue-router'
import { useGallery } from '@/composables/useGallery'
import type { Photo } from '@/types'

const props = defineProps<{ slug: string }>()
const {
  state,
  getAlbumByUrl,
  getAlbumPhotos,
  photoSrc,
  albumCoverSrc,
  toggleCartAlbum,
  toggleCartPhoto,
  addPhotosToCart,
  getTag,
} = useGallery()

const album = computed(() => getAlbumByUrl(props.slug))
const coverSrc = computed(() => (album.value ? albumCoverSrc(album.value) : ''))
const filterTag = ref('')
const filterPlace = ref('')
const filterDate = ref('')
const selectionMode = ref(false)
const selectedIds = ref<Set<string>>(new Set())
const lightboxIndex = ref<number | null>(null)
const showInfo = ref(false)
const visibleCount = ref(20)
const lightboxEl = ref<HTMLElement | null>(null)

const allPhotos = computed(() => (album.value ? getAlbumPhotos(album.value) : []))

const availableDates = computed(() => {
  const dates = new Set(allPhotos.value.map((p) => new Date(p.createdAt).toLocaleDateString('fr-FR')))
  return [...dates].sort().reverse()
})

const placesTree = computed(() => {
  const tree = new Map<string, Map<string, Set<string>>>()
  allPhotos.value.forEach((p) => {
    if (!p.location?.country) return
    if (!tree.has(p.location.country)) tree.set(p.location.country, new Map())
    const cities = tree.get(p.location.country)!
    if (!cities.has(p.location.city)) cities.set(p.location.city, new Set())
    if (p.location.place) cities.get(p.location.city)!.add(p.location.place)
  })
  return tree
})

const availableTags = computed(() => {
  const ids = new Set<string>()
  allPhotos.value.forEach((p) => p.textTagIds.forEach((id) => ids.add(id)))
  return state.index.textTags.filter((t) => ids.has(t.id))
})

const filteredPhotos = computed(() => {
  let photos = [...allPhotos.value]
  if (filterDate.value) {
    photos = photos.filter((p) => new Date(p.createdAt).toLocaleDateString('fr-FR') === filterDate.value)
  }
  if (filterTag.value) {
    photos = photos.filter((p) => p.textTagIds.includes(filterTag.value))
  }
  if (filterPlace.value) {
    const [country, city, place] = filterPlace.value.split('|')
    photos = photos.filter(
      (p) =>
        p.location?.country === country &&
        (!city || p.location?.city === city) &&
        (!place || p.location?.place === place),
    )
  }
  photos.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
  return photos
})

type GridItem = { type: 'sep'; label: string } | { type: 'photo'; photo: Photo; index: number }

const gridItems = computed((): GridItem[] => {
  const items: GridItem[] = []
  let lastDate = ''
  filteredPhotos.value.forEach((photo, index) => {
    const dateLabel = new Date(photo.createdAt).toLocaleDateString('fr-FR', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })
    if (dateLabel !== lastDate) {
      items.push({ type: 'sep', label: dateLabel })
      lastDate = dateLabel
    }
    items.push({ type: 'photo', photo, index })
  })
  return items
})

const visibleItems = computed(() => {
  let photoCount = 0
  const result: GridItem[] = []
  for (const item of gridItems.value) {
    if (item.type === 'sep') {
      result.push(item)
      continue
    }
    if (photoCount >= visibleCount.value) break
    result.push(item)
    photoCount++
  }
  return result
})

const currentPhoto = computed(() =>
  lightboxIndex.value !== null ? filteredPhotos.value[lightboxIndex.value] : null,
)

function resetFilters() {
  filterTag.value = ''
  filterPlace.value = ''
  filterDate.value = ''
}

watch(availableTags, (tags) => {
  if (filterTag.value && !tags.some((t) => t.id === filterTag.value)) {
    filterTag.value = ''
  }
})

function onScroll() {
  if (window.innerHeight + window.scrollY >= document.body.offsetHeight - 200) {
    visibleCount.value = Math.min(visibleCount.value + 16, filteredPhotos.value.length)
  }
}

function onKey(e: KeyboardEvent) {
  if (lightboxIndex.value === null) return
  if (e.key === 'Escape') {
    if (showInfo.value) showInfo.value = false
    else lightboxIndex.value = null
  }
  if (e.key === 'ArrowLeft' && lightboxIndex.value > 0) lightboxIndex.value--
  if (e.key === 'ArrowRight' && lightboxIndex.value < filteredPhotos.value.length - 1) lightboxIndex.value++
}

onMounted(() => {
  window.addEventListener('scroll', onScroll)
  window.addEventListener('keydown', onKey)
})
onUnmounted(() => {
  window.removeEventListener('scroll', onScroll)
  window.removeEventListener('keydown', onKey)
})

watch(currentPhoto, async (c) => {
  if (c) {
    await nextTick()
    lightboxEl.value?.focus()
  }
})

function onPhotoClick(photo: Photo, index: number) {
  if (selectionMode.value) {
    if (selectedIds.value.has(photo.id)) selectedIds.value.delete(photo.id)
    else selectedIds.value.add(photo.id)
    return
  }
  lightboxIndex.value = index
}

function validateSelection() {
  addPhotosToCart([...selectedIds.value])
  selectionMode.value = false
  selectedIds.value.clear()
  state.showCart = true
}

function isInCart(id: string) {
  return state.cartPhotoIds.includes(id)
}

function photoTags(photo: Photo) {
  return photo.textTagIds.slice(0, 3).map((id) => getTag(id)).filter(Boolean)
}
</script>

<template>
  <div v-if="!album" class="container not-found">
    <p>Album introuvable</p>
    <RouterLink to="/archive" class="btn outline">← Retour vers les albums</RouterLink>
  </div>

  <div v-else class="album-page">
    <section
      v-if="coverSrc"
      class="album-hero"
      :style="{ backgroundImage: `url(${coverSrc})` }"
    >
      <div class="hero-shade" aria-hidden="true" />
      <div class="hero-content container">
        <RouterLink to="/archive" class="back-link hero-back">← Retour vers les albums</RouterLink>
        <div class="hero-bottom">
          <div class="hero-text">
            <h1>{{ album.title }}</h1>
            <p v-if="album.subtitle" class="subtitle">{{ album.subtitle }}</p>
            <p v-if="album.description" class="desc">{{ album.description }}</p>
            <p v-if="album.eventDate" class="date">{{ album.eventDate }}</p>
          </div>
          <div class="actions">
            <button class="btn outline light" @click="toggleCartAlbum(album.id)">
              {{ state.cartAlbumIds.includes(album.id) ? '✓ Album sélectionné' : 'Sélectionner l\'album' }}
            </button>
            <button class="btn outline light" @click="selectionMode = !selectionMode">
              {{ selectionMode ? 'Mode sélection actif' : 'Sélection photos' }}
            </button>
          </div>
        </div>
      </div>
    </section>

    <header v-else class="album-header container">
      <RouterLink to="/archive" class="back-link">← Retour vers les albums</RouterLink>
      <div>
        <h1>{{ album.title }}</h1>
        <p v-if="album.subtitle" class="subtitle">{{ album.subtitle }}</p>
        <p v-if="album.description" class="desc">{{ album.description }}</p>
        <p v-if="album.eventDate" class="date">{{ album.eventDate }}</p>
      </div>
      <div class="actions">
        <button class="btn outline" @click="toggleCartAlbum(album.id)">
          {{ state.cartAlbumIds.includes(album.id) ? '✓ Album sélectionné' : 'Sélectionner l\'album' }}
        </button>
        <button class="btn outline" @click="selectionMode = !selectionMode">
          {{ selectionMode ? 'Mode sélection actif' : 'Sélection photos' }}
        </button>
      </div>
    </header>

    <div class="container album-body">
      <div v-if="selectionMode" class="selection-bar">
        <button class="btn outline" @click="selectionMode = false; selectedIds = new Set()">Quitter le mode sélection</button>
        <button class="btn" @click="validateSelection">Valider ({{ selectedIds.size }})</button>
      </div>

      <div class="filters">
      <select v-model="filterDate">
        <option value="">Toutes les dates</option>
        <option v-for="d in availableDates" :key="d" :value="d">{{ d }}</option>
      </select>
      <select v-model="filterTag">
        <option value="">Tous les tags</option>
        <option v-for="t in availableTags" :key="t.id" :value="t.id">{{ t.name }}</option>
      </select>
      <select v-model="filterPlace">
        <option value="">Tous les lieux</option>
        <template v-for="[country, cities] in placesTree" :key="country">
          <option :value="`${country}|`">{{ country }}</option>
          <template v-for="[city, places] in cities" :key="city">
            <option :value="`${country}|${city}|`">— {{ city }}</option>
            <option v-for="place in places" :key="place" :value="`${country}|${city}|${place}`">—— {{ place }}</option>
          </template>
        </template>
      </select>
      <button class="btn outline" @click="resetFilters">Reset</button>
    </div>

    <div class="photo-masonry">
      <template v-for="(item, i) in visibleItems" :key="i">
        <div v-if="item.type === 'sep'" class="date-sep">{{ item.label }}</div>
        <div
          v-else
          class="item card-hover"
          :class="{
            selected: isInCart(item.photo.id),
            selecting: selectionMode && selectedIds.has(item.photo.id),
          }"
          @click="onPhotoClick(item.photo, item.index)"
        >
          <img
            :src="photoSrc(item.photo.filename)"
            :alt="item.photo.filename"
            loading="lazy"
            :style="{ transform: `rotate(${item.photo.rotation}deg)` }"
          />
          <div class="card-overlay">
            <span class="card-title">{{ album.title }}</span>
            <span class="card-date">{{ new Date(item.photo.createdAt).toLocaleDateString('fr-FR') }}</span>
            <div class="card-tags">
              <span
                v-for="tag in photoTags(item.photo)"
                :key="tag!.id"
                class="tag-pill"
                :style="{ borderColor: tag!.color, color: tag!.color }"
              >{{ tag!.name }}</span>
            </div>
          </div>
        </div>
      </template>
    </div>
    </div>

    <Teleport to="body">
      <div
        v-if="currentPhoto"
        ref="lightboxEl"
        class="lightbox"
        tabindex="0"
        @click.self="lightboxIndex = null"
      >
        <button class="lb-close" @click="lightboxIndex = null">✕</button>
        <button class="lb-nav prev" @click="lightboxIndex = Math.max(0, (lightboxIndex ?? 0) - 1)">‹</button>
        <img :src="photoSrc(currentPhoto.filename)" :alt="currentPhoto.filename" />
        <button class="lb-nav next" @click="lightboxIndex = Math.min(filteredPhotos.length - 1, (lightboxIndex ?? 0) + 1)">›</button>
        <div class="lb-toolbar">
          <button class="btn outline light" @click="showInfo = true">Infos</button>
          <label class="toggle-check light" :class="{ checked: isInCart(currentPhoto.id) }">
            <input type="checkbox" :checked="isInCart(currentPhoto.id)" @change="toggleCartPhoto(currentPhoto.id)" />
            <span>Panier</span>
          </label>
        </div>
      </div>
    </Teleport>

    <Teleport to="body">
      <div v-if="showInfo && currentPhoto" class="modal-overlay info-overlay" @click.self="showInfo = false">
        <div class="modal">
          <button class="modal-close" @click="showInfo = false">✕</button>
          <h3>{{ currentPhoto.filename }}</h3>
          <p>Date : {{ new Date(currentPhoto.createdAt).toLocaleString('fr-FR') }}</p>
          <p>Dimensions : {{ currentPhoto.width }}×{{ currentPhoto.height }}</p>
          <p v-if="currentPhoto.location">
            Lieu : {{ currentPhoto.location.country }}, {{ currentPhoto.location.city }}, {{ currentPhoto.location.place }}
          </p>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.not-found { padding: 64px 20px; text-align: center; }
.album-page { padding-bottom: 64px; }

.back-link {
  display: inline-block;
  font-size: 13px;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--text-muted);
}

.back-link:hover { color: var(--text); }

.album-hero {
  position: relative;
  min-height: 42vh;
  background: #222 center/cover no-repeat;
}

.hero-shade {
  position: absolute;
  inset: 0;
  background: linear-gradient(transparent 15%, rgba(0, 0, 0, 0.75));
  pointer-events: none;
  z-index: 1;
}

.hero-content {
  position: relative;
  z-index: 2;
  min-height: 42vh;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 32px 20px;
  color: #fff;
}

.hero-back {
  color: #fff;
  opacity: 0.9;
}

.hero-back:hover { color: #fff; opacity: 1; }

.hero-bottom {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 24px;
  flex-wrap: wrap;
  margin-top: auto;
  padding-top: 48px;
}

.hero-text,
.hero-text h1,
.hero-text .subtitle,
.hero-text .desc,
.hero-text .date {
  color: #fff;
}

.hero-text h1 { font-weight: 300; font-size: clamp(1.75rem, 4vw, 2.5rem); }
.hero-text .subtitle { margin-top: 4px; opacity: 0.9; }
.hero-text .desc { margin-top: 12px; line-height: 1.6; max-width: 600px; opacity: 0.9; }
.hero-text .date { margin-top: 8px; font-size: 13px; opacity: 0.75; }

.album-body { padding: 24px 20px 0; }

.album-header {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: flex-start;
  gap: 24px;
  margin-bottom: 24px;
  padding-top: 24px;
}

.album-header .back-link {
  flex: 0 0 100%;
  margin-bottom: 0;
}

h1 { font-weight: 300; font-size: 2rem; }
.subtitle { color: var(--text-muted); margin-top: 4px; }
.desc { margin-top: 12px; line-height: 1.6; max-width: 600px; }
.date { margin-top: 8px; font-size: 13px; color: var(--text-muted); }
.actions { display: flex; gap: 8px; flex-wrap: wrap; }

.selection-bar, .filters {
  display: flex;
  gap: 8px;
  align-items: center;
  margin-bottom: 16px;
  flex-wrap: wrap;
}

.filters select {
  padding: 8px 12px;
  border: 1px solid var(--border);
  border-radius: 4px;
  background: var(--surface);
  font-size: 13px;
}

.date-sep {
  column-span: all;
  width: 100%;
  padding: 16px 0 8px;
  font-size: 13px;
  font-weight: 500;
  letter-spacing: 0.04em;
  color: var(--text-muted);
  border-bottom: 1px solid var(--border);
  margin-bottom: 8px;
}

.lightbox {
  position: fixed;
  inset: 0;
  background: rgba(0,0,0,0.92);
  z-index: 300;
  display: flex;
  align-items: center;
  justify-content: center;
  outline: none;
}

.lightbox img { max-width: 90vw; max-height: 85vh; object-fit: contain; }

.lb-close { position: absolute; top: 16px; right: 16px; color: #fff; font-size: 24px; z-index: 1; }
.lb-nav { position: absolute; top: 50%; transform: translateY(-50%); color: #fff; font-size: 48px; padding: 16px; z-index: 1; }
.lb-nav.prev { left: 8px; }
.lb-nav.next { right: 8px; }

.lb-toolbar {
  position: absolute;
  bottom: 24px;
  display: flex;
  gap: 16px;
  align-items: center;
  z-index: 1;
}

.btn.light { color: #fff; border-color: rgba(255,255,255,0.4); }

.info-overlay { z-index: 400; }
</style>
