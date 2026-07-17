/** Slide-over editor for a photo, album, or text tag (right sidebar). */
<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { useGalleryStore } from '@/composables/useGalleryStore'
import { photoUrl } from '@/services/galleryApi'
import { snakeCase, isAdminAlbum } from '@/types'
import type { Photo } from '@/types'

const {
  state,
  movePhotosToAlbum,
  updateAlbumEventDateFromPhotos,
  createTextTag,
  setNav,
  getLocationCountries,
  getLocationCities,
  getLocationPlaces,
  deleteTextTag,
  userAlbums,
  deleteAlbum,
  applyAlbumLocationToPhotos,
} = useGalleryStore()

const panel = computed(() => state.rightPanel)

const photo = computed(() =>
  panel.value?.type === 'photo' ? state.index.photos.find((p) => p.id === panel.value!.id) : null,
)

const album = computed(() =>
  panel.value?.type === 'album' ? state.index.albums.find((a) => a.id === panel.value!.id) : null,
)

const textTag = computed(() =>
  panel.value?.type === 'tag' ? state.index.textTags.find((t) => t.id === panel.value!.id) : null,
)

const draft = reactive({
  newTagName: '',
  newTagColor: '#3b82f6',
})

const photoDraft = reactive({
  locationCountry: '',
  locationCity: '',
  locationPlace: '',
})

const albumDraft = reactive({
  locationCountry: '',
  locationCity: '',
  locationPlace: '',
})

const tagSnapshot = ref('')

watch(textTag, (t) => {
  if (t) tagSnapshot.value = JSON.stringify({ name: t.name, color: t.color })
}, { immediate: true })

watch(photo, (p) => {
  if (p) {
    photoDraft.locationCountry = p.location?.country ?? ''
    photoDraft.locationCity = p.location?.city ?? ''
    photoDraft.locationPlace = p.location?.place ?? ''
  }
}, { immediate: true })

watch(album, (a) => {
  if (a) {
    albumDraft.locationCountry = a.location?.country ?? ''
    albumDraft.locationCity = a.location?.city ?? ''
    albumDraft.locationPlace = a.location?.place ?? ''
  }
}, { immediate: true })

const countryOptions = computed(() => getLocationCountries())
const cityOptions = computed(() =>
  photoDraft.locationCountry ? getLocationCities(photoDraft.locationCountry) : [],
)
const placeOptions = computed(() =>
  photoDraft.locationCountry && photoDraft.locationCity
    ? getLocationPlaces(photoDraft.locationCountry, photoDraft.locationCity)
    : [],
)

watch(() => photoDraft.locationCountry, () => {
  if (!cityOptions.value.includes(photoDraft.locationCity)) {
    photoDraft.locationCity = ''
    photoDraft.locationPlace = ''
  }
})

watch(() => photoDraft.locationCity, () => {
  if (!placeOptions.value.includes(photoDraft.locationPlace)) {
    photoDraft.locationPlace = ''
  }
})

const albumCityOptions = computed(() =>
  albumDraft.locationCountry ? getLocationCities(albumDraft.locationCountry) : [],
)
const albumPlaceOptions = computed(() =>
  albumDraft.locationCountry && albumDraft.locationCity
    ? getLocationPlaces(albumDraft.locationCountry, albumDraft.locationCity)
    : [],
)

watch(() => albumDraft.locationCountry, () => {
  if (!albumCityOptions.value.includes(albumDraft.locationCity)) {
    albumDraft.locationCity = ''
    albumDraft.locationPlace = ''
  }
})

watch(() => albumDraft.locationCity, () => {
  if (!albumPlaceOptions.value.includes(albumDraft.locationPlace)) {
    albumDraft.locationPlace = ''
  }
})

function syncPhotoLocation() {
  if (!photo.value) return
  if (photoDraft.locationCountry.trim()) {
    photo.value.location = {
      country: photoDraft.locationCountry.trim(),
      city: photoDraft.locationCity.trim(),
      place: photoDraft.locationPlace.trim(),
    }
    photo.value.locationCustom = true
  } else {
    photo.value.locationCustom = false
    const parentAlbum = photo.value.albumId
      ? state.index.albums.find((a) => a.id === photo.value!.albumId)
      : null
    if (parentAlbum?.location?.country) {
      photo.value.location = { ...parentAlbum.location }
    } else {
      photo.value.location = undefined
    }
  }
}

function syncAlbumLocation() {
  if (!album.value) return
  if (albumDraft.locationCountry.trim()) {
    album.value.location = {
      country: albumDraft.locationCountry.trim(),
      city: albumDraft.locationCity.trim(),
      place: albumDraft.locationPlace.trim(),
    }
  } else {
    album.value.location = undefined
  }
  applyAlbumLocationToPhotos(album.value.id)
}

