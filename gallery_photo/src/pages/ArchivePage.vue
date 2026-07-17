/** Album listing with filters and optional random photo discovery mode. */
<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { useGallery } from '@/composables/useGallery'
import type { Photo } from '@/types'

const { state, visibleAlbums, photoSrc, getAlbumTags, albumCoverSrc, getAlbumPhotos } = useGallery()

const filterDate = ref('')
const filterTag = ref('')
const filterPlace = ref('')
const randomMode = ref(false)

const availableDates = computed(() => {
  const dates = new Set(visibleAlbums.value.map((a) => a.eventDate).filter(Boolean))
  return [...dates].sort().reverse()
})

const placesTree = computed(() => {
  const tree = new Map<string, Map<string, Set<string>>>()
  state.index.photos.forEach((p) => {
    if (!p.location?.country) return
    if (!tree.has(p.location.country)) tree.set(p.location.country, new Map())
    const cities = tree.get(p.location.country)!
    if (!cities.has(p.location.city)) cities.set(p.location.city, new Set())
    if (p.location.place) cities.get(p.location.city)!.add(p.location.place)
  })
  return tree
})

const filteredAlbums = computed(() => {
  let list = [...visibleAlbums.value]
  if (filterDate.value) list = list.filter((a) => a.eventDate === filterDate.value)
  if (filterTag.value) list = list.filter((a) => a.textTagIds.includes(filterTag.value))
  if (filterPlace.value) {
    const [country, city, place] = filterPlace.value.split('|')
    list = list.filter((a) =>
      getAlbumPhotos(a).some(
        (p) =>
          p.location?.country === country &&
          (!city || p.location?.city === city) &&
          (!place || p.location?.place === place),
      ),
    )
  }
  return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
})

const randomPhotos = computed((): Photo[] => {
  if (!randomMode.value) return []
  const all = state.index.photos
  return [...all].sort(() => Math.random() - 0.5).slice(0, 12)
})

function albumCover(albumId: string) {
  const album = state.index.albums.find((a) => a.id === albumId)
  return album ? albumCoverSrc(album) : ''
}

function resetFilters() {
  filterDate.value = ''
  filterTag.value = ''
  filterPlace.value = ''
  randomMode.value = false
}
</script>

<template>
  <div class="archive container">
    <h1>Albums</h1>

    <div class="filters">
      <select v-model="filterDate">
        <option value="">Toutes les dates</option>
        <option v-for="d in availableDates" :key="d" :value="d">{{ d }}</option>
      </select>
      <select v-model="filterTag">
        <option value="">Tous les tags</option>
        <option v-for="t in state.index.textTags" :key="t.id" :value="t.id">{{ t.name }}</option>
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
      <button
        class="btn outline random"
        :class="{ active: randomMode }"
        title="Affiche aléatoirement une sélection pour découvrir l'ensemble du travail"
        @click="randomMode = !randomMode"
      >Aléatoire</button>
      <button class="btn outline" @click="resetFilters">Reset</button>
    </div>

    <div v-if="randomMode" class="random-grid">
      <div v-for="p in randomPhotos" :key="p.id" class="card-hover random-card">
        <img :src="photoSrc(p.filename)" :alt="p.filename" />
      </div>
    </div>

    <div v-else class="album-grid">
      <RouterLink
        v-for="album in filteredAlbums"
        :key="album.id"
        :to="`/album/${album.url}`"
        class="album-card card-hover"
      >
        <div class="img-wrap">
          <img v-if="albumCover(album.id)" :src="albumCover(album.id)" alt="" />
          <div v-else class="placeholder" />
          <div class="card-overlay">
            <span class="card-title">{{ album.title }}</span>
            <span v-if="album.eventDate" class="card-date">{{ album.eventDate }}</span>
            <div class="card-tags">
              <span
                v-for="tag in getAlbumTags(album)"
                :key="tag.id"
                class="tag-pill"
                :style="{ borderColor: tag.color, color: tag.color }"
              >{{ tag.name }}</span>
            </div>
          </div>
        </div>
      </RouterLink>
    </div>

    <p v-if="!filteredAlbums.length && !randomMode" class="empty">Aucun album</p>
  </div>
</template>

<style scoped>
.archive { padding: 40px 20px 64px; }
h1 { font-weight: 300; font-size: 2rem; margin-bottom: 24px; }

.filters {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 32px;
}

.filters select {
  padding: 8px 12px;
  border: 1px solid var(--border);
  border-radius: 4px;
  background: var(--surface);
  font-size: 13px;
}

.random.active { background: var(--accent); color: #fff; border-color: var(--accent); }

.img-wrap {
  position: relative;
  overflow: hidden;
}

.album-card .img-wrap img,
.placeholder {
  width: 100%;
  aspect-ratio: 4/3;
  object-fit: cover;
  display: block;
}

.placeholder { background: var(--border); }

.random-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  gap: 8px;
}

.random-card img {
  width: 100%;
  aspect-ratio: 1;
  object-fit: cover;
  border-radius: 4px;
  display: block;
}

.empty { color: var(--text-muted); text-align: center; padding: 48px; }
</style>
