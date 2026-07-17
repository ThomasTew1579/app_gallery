/**
 * Public site gallery state: index.json, cart, and read-only helpers.
 * Loaded once at app startup from /photos/index.json.
 */
import { reactive, computed } from 'vue'
import type { GalleryIndex, Photo, Album, TextTag } from '@/types'
import { createEmptyIndex, isAdminAlbum } from '@/types'

const state = reactive({
  index: createEmptyIndex() as GalleryIndex,
  loaded: false,
  cartPhotoIds: [] as string[],
  cartAlbumIds: [] as string[],
  showCart: false,
  showContact: false,
  cartShowDetail: false,
})

export function useGallery() {
  const visibleAlbums = computed(() =>
    state.index.albums.filter((a) => !a.hiddenFromArchive && !isAdminAlbum(a)),
  )

  const menuTitle = computed(() => state.index.siteSettings?.menuTitle || 'Portfolio')

  /** Fetches index.json from the static public folder. */
  async function load() {
    const res = await fetch(`${import.meta.env.BASE_URL}photos/index.json`)
    if (res.ok) {
      const data = await res.json()
      if (!data.siteSettings) data.siteSettings = createEmptyIndex().siteSettings
      state.index = data
    }
    state.loaded = true
  }

  /** Resolves a photo filename to a public URL under /photos/. */
  function photoSrc(filename: string) {
    if (!filename) return ''
    return `${import.meta.env.BASE_URL}photos/${encodeURIComponent(filename)}`
  }

  /** Returns ordered Photo objects for an album's photoIds. */
  function getAlbumPhotos(album: Album): Photo[] {
    return album.photoIds
      .map((id) => state.index.photos.find((p) => p.id === id))
      .filter(Boolean) as Photo[]
  }

  /** Cover photo: explicit coverPhotoId or first album photo. */
  function getAlbumCoverPhoto(album: Album): Photo | undefined {
    const photos = getAlbumPhotos(album)
    if (!photos.length) return undefined
    if (album.coverPhotoId) {
      const cover = photos.find((p) => p.id === album.coverPhotoId)
      if (cover) return cover
    }
    return photos[0]
  }

  function albumCoverSrc(album: Album): string {
    const photo = getAlbumCoverPhoto(album)
    return photo ? photoSrc(photo.filename) : ''
  }

  /** Finds a public album by URL slug; excludes the system admin album. */
  function getAlbumByUrl(url: string) {
    const album = state.index.albums.find((a) => a.url === url)
    if (album && isAdminAlbum(album)) return undefined
    return album
  }

  function getTag(id: string): TextTag | undefined {
    return state.index.textTags.find((t) => t.id === id)
  }

  function getAlbumTags(album: Album, limit = 3): TextTag[] {
    return album.textTagIds.slice(0, limit).map((id) => getTag(id)).filter(Boolean) as TextTag[]
  }

  function toggleCartPhoto(id: string) {
    const i = state.cartPhotoIds.indexOf(id)
    if (i >= 0) state.cartPhotoIds.splice(i, 1)
    else state.cartPhotoIds.push(id)
  }

  function removeCartPhoto(id: string) {
    const i = state.cartPhotoIds.indexOf(id)
    if (i >= 0) state.cartPhotoIds.splice(i, 1)
  }

  function removeCartAlbum(id: string) {
    const i = state.cartAlbumIds.indexOf(id)
    if (i >= 0) state.cartAlbumIds.splice(i, 1)
  }

  function toggleCartAlbum(id: string) {
    const i = state.cartAlbumIds.indexOf(id)
    if (i >= 0) state.cartAlbumIds.splice(i, 1)
    else state.cartAlbumIds.push(id)
  }

  function addPhotosToCart(ids: string[]) {
    ids.forEach((id) => {
      if (!state.cartPhotoIds.includes(id)) state.cartPhotoIds.push(id)
    })
  }

  const cartPhotoCount = computed(() => state.cartPhotoIds.length)
  const cartPhotos = computed(() =>
    state.cartPhotoIds.map((id) => state.index.photos.find((p) => p.id === id)).filter(Boolean) as Photo[],
  )
  const cartAlbums = computed(() =>
    state.cartAlbumIds.map((id) => state.index.albums.find((a) => a.id === id)).filter(Boolean) as Album[],
  )

  return {
    state,
    visibleAlbums,
    menuTitle,
    load,
    photoSrc,
    getAlbumPhotos,
    getAlbumCoverPhoto,
    albumCoverSrc,
    getAlbumByUrl,
    getTag,
    getAlbumTags,
    toggleCartPhoto,
    removeCartPhoto,
    removeCartAlbum,
    toggleCartAlbum,
    addPhotosToCart,
    cartPhotoCount,
    cartPhotos,
    cartAlbums,
  }
}
