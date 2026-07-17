/**
 * Central reactive store for gallery_admin.
 * Manages index.json in memory, navigation, selection, and CRUD helpers.
 */
import { reactive, computed } from 'vue'
import type {
  Album,
  GalleryIndex,
  HomeBlock,
  LocationTag,
  Photo,
  TextTag,
} from '@/types'
import { createEmptyIndex, snakeCase, uid, ADMIN_ALBUM_ID, isAdminAlbum } from '@/types'
import * as api from '@/services/galleryApi'
import type { FileStat } from '@/services/galleryApi'

/** Sidebar / main content view identifier. */
export type NavView =
  | { kind: 'library' }
  | { kind: 'imports' }
  | { kind: 'memories'; year: number; month: number; mode: 'month' | 'year' }
  | { kind: 'places'; country?: string; city?: string; place?: string }
  | { kind: 'album'; albumId: string }
  | { kind: 'homepage' }
  | { kind: 'photographer' }
  | { kind: 'admin' }

/** Header toolbar filter state (orientation, favorites, tag). */
export interface HeaderFilters {
  orientation: 'all' | 'landscape' | 'portrait'
  favoriteOnly: boolean
  textTagId: string | null
}

export type DateSeparator = 'year' | 'month' | 'day' | 'all'

/** Full admin UI state including the gallery index and editor chrome. */
export interface GalleryState {
  index: GalleryIndex
  savedSnapshot: string
  loading: boolean
  navView: NavView
  selectedPhotoIds: Set<string>
  gridColumns: number
  coverMode: boolean
  dateSeparator: DateSeparator
  headerFilters: HeaderFilters
  filtersActive: boolean
  rightPanel: null | { type: 'photo'; id: string } | { type: 'album'; id: string } | { type: 'tag'; id: string }
  lightboxIndex: number | null
  lightboxPhotos: Photo[]
  sidebarSections: Record<string, boolean>
}

const state = reactive<GalleryState>({
  index: createEmptyIndex(),
  savedSnapshot: '',
  loading: true,
  navView: { kind: 'library' },
  selectedPhotoIds: new Set(),
  gridColumns: 5,
  coverMode: true,
  dateSeparator: 'all',
  headerFilters: { orientation: 'all', favoriteOnly: false, textTagId: null },
  filtersActive: false,
  rightPanel: null,
  lightboxIndex: null,
  lightboxPhotos: [],
  sidebarSections: { Photos: true, Places: true, Album: true, Tags: true, Pages: true },
})

/** Ensures the hidden system album exists for homepage / page-builder assets. */
function ensureAdminAlbum(index: GalleryIndex) {
  let admin = index.albums.find((a) => isAdminAlbum(a))
  if (!admin) {
    admin = {
      id: ADMIN_ALBUM_ID,
      title: 'admin',
      subtitle: '',
      description: 'Photos des éléments de page',
      eventDate: '',
      url: 'admin',
      hiddenFromArchive: true,
      isSystem: true,
      textTagIds: [],
      photoIds: [],
      coverPhotoId: null,
      createdAt: new Date().toISOString(),
    }
    index.albums.push(admin)
  } else {
    admin.isSystem = true
    admin.hiddenFromArchive = true
    admin.url = 'admin'
    admin.title = 'admin'
  }
}

function ensureSiteSettings(index: GalleryIndex) {
  if (!index.siteSettings) index.siteSettings = createEmptyIndex().siteSettings
}

function snapshot(data: GalleryIndex): string {
  return JSON.stringify(data)
}

/** Removes stale references after photos are deleted from the index. */
function cleanMissingPhotoReferences(removedIds: Set<string>, removedFilenames: Set<string>) {
  state.index.albums.forEach((a) => {
    a.photoIds = a.photoIds.filter((id) => !removedIds.has(id))
    if (a.coverPhotoId && removedIds.has(a.coverPhotoId)) a.coverPhotoId = null
  })

  state.index.photos.forEach((p) => {
    if (p.albumId) {
      const album = state.index.albums.find((a) => a.id === p.albumId)
      if (!album || !album.photoIds.includes(p.id)) p.albumId = null
    }
  })

  state.index.homepage.forEach((block) => {
    if (block.type === 'hero' && removedFilenames.has(block.backgroundImage)) block.backgroundImage = ''
    if (block.type === 'damier' && removedFilenames.has(block.image)) block.image = ''
    if (block.type === 'featured') {
      block.albumIds = block.albumIds.filter((id) => state.index.albums.some((a) => a.id === id))
    }
  })

  if (removedFilenames.has(state.index.photographer.photo)) {
    state.index.photographer.photo = ''
  }

  state.selectedPhotoIds.forEach((id) => {
    if (removedIds.has(id)) state.selectedPhotoIds.delete(id)
  })

  if (state.rightPanel?.type === 'photo' && removedIds.has(state.rightPanel.id)) {
    state.rightPanel = null
  }
}