function closePhoto(saveChanges: boolean) {
  if (saveChanges) syncPhotoLocation()
  state.rightPanel = null
}

function closeTag(saveChanges: boolean) {
  if (!saveChanges && textTag.value && tagSnapshot.value) {
    const snap = JSON.parse(tagSnapshot.value)
    textTag.value.name = snap.name
    textTag.value.color = snap.color
  }
  state.rightPanel = null
}

function closeAlbum() {
  if (album.value) {
    syncAlbumLocation()
    updateAlbumEventDateFromPhotos(album.value.id)
  }
  state.rightPanel = null
}

function closeDiscard() {
  if (panel.value?.type === 'tag') closeTag(false)
  else if (panel.value?.type === 'photo') closePhoto(false)
  else state.rightPanel = null
}

function closeSave() {
  if (panel.value?.type === 'tag') closeTag(true)
  else if (panel.value?.type === 'photo') closePhoto(true)
  else if (panel.value?.type === 'album') closeAlbum()
}

function togglePhotoTag(tagId: string) {
  if (!photo.value) return
  const i = photo.value.textTagIds.indexOf(tagId)
  if (i >= 0) photo.value.textTagIds.splice(i, 1)
  else photo.value.textTagIds.push(tagId)
}

function isTagChecked(tagId: string) {
  return photo.value?.textTagIds.includes(tagId) ?? false
}

function addTagToPhoto() {
  if (!photo.value || !draft.newTagName.trim()) return
  const tag = createTextTag(draft.newTagName.trim(), draft.newTagColor)
  if (!photo.value.textTagIds.includes(tag.id)) photo.value.textTagIds.push(tag.id)
  draft.newTagName = ''
}

const albumPreview = computed(() => {
  if (!album.value) return []
  return album.value.photoIds.slice(0, 3).map((id) => state.index.photos.find((p) => p.id === id)).filter(Boolean)
})

const albumPhotosList = computed(() => {
  if (!album.value) return []
  return album.value.photoIds
    .map((id) => state.index.photos.find((p) => p.id === id))
    .filter(Boolean) as Photo[]
})

const coverPreview = computed(() => {
  if (!album.value || !albumPhotosList.value.length) return null
  const id = album.value.coverPhotoId
  if (id) {
    const found = albumPhotosList.value.find((p) => p.id === id)
    if (found) return found
  }
  return albumPhotosList.value[0]
})

function deleteCurrentAlbum() {
  if (!album.value || album.value.isSystem) return
  if (!confirm(`Supprimer l'album « ${album.value.title} » ? Les photos seront déplacées vers Imports.`)) return
  deleteAlbum(album.value.id)
}

const albumSelectOptions = computed(() => {
  const list = userAlbums()
  const admin = state.index.albums.find((a) => isAdminAlbum(a))
  return admin ? [...list, admin] : list
})
</script>

