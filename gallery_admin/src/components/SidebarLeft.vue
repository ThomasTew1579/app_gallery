/** Left navigation: library, imports, memories, places, albums, tags, pages. */
<script setup lang="ts">
import { computed } from 'vue'
import { useGalleryStore } from '@/composables/useGalleryStore'
import SidebarIcon from '@/components/SidebarIcon.vue'
import { isAdminAlbum } from '@/types'

const {
  state,
  setNav,
  createAlbum,
  createTextTag,
  getLocationCountries,
  getLocationCities,
  getLocationPlaces,
  sidebarAlbums,
} = useGalleryStore()

function editTag(tagId: string) {
  state.rightPanel = { type: 'tag', id: tagId }
}

const countries = computed(() => getLocationCountries())

function isPlacesActive(country?: string, city?: string, place?: string) {
  const nav = state.navView
  if (nav.kind !== 'places') return false
  if (place) return nav.country === country && nav.city === city && nav.place === place
  if (city) return nav.country === country && nav.city === city && !nav.place
  if (country) return nav.country === country && !nav.city && !nav.place
  return !nav.country
}

function toggleSection(name: string) {
  state.sidebarSections[name] = !state.sidebarSections[name]
}

function onAlbumDrop(e: DragEvent, albumId: string) {
  e.preventDefault()
  const raw = e.dataTransfer?.getData('photoIds')
  if (!raw) return
  const { movePhotosToAlbum } = useGalleryStore()
  movePhotosToAlbum(JSON.parse(raw), albumId)
}

const memoryDays = computed(() => {
  const nav = state.navView
  if (nav.kind !== 'memories') return []
  const map = new Map<number, number>()
  state.index.photos.forEach((p) => {
    const d = new Date(p.createdAt)
    if (nav.mode === 'year' && d.getFullYear() !== nav.year) return
    if (nav.mode === 'month' && (d.getFullYear() !== nav.year || d.getMonth() !== nav.month)) return
    const day = d.getDate()
    map.set(day, (map.get(day) ?? 0) + 1)
  })
  return [...map.entries()].sort((a, b) => a[0] - b[0])
})

function newAlbum() {
  const title = prompt('Titre de l\'album')?.trim()
  if (title) createAlbum(title)
}

function newTag() {
  const name = prompt('Nom du tag')?.trim()
  if (name) {
    const tag = createTextTag(name)
    state.rightPanel = { type: 'tag', id: tag.id }
  }
}
</script>