/** Registers new files from disk as Photo entries with dimensions. */
async function addNewPhotosFromFiles(index: GalleryIndex, files: FileStat[]) {
  const existing = new Map(index.photos.map((p) => [p.filename, p]))
  for (const file of files) {
    if (!existing.has(file.filename)) {
      try {
        const { width, height } = await api.getImageDimensions(file.filename)
        const ratio = width / height
        const orientation = ratio > 1.05 ? 'landscape' : ratio < 0.95 ? 'portrait' : 'square'
        index.photos.push({
          id: uid('photo'),
          filename: file.filename,
          createdAt: file.createdAt,
          size: file.size,
          width,
          height,
          ratio,
          orientation,
          favorite: false,
          textTagIds: [],
          albumId: null,
          rotation: 0,
          locationCustom: false,
        })
      } catch {
        /* skip broken images */
      }
    }
  }
}

/** Reconciles index.json photos with files on disk (add new, remove missing). */
async function syncPhotosWithFiles(files: FileStat[]): Promise<{ removed: number; added: number }> {
  const filenames = new Set(files.map((f) => f.filename))
  const removedIds = new Set<string>()
  const removedFilenames = new Set<string>()
  const beforeCount = state.index.photos.length

  state.index.photos = state.index.photos.filter((p) => {
    if (filenames.has(p.filename)) return true
    removedIds.add(p.id)
    removedFilenames.add(p.filename)
    return false
  })

  cleanMissingPhotoReferences(removedIds, removedFilenames)

  const afterRemoveCount = state.index.photos.length
  await addNewPhotosFromFiles(state.index, files)

  return {
    removed: beforeCount - afterRemoveCount,
    added: state.index.photos.length - afterRemoveCount,
  }
}

