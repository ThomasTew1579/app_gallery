/**
 * Shared data model read from public/photos/index.json.
 * Kept in sync with gallery_admin/src/types (public read-only subset).
 */

/** Colored label attached to photos or albums. */
export interface TextTag {
  id: string
  name: string
  color: string
}

/** Three-level geographic location (country → city → place). */
export interface LocationTag {
  country: string
  city: string
  place: string
}

/** Image metadata and editorial fields. */
export interface Photo {
  id: string
  filename: string
  createdAt: string
  size: number
  width: number
  height: number
  ratio: number
  orientation: 'landscape' | 'portrait' | 'square'
  favorite: boolean
  textTagIds: string[]
  location?: LocationTag
  locationCustom?: boolean
  albumId: string | null
  rotation: 0 | 90 | 180 | 270
}

export const ADMIN_ALBUM_ID = 'album-admin'

/** Collection of photos with public-facing metadata. */
export interface Album {
  id: string
  title: string
  subtitle: string
  description: string
  eventDate: string
  url: string
  hiddenFromArchive: boolean
  textTagIds: string[]
  photoIds: string[]
  coverPhotoId?: string | null
  location?: LocationTag
  createdAt: string
  isSystem?: boolean
}

export interface SiteSettings {
  menuTitle: string
}

export function isAdminAlbum(album: Album): boolean {
  return album.isSystem === true || album.id === ADMIN_ALBUM_ID || album.url === 'admin'
}

export interface PhotographerCard {
  photo: string
  name: string
  email: string
  socials: { label: string; url: string; icon: string }[]
  readmeMessage: string
}

export type HomeBlockType = 'hero' | 'damier' | 'cta' | 'featured' | 'footer'

export interface HeroBlock {
  type: 'hero'
  id: string
  backgroundImage: string
  title: string
  subtitle: string
}

export interface DamierBlock {
  type: 'damier'
  id: string
  title: string
  text: string
  image: string
}

export interface CtaBlock {
  type: 'cta'
  id: string
  text: string
  links: { url: string; icon: string }[]
}

export interface FeaturedBlock {
  type: 'featured'
  id: string
  albumIds: string[]
}

export interface FooterBlock {
  type: 'footer'
  id: string
  text: string
  links: { label: string; url: string }[]
}

export type HomeBlock = HeroBlock | DamierBlock | CtaBlock | FeaturedBlock | FooterBlock

/** Root document loaded from index.json. */
export interface GalleryIndex {
  version: number
  photos: Photo[]
  albums: Album[]
  textTags: TextTag[]
  homepage: HomeBlock[]
  photographer: PhotographerCard
  siteSettings: SiteSettings
}

export function snakeCase(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '')
}

/** Default index shape when index.json is missing or incomplete. */
export function createEmptyIndex(): GalleryIndex {
  return {
    version: 1,
    photos: [],
    albums: [],
    textTags: [],
    homepage: [
      {
        type: 'hero',
        id: 'hero-1',
        backgroundImage: '',
        title: 'Mon Portfolio',
        subtitle: 'Photographie',
      },
      {
        type: 'footer',
        id: 'footer-1',
        text: '',
        links: [],
      },
    ],
    photographer: {
      photo: '',
      name: '',
      email: '',
      socials: [],
      readmeMessage: '',
    },
    siteSettings: {
      menuTitle: 'Portfolio',
    },
  }
}

export function uid(prefix = 'id'): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}