<template>
  <aside class="sidebar">
    <div class="section">
      <div class="accordion-header" @click="toggleSection('Photos')">
        Photos <span>{{ state.sidebarSections.Photos ? '▾' : '▸' }}</span>
      </div>
      <template v-if="state.sidebarSections.Photos">
        <div class="sidebar-item" :class="{ active: state.navView.kind === 'library' }" @click="setNav({ kind: 'library' })">
          <SidebarIcon name="image" /> Library
        </div>
        <div class="sidebar-item" :class="{ active: state.navView.kind === 'imports' }" @click="setNav({ kind: 'imports' })">
          <SidebarIcon name="import" /> Imports
        </div>
        <div
          class="sidebar-item"
          :class="{ active: state.navView.kind === 'memories' }"
          @click="setNav({ kind: 'memories', year: new Date().getFullYear(), month: new Date().getMonth(), mode: 'month' })"
        >
          <SidebarIcon name="clock" /> Memories
        </div>
      </template>
    </div>

    <div class="section">
      <div class="accordion-header" @click="toggleSection('Places')">
        Places <span>{{ state.sidebarSections.Places ? '▾' : '▸' }}</span>
      </div>
      <template v-if="state.sidebarSections.Places">
        <p v-if="!countries.length" class="empty-places">Aucun lieu</p>
        <template v-for="country in countries" :key="country">
          <div
            class="sidebar-item place-l1"
            :class="{ active: isPlacesActive(country) }"
            @click="setNav({ kind: 'places', country })"
          >
            <SidebarIcon name="pin" /> {{ country }}
          </div>
          <template v-if="state.navView.kind === 'places' && state.navView.country === country">
            <template v-for="city in getLocationCities(country)" :key="city">
              <div
                class="sidebar-item place-l2"
                :class="{ active: isPlacesActive(country, city) }"
                @click="setNav({ kind: 'places', country, city })"
              >
                <SidebarIcon name="pin" /> {{ city }}
              </div>
              <template v-if="state.navView.city === city">
                <div
                  v-for="place in getLocationPlaces(country, city)"
                  :key="place"
                  class="sidebar-item place-l3"
                  :class="{ active: isPlacesActive(country, city, place) }"
                  @click="setNav({ kind: 'places', country, city, place })"
                >
                  <SidebarIcon name="pin" /> {{ place }}
                </div>
              </template>
            </template>
          </template>
        </template>
      </template>
    </div>

    <div class="section">
      <div class="accordion-header" @click="toggleSection('Album')">
        Album <span>{{ state.sidebarSections.Album ? '▾' : '▸' }}</span>
      </div>
      <template v-if="state.sidebarSections.Album">
        <div
          v-for="album in sidebarAlbums()"
          :key="album.id"
          class="sidebar-item"
          :class="{ active: state.navView.kind === 'album' && state.navView.albumId === album.id }"
          @dragover.prevent
          @drop="onAlbumDrop($event, album.id)"
          @click="setNav({ kind: 'album', albumId: album.id })"
        >
          <span class="item-label">
            <SidebarIcon :name="isAdminAlbum(album) ? 'gear' : 'folder'" />
            {{ album.title }}
            <span v-if="isAdminAlbum(album)" class="badge sys" title="Album système">⚙</span>
            <span v-else-if="album.hiddenFromArchive" class="badge hidden" title="Masqué archive">🔒</span>
          </span>
          <button
            class="edit-btn"
            @click.stop="state.rightPanel = { type: 'album', id: album.id }"
          >✎</button>
        </div>
        <button class="sidebar-add" @click="newAlbum">+ Créer album</button>
      </template>
    </div>

    <div class="section">
      <div class="accordion-header" @click="toggleSection('Tags')">
        Tags <span>{{ state.sidebarSections.Tags ? '▾' : '▸' }}</span>
      </div>
      <template v-if="state.sidebarSections.Tags">
        <div v-for="tag in state.index.textTags" :key="tag.id" class="sidebar-item">
          <span class="item-label">
            <SidebarIcon name="tag" />
            <span class="tag-dot" :style="{ background: tag.color }" />
            {{ tag.name }}
          </span>
          <button class="edit-btn" @click.stop="editTag(tag.id)">✎</button>
        </div>
        <button class="sidebar-add" @click="newTag">+ Créer tag</button>
      </template>
    </div>

    <div class="section">
      <div class="accordion-header" @click="toggleSection('Pages')">
        Pages <span>{{ state.sidebarSections.Pages ? '▾' : '▸' }}</span>
      </div>
      <template v-if="state.sidebarSections.Pages">
        <div class="sidebar-item" :class="{ active: state.navView.kind === 'homepage' }" @click="setNav({ kind: 'homepage' })">
          <SidebarIcon name="home" /> Accueil
        </div>
        <div class="sidebar-item" :class="{ active: state.navView.kind === 'admin' }" @click="setNav({ kind: 'admin' })">
          <SidebarIcon name="gear" /> Admin
        </div>
        <div class="sidebar-item" :class="{ active: state.navView.kind === 'photographer' }" @click="setNav({ kind: 'photographer' })">
          <SidebarIcon name="user" /> Carte de visite
        </div>
      </template>
    </div>

    <div v-if="state.navView.kind === 'memories'" class="memories-panel">
      <div class="mem-nav">
        <button @click="state.navView = { ...state.navView, mode: state.navView.mode === 'month' ? 'year' : 'month' }">
          {{ state.navView.mode === 'month' ? 'Vue année' : 'Vue mois' }}
        </button>
        <button @click="state.navView = { ...state.navView, month: state.navView.month - 1 }">◀</button>
        <span>{{ state.navView.year }} / {{ state.navView.month + 1 }}</span>
        <button @click="state.navView = { ...state.navView, month: state.navView.month + 1 }">▶</button>
      </div>
      <div class="cal-days">
        <div v-for="[day, count] in memoryDays" :key="day" class="cal-day">
          <span>{{ day }}</span>
          <span class="dot">{{ count }}</span>
        </div>
      </div>
    </div>
  </aside>
</template>

<style scoped>
.sidebar {
  position: fixed;
  top: 0;
  left: 0;
  width: var(--sidebar-w);
  height: 100vh;
  background: var(--surface);
  border-right: 1px solid var(--border);
  overflow-y: auto;
  z-index: 60;
  padding-bottom: 24px;
}

.section { margin-top: 4px; }

.item-label {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.place-l1 { font-weight: 600; }
.place-l2 { padding-left: 20px !important; font-size: 13px; }
.place-l3 { padding-left: 36px !important; font-size: 12px; color: var(--text-muted); }

.badge.sys {
  font-size: 10px;
  background: var(--accent);
  color: #fff;
  padding: 1px 5px;
  border-radius: 4px;
}

.empty-places {
  padding: 8px 20px;
  font-size: 12px;
  color: var(--text-muted);
}

.sidebar-add {
  display: block;
  width: calc(100% - 12px);
  margin: 6px;
  padding: 8px;
  text-align: center;
  border-radius: 6px;
  border: 1px dashed var(--border);
  color: var(--text-muted);
}

.sidebar-add:hover { border-color: var(--accent); color: var(--accent); }

.memories-panel {
  padding: 8px 12px;
  border-top: 1px solid var(--border);
}

.mem-nav {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  margin-bottom: 8px;
}

.cal-days {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 4px;
}

.cal-day {
  background: var(--surface2);
  border-radius: 4px;
  padding: 4px;
  font-size: 11px;
  text-align: center;
}

.cal-day .dot {
  display: block;
  width: 6px;
  height: 6px;
  background: var(--accent);
  border-radius: 50%;
  margin: 2px auto 0;
}
</style>