/** Composable exposing gallery admin state and actions (singleton reactive state). */
export function useGalleryStore() {
  const isDirty = computed(() => snapshot(state.index) !== state.savedSnapshot)

  const visiblePhotos = computed(() => {
    let photos = [...state.index.photos]
    const nav = state.navView

    if (nav.kind === 'imports') {
      photos = photos.filter((p) => !p.albumId)
    } else if (nav.kind === 'album') {
      const album = state.index.albums.find((a) => a.id === nav.albumId)
      photos = photos.filter((p) => album?.photoIds.includes(p.id))
    } else if (nav.kind === 'memories') {
      photos = photos.filter((p) => {
        const d = new Date(p.createdAt)
        if (nav.mode === 'year') return d.getFullYear() === nav.year
        return d.getFullYear() === nav.year && d.getMonth() === nav.month
      })
    } else if (nav.kind === 'places') {
      photos = photos.filter((p) => {
        if (!p.location) return false
        if (nav.place) return p.location.place === nav.place && p.location.city === nav.city && p.location.country === nav.country
        if (nav.city) return p.location.city === nav.city && p.location.country === nav.country
        if (nav.country) return p.location.country === nav.country
        return !!p.location.country
      })
    }

    if (state.filtersActive) {
      const f = state.headerFilters
      if (f.orientation !== 'all') photos = photos.filter((p) => p.orientation === f.orientation)
      if (f.favoriteOnly) photos = photos.filter((p) => p.favorite)
      if (f.textTagId) photos = photos.filter((p) => p.textTagIds.includes(f.textTagId!))
    }

    photos.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    return photos
  })

  async function load() {
    state.loading = true
    const [index, files] = await Promise.all([api.fetchIndex(), api.fetchPhotoFiles()])
    if (!index.homepage?.length) Object.assign(index, createEmptyIndex(), index)
    if (!index.photographer) index.photographer = createEmptyIndex().photographer
    ensureSiteSettings(index)
    ensureAdminAlbum(index)

    const adminAlbum = index.albums.find((a) => isAdminAlbum(a))
    if (adminAlbum) {
      index.photos.forEach((p) => {
        if (p.albumId === adminAlbum.id && !adminAlbum.photoIds.includes(p.id)) {
          adminAlbum.photoIds.push(p.id)
        }
      })
    }

    state.index = index
    await syncPhotosWithFiles(files)
    state.savedSnapshot = snapshot(state.index)
    state.loading = false
  }

  async function refreshFromFolder() {
    const files = await api.fetchPhotoFiles()
    return syncPhotosWithFiles(files)
  }

  async function save() {
    await api.saveIndex(state.index)
    state.savedSnapshot = snapshot(state.index)
  }

  function setNav(view: NavView) {
    state.navView = view
    state.filtersActive = false
    state.headerFilters = { orientation: 'all', favoriteOnly: false, textTagId: null }
    state.selectedPhotoIds.clear()
  }

  function toggleSelect(id: string, multi: boolean) {
    if (!multi) state.selectedPhotoIds.clear()
    if (state.selectedPhotoIds.has(id)) state.selectedPhotoIds.delete(id)
    else state.selectedPhotoIds.add(id)
  }

  function selectAll(ids: string[]) {
    ids.forEach((id) => state.selectedPhotoIds.add(id))
  }

  function selectAllVisible() {
    visiblePhotos.value.forEach((p) => state.selectedPhotoIds.add(p.id))
  }

  function clearSelection() {
    state.selectedPhotoIds.clear()
  }

  function openLightbox(photos: Photo[], index: number) {
    state.lightboxPhotos = photos
    state.lightboxIndex = index
  }

  function closeLightbox() {
    state.lightboxIndex = null
    state.lightboxPhotos = []
  }

  function rotateSelected() {
    for (const id of state.selectedPhotoIds) {
      const p = state.index.photos.find((x) => x.id === id)
      if (p) p.rotation = ((p.rotation + 270) % 360) as Photo['rotation']
    }
  }

  function toggleFavorite(ids?: string[]) {
    const targets = ids ?? [...state.selectedPhotoIds]
    for (const id of targets) {
      const p = state.index.photos.find((x) => x.id === id)
      if (p) p.favorite = !p.favorite
    }
  }

  function applyTextTag(tagId: string, ids?: string[]) {
    const targets = ids ?? [...state.selectedPhotoIds]
    for (const id of targets) {
      const p = state.index.photos.find((x) => x.id === id)
      if (p && !p.textTagIds.includes(tagId)) p.textTagIds.push(tagId)
    }
  }

  function movePhotosToAlbum(photoIds: string[], albumId: string | null) {
    for (const id of photoIds) {
      const p = state.index.photos.find((x) => x.id === id)
      if (!p) continue
      const oldAlbum = state.index.albums.find((a) => a.photoIds.includes(id))
      if (oldAlbum) oldAlbum.photoIds = oldAlbum.photoIds.filter((x) => x !== id)
      p.albumId = albumId
      if (albumId) {
        const album = state.index.albums.find((a) => a.id === albumId)
        if (album && !album.photoIds.includes(id)) album.photoIds.push(id)
        if (album?.location?.country && !p.locationCustom) {
          p.location = { ...album.location }
        }
      }
    }
  }

  function applyAlbumLocationToPhotos(albumId: string) {
    const album = state.index.albums.find((a) => a.id === albumId)
    if (!album?.location?.country) return
    for (const id of album.photoIds) {
      const p = state.index.photos.find((x) => x.id === id)
      if (p && !p.locationCustom) {
        p.location = { ...album.location }
      }
    }
  }

  function getAdminAlbum(): Album | undefined {
    return state.index.albums.find((a) => isAdminAlbum(a))
  }

  function getAdminPhotos(): Photo[] {
    const admin = getAdminAlbum()
    if (!admin) return []
    const ids = new Set(admin.photoIds)
    state.index.photos.forEach((p) => {
      if (p.albumId === admin.id) ids.add(p.id)
    })
    return [...ids]
      .map((id) => state.index.photos.find((p) => p.id === id))
      .filter(Boolean) as Photo[]
  }

  function deleteAlbum(albumId: string): boolean {
    const album = state.index.albums.find((a) => a.id === albumId)
    if (!album || isAdminAlbum(album)) return false
    for (const photoId of album.photoIds) {
      const p = state.index.photos.find((x) => x.id === photoId)
      if (p) p.albumId = null
    }
    state.index.albums = state.index.albums.filter((a) => a.id !== albumId)
    state.index.homepage.forEach((block) => {
      if (block.type === 'featured') {
        block.albumIds = block.albumIds.filter((id) => id !== albumId)
      }
    })
    if (state.navView.kind === 'album' && state.navView.albumId === albumId) {
      setNav({ kind: 'library' })
    }
    if (state.rightPanel?.type === 'album' && state.rightPanel.id === albumId) {
      state.rightPanel = null
    }
    return true
  }

  function createAlbum(title = 'Nouvel album'): Album {
    const album: Album = {
      id: uid('album'),
      title,
      subtitle: '',
      description: '',
      eventDate: '',
      url: snakeCase(title),
      hiddenFromArchive: false,
      textTagIds: [],
      photoIds: [],
      coverPhotoId: null,
      createdAt: new Date().toISOString(),
    }
    state.index.albums.push(album)
    return album
  }

  function userAlbums(): Album[] {
    return state.index.albums.filter((a) => !isAdminAlbum(a))
  }

  function sidebarAlbums(): Album[] {
    const admin = getAdminAlbum()
    const users = userAlbums()
    return admin ? [admin, ...users] : users
  }

  function createTextTag(name: string, color = '#3b82f6'): TextTag {
    const tag: TextTag = { id: uid('tag'), name, color }
    state.index.textTags.push(tag)
    return tag
  }

  function deleteTextTag(id: string) {
    state.index.textTags = state.index.textTags.filter((t) => t.id !== id)
    state.index.photos.forEach((p) => {
      p.textTagIds = p.textTagIds.filter((t) => t !== id)
    })
    state.index.albums.forEach((a) => {
      a.textTagIds = a.textTagIds.filter((t) => t !== id)
    })
  }

  function updateAlbumEventDateFromPhotos(albumId: string) {
    const album = state.index.albums.find((a) => a.id === albumId)
    if (!album) return
    const dates = album.photoIds
      .map((id) => state.index.photos.find((p) => p.id === id)?.createdAt)
      .filter(Boolean)
      .map((d) => new Date(d!).getTime())
      .sort((a, b) => a - b)
    if (!dates.length) return
    const min = new Date(dates[0]).toLocaleDateString('fr-FR')
    const max = new Date(dates[dates.length - 1]).toLocaleDateString('fr-FR')
    album.eventDate = min === max ? min : `${min} – ${max}`
  }

  function getLocations(): LocationTag[] {
    const map = new Map<string, LocationTag>()
    state.index.photos.forEach((p) => {
      if (p.location?.country) {
        const key = `${p.location.country}|${p.location.city}|${p.location.place}`
        map.set(key, p.location)
      }
    })
    return [...map.values()]
  }

  function getLocationCountries(): string[] {
    const set = new Set<string>()
    state.index.photos.forEach((p) => {
      if (p.location?.country) set.add(p.location.country)
    })
    return [...set].sort()
  }

  function getLocationCities(country: string): string[] {
    const set = new Set<string>()
    state.index.photos.forEach((p) => {
      if (p.location?.country === country && p.location.city) set.add(p.location.city)
    })
    return [...set].sort()
  }

  function getLocationPlaces(country: string, city: string): string[] {
    const set = new Set<string>()
    state.index.photos.forEach((p) => {
      if (p.location?.country === country && p.location.city === city && p.location.place) {
        set.add(p.location.place)
      }
    })
    return [...set].sort()
  }

  function addHomeBlock(type: HomeBlock['type']) {
    const id = uid(type)
    const blocks = state.index.homepage.filter((b) => b.type !== 'footer')
    const footer = state.index.homepage.find((b) => b.type === 'footer')
    let block: HomeBlock
    switch (type) {
      case 'hero':
        block = { type, id, backgroundImage: '', title: '', subtitle: '' }
        break
      case 'damier':
        block = { type, id, title: '', text: '', image: '' }
        break
      case 'cta':
        block = { type, id, text: '', links: [] }
        break
      case 'featured':
        block = { type, id, albumIds: state.index.albums.slice(-4).map((a) => a.id) }
        break
      default:
        return
    }
    state.index.homepage = [...blocks, block, ...(footer ? [footer] : [])]
  }

  function removeHomeBlock(id: string) {
    state.index.homepage = state.index.homepage.filter((b) => b.id !== id || b.type === 'footer')
  }

  function moveHomeBlock(id: string, dir: -1 | 1) {
    const blocks = state.index.homepage.filter((b) => b.type !== 'footer')
    const footer = state.index.homepage.find((b) => b.type === 'footer')
    const i = blocks.findIndex((b) => b.id === id)
    if (i < 0) return
    const j = i + dir
    if (j < 0 || j >= blocks.length) return
    ;[blocks[i], blocks[j]] = [blocks[j], blocks[i]]
    state.index.homepage = [...blocks, ...(footer ? [footer] : [])]
  }

  return {
    state,
    isDirty,
    visiblePhotos,
    load,
    refreshFromFolder,
    save,
    setNav,
    toggleSelect,
    selectAll,
    selectAllVisible,
    clearSelection,
    openLightbox,
    closeLightbox,
    rotateSelected,
    toggleFavorite,
    applyTextTag,
    movePhotosToAlbum,
    applyAlbumLocationToPhotos,
    createAlbum,
    createTextTag,
    deleteTextTag,
    updateAlbumEventDateFromPhotos,
    getLocations,
    getLocationCountries,
    getLocationCities,
    getLocationPlaces,
    getAdminAlbum,
    getAdminPhotos,
    deleteAlbum,
    userAlbums,
    sidebarAlbums,
    addHomeBlock,
    removeHomeBlock,
    moveHomeBlock,
  }
}