<template>
  <div v-if="panel" class="overlay" @click="closeSave()" />
  <div v-if="panel" class="right-panel-wrap">
    <button class="fab save" title="Enregistrer" @click="closeSave()">💾</button>
    <button class="fab close" title="Fermer sans enregistrer" @click="closeDiscard()">✕</button>

    <aside class="right-panel">
      <template v-if="photo">
        <div class="preview">
          <img :src="photoUrl(photo.filename)" alt="" />
        </div>
        <div class="content">
          <h3>{{ photo.filename }}</h3>
          <div class="info-list">
            <p><strong>Date :</strong> {{ new Date(photo.createdAt).toLocaleString('fr-FR') }}</p>
            <p><strong>Taille :</strong> {{ (photo.size / 1024).toFixed(1) }} Ko</p>
            <p><strong>Dimensions :</strong> {{ photo.width }}×{{ photo.height }}</p>
            <p><strong>Format :</strong> {{ photo.orientation }}</p>
          </div>

          <div class="field">
            <label>Album</label>
            <select v-model="photo.albumId" @change="movePhotosToAlbum([photo.id], photo.albumId)">
              <option :value="null">— Aucun —</option>
              <option v-for="a in albumSelectOptions" :key="a.id" :value="a.id">{{ a.title }}</option>
            </select>
          </div>

          <div class="field">
            <label>Favori</label>
            <button
              type="button"
              class="fav-toggle"
              :class="{ active: photo.favorite }"
              @click="photo.favorite = !photo.favorite"
            >
              <svg viewBox="0 0 24 24" class="heart-icon">
                <path
                  d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
                  :fill="photo.favorite ? 'currentColor' : 'none'"
                  stroke="currentColor"
                  stroke-width="1.5"
                />
              </svg>
              {{ photo.favorite ? 'Favori' : 'Ajouter aux favoris' }}
            </button>
          </div>

          <div class="field">
            <label>Tags texte</label>
            <div class="tag-badges">
              <button
                v-for="tag in state.index.textTags"
                :key="tag.id"
                type="button"
                class="tag-badge"
                :class="{ checked: isTagChecked(tag.id) }"
                :style="{ '--tag-color': tag.color }"
                @click="togglePhotoTag(tag.id)"
              >{{ tag.name }}</button>
            </div>
            <div class="field-row tag-add">
              <input v-model="draft.newTagName" placeholder="Nouveau tag" />
              <input v-model="draft.newTagColor" type="color" class="color-input" title="Couleur" />
              <button class="btn" @click="addTagToPhoto">+</button>
            </div>
          </div>

          <div class="section-title">Lieu</div>
          <div class="field">
            <label>Pays</label>
            <input v-model="photoDraft.locationCountry" list="loc-countries" placeholder="Pays" />
            <datalist id="loc-countries">
              <option v-for="c in countryOptions" :key="c" :value="c" />
            </datalist>
          </div>
          <div class="field">
            <label>Ville</label>
            <input
              v-model="photoDraft.locationCity"
              list="loc-cities"
              placeholder="Ville"
              :disabled="!photoDraft.locationCountry"
            />
            <datalist id="loc-cities">
              <option v-for="c in cityOptions" :key="c" :value="c" />
            </datalist>
          </div>
          <div class="field">
            <label>Lieu</label>
            <input
              v-model="photoDraft.locationPlace"
              list="loc-places"
              placeholder="Lieu"
              :disabled="!photoDraft.locationCity"
            />
            <datalist id="loc-places">
              <option v-for="p in placeOptions" :key="p" :value="p" />
            </datalist>
          </div>
        </div>
      </template>

      <template v-if="album">
        <div class="preview fan">
          <img
            v-for="(p, i) in albumPreview"
            :key="p!.id"
            :src="photoUrl(p!.filename)"
            :style="{ transform: `rotate(${(i - 1) * 8}deg) translateX(${(i - 1) * 20}px)` }"
            @click="state.rightPanel = null; setNav({ kind: 'album', albumId: album!.id })"
          />
        </div>
        <div class="content">
          <h3>{{ album.title }} <span v-if="album.isSystem" class="sys-badge">système</span></h3>
          <template v-if="!album.isSystem">
            <div class="field"><label>Titre</label><input v-model="album.title" @blur="album.url = snakeCase(album.title)" /></div>
            <div class="field"><label>Sous-titre</label><input v-model="album.subtitle" /></div>
            <div class="field"><label>Description</label><textarea v-model="album.description" /></div>
            <div class="field"><label>Date événement</label><input v-model="album.eventDate" /></div>
            <div class="field"><label>URL</label><input v-model="album.url" /></div>
            <div class="field">
              <label>Photo de couverture</label>
              <select v-model="album.coverPhotoId">
                <option :value="null">Automatique (première photo)</option>
                <option v-for="p in albumPhotosList" :key="p.id" :value="p.id">{{ p.filename }}</option>
              </select>
              <div v-if="coverPreview" class="cover-preview">
                <img :src="photoUrl(coverPreview.filename)" alt="" />
              </div>
            </div>
            <div class="field">
              <label>Masquer de l'archive</label>
              <input type="checkbox" v-model="album.hiddenFromArchive" />
            </div>
            <div class="section-title">Lieu de l'album</div>
            <p class="hint">Appliqué par défaut à toutes les photos de l'album (sauf modification individuelle).</p>
            <div class="field">
              <label>Pays</label>
              <input v-model="albumDraft.locationCountry" list="album-loc-countries" placeholder="Pays" />
              <datalist id="album-loc-countries">
                <option v-for="c in countryOptions" :key="c" :value="c" />
              </datalist>
            </div>
            <div class="field">
              <label>Ville</label>
              <input
                v-model="albumDraft.locationCity"
                list="album-loc-cities"
                placeholder="Ville"
                :disabled="!albumDraft.locationCountry"
              />
              <datalist id="album-loc-cities">
                <option v-for="c in albumCityOptions" :key="c" :value="c" />
              </datalist>
            </div>
            <div class="field">
              <label>Lieu</label>
              <input
                v-model="albumDraft.locationPlace"
                list="album-loc-places"
                placeholder="Lieu"
                :disabled="!albumDraft.locationCity"
              />
              <datalist id="album-loc-places">
                <option v-for="p in albumPlaceOptions" :key="p" :value="p" />
              </datalist>
            </div>
          </template>
          <p v-else class="hint">Album réservé aux visuels de page. Glissez des photos ici depuis la grille.</p>
          <div class="field">
            <label>Tags album</label>
            <div class="tag-badges">
              <button
                v-for="tag in state.index.textTags"
                :key="tag.id"
                type="button"
                class="tag-badge"
                :class="{ checked: album.textTagIds.includes(tag.id) }"
                :style="{ '--tag-color': tag.color }"
                @click="album.textTagIds.includes(tag.id) ? album.textTagIds.splice(album.textTagIds.indexOf(tag.id), 1) : album.textTagIds.push(tag.id)"
              >{{ tag.name }}</button>
            </div>
          </div>
          <p class="muted">{{ album.photoIds.length }} photo(s)</p>
          <button
            v-if="!album.isSystem"
            class="btn danger delete-album"
            @click="deleteCurrentAlbum"
          >Supprimer l'album</button>
        </div>
      </template>

      <template v-if="textTag">
        <div class="content tag-edit">
          <h3>Modifier le tag</h3>
          <div class="field">
            <label>Nom</label>
            <input v-model="textTag.name" />
          </div>
          <div class="field">
            <label>Couleur</label>
            <div class="field-row">
              <input v-model="textTag.color" type="color" class="color-input-lg" />
              <input v-model="textTag.color" placeholder="#3b82f6" />
            </div>
          </div>
          <button class="btn danger" @click="deleteTextTag(textTag.id); state.rightPanel = null">Supprimer le tag</button>
        </div>
      </template>
    </aside>
  </div>
