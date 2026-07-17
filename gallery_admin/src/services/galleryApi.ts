/**
 * HTTP client for the dev-only gallery API (vite-plugin-gallery-api).
 * In production admin build this module is unused; the plugin runs only during `vite dev`.
 */
import type { GalleryIndex } from '@/types'

const API = '/api/gallery'

/** Loads index.json from the shared photos directory. */
export async function fetchIndex(): Promise<GalleryIndex> {
  const res = await fetch(`${API}/index`)
  return res.json()
}

/** Persists the full gallery index to index.json. */
export async function saveIndex(data: GalleryIndex): Promise<void> {
  await fetch(`${API}/index`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data, null, 2),
  })
}

/** Filesystem stat for a single image in the photos folder. */
export interface FileStat {
  filename: string
  size: number
  createdAt: string
}

/** Lists image files on disk (used to detect new or removed photos). */
export async function fetchPhotoFiles(): Promise<FileStat[]> {
  const res = await fetch(`${API}/photos`)
  return res.json()
}

/** Public URL for a photo filename served by the dev middleware. */
export function photoUrl(filename: string): string {
  return `/photos/${encodeURIComponent(filename)}`
}

/** Loads an image in the browser to read natural width/height for new imports. */
export async function getImageDimensions(filename: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight })
    img.onerror = reject
    img.src = photoUrl(filename)
  })
}
