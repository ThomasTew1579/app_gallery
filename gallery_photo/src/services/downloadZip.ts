/**
 * Builds a ZIP archive from cart selections (photos and/or full albums).
 * Includes a readme.txt with photographer info from index.json.
 */
import JSZip from 'jszip'
import type { GalleryIndex } from '@/types'

export async function downloadCartZip(
  index: GalleryIndex,
  photoIds: string[],
  albumIds: string[],
  photoSrc: (f: string) => string,
) {
  const zip = new JSZip()
  const readmeLines: string[] = [
    '=== Téléchargement portfolio photo ===',
    '',
    `Date : ${new Date().toLocaleString('fr-FR')}`,
    `Photos : ${photoIds.length}`,
    `Albums : ${albumIds.length}`,
    '',
    '--- Photographe ---',
    index.photographer.name || '(non renseigné)',
    index.photographer.email || '',
    '',
    index.photographer.readmeMessage || '',
    '',
    '--- Contenu ---',
  ]

  const added = new Set<string>()

  for (const albumId of albumIds) {
    const album = index.albums.find((a) => a.id === albumId)
    if (!album) continue
    readmeLines.push(`Album : ${album.title}`)
    const folder = zip.folder(album.url || album.title)
    for (const pid of album.photoIds) {
      const photo = index.photos.find((p) => p.id === pid)
      if (!photo || added.has(photo.id)) continue
      try {
        const blob = await fetch(photoSrc(photo.filename)).then((r) => r.blob())
        folder?.file(photo.filename, blob)
        added.add(photo.id)
      } catch { /* skip unreadable files */ }
    }
  }

  const loose = photoIds.filter((id) => !added.has(id))
  if (loose.length) {
    readmeLines.push('Photos individuelles :')
    const folder = zip.folder('photos')
    for (const id of loose) {
      const photo = index.photos.find((p) => p.id === id)
      if (!photo) continue
      try {
        const blob = await fetch(photoSrc(photo.filename)).then((r) => r.blob())
        folder?.file(photo.filename, blob)
        readmeLines.push(`  - ${photo.filename}`)
      } catch { /* skip */ }
    }
  }

  zip.file('readme.txt', readmeLines.join('\n'))
  const content = await zip.generateAsync({ type: 'blob' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(content)
  a.download = `gallery-${Date.now()}.zip`
  a.click()
  URL.revokeObjectURL(a.href)
}