</template>

<style scoped>
.right-panel-wrap {
  position: fixed;
  top: 0;
  right: 0;
  width: var(--right-w);
  height: 100vh;
  z-index: 110;
}

.right-panel {
  height: 100%;
  background: var(--surface);
  border-left: 1px solid var(--border);
  overflow-y: auto;
  padding: calc(var(--header-h) + 16px) 16px 16px;
}

.fab {
  position: absolute;
  left: 0;
  transform: translateX(-50%);
  width: 36px;
  height: 36px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  z-index: 2;
}

.fab.save { top: calc(var(--header-h) + 24px); background: var(--success); color: #fff; }
.fab.close { top: calc(var(--header-h) + 68px); background: var(--danger); color: #fff; }

.preview { margin-bottom: 16px; border-radius: 8px; overflow: hidden; }
.preview img { width: 100%; max-height: 200px; object-fit: cover; }

.preview.fan {
  height: 140px;
  position: relative;
  display: flex;
  justify-content: center;
  align-items: center;
}

.preview.fan img {
  position: absolute;
  width: 100px;
  height: 100px;
  object-fit: cover;
  border-radius: 6px;
  border: 2px solid var(--surface);
  cursor: pointer;
}

.content h3 { margin-bottom: 12px; font-size: 15px; }
.info-list { font-size: 12px; color: var(--text-muted); margin-bottom: 16px; line-height: 1.6; }
.muted, .hint { font-size: 12px; color: var(--text-muted); margin-top: 8px; line-height: 1.5; }

.tag-badges { display: flex; flex-wrap: wrap; gap: 6px; }

.tag-badge {
  padding: 5px 12px;
  border-radius: 999px;
  font-size: 12px;
  border: 2px solid var(--tag-color, var(--border));
  color: var(--tag-color, var(--text));
  background: transparent;
  transition: background 0.15s, box-shadow 0.15s;
}

.tag-badge:hover { background: rgba(255, 255, 255, 0.05); }

.tag-badge.checked {
  background: color-mix(in srgb, var(--tag-color) 20%, transparent);
  box-shadow: 0 0 0 2px var(--tag-color);
}

.fav-toggle {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 14px;
  border-radius: 999px;
  border: 2px solid var(--border);
  color: var(--text-muted);
  transition: border-color 0.15s, color 0.15s;
}

.fav-toggle.active {
  border-color: #ef4444;
  color: #ef4444;
}

.heart-icon { width: 18px; height: 18px; }

.tag-add { flex-wrap: wrap; margin-top: 8px; }
.color-input { width: 36px; height: 32px; padding: 2px; cursor: pointer; }
.color-input-lg { width: 48px; height: 36px; padding: 2px; }

.sys-badge {
  font-size: 10px;
  background: var(--accent);
  color: #fff;
  padding: 2px 6px;
  border-radius: 4px;
  vertical-align: middle;
}

.tag-edit { padding-top: 8px; }
.btn.danger { margin-top: 16px; background: var(--danger); color: #fff; width: 100%; justify-content: center; }
.delete-album { margin-top: 20px; }

.cover-preview {
  margin-top: 8px;
  border-radius: 8px;
  overflow: hidden;
  border: 1px solid var(--border);
}

.cover-preview img {
  width: 100%;
  max-height: 140px;
  object-fit: cover;
  display: block;
}
</style>
