/** Homepage block editor (hero, damier, CTA, featured, footer ordering). */
<script setup lang="ts">
import { computed } from 'vue'
import { useGalleryStore } from '@/composables/useGalleryStore'
import type { HomeBlock } from '@/types'
import { isAdminAlbum } from '@/types'

const { state, addHomeBlock, removeHomeBlock, moveHomeBlock, getAdminPhotos } = useGalleryStore()

const adminPhotos = computed(() => getAdminPhotos())

const blockTypes: { type: HomeBlock['type']; label: string }[] = [
  { type: 'hero', label: 'Hero' },
  { type: 'damier', label: 'Damier' },
  { type: 'cta', label: 'CTA Réseaux' },
  { type: 'featured', label: 'Albums à la une' },
]

const editableBlocks = () => state.index.homepage.filter((b) => b.type !== 'footer')
const footer = () => state.index.homepage.find((b) => b.type === 'footer')
const publicAlbums = () => state.index.albums.filter((a) => !isAdminAlbum(a))
</script>

<template>
  <div class="homepage-editor">
    <div class="toolbar">
      <span>Ajouter un bloc :</span>
      <button v-for="bt in blockTypes" :key="bt.type" class="btn" @click="addHomeBlock(bt.type)">
        + {{ bt.label }}
      </button>
    </div>

    <p v-if="!adminPhotos.length" class="warn">
      Ajoutez des photos dans l'album « admin » pour les utiliser dans les blocs.
    </p>

    <div v-for="(block, idx) in editableBlocks()" :key="block.id" class="block-card">
      <div class="block-header">
        <strong>{{ block.type }}</strong>
        <div class="actions">
          <button class="icon-btn" :disabled="idx === 0" @click="moveHomeBlock(block.id, -1)">↑</button>
          <button class="icon-btn" :disabled="idx === editableBlocks().length - 1" @click="moveHomeBlock(block.id, 1)">↓</button>
          <button class="icon-btn danger" @click="removeHomeBlock(block.id)">🗑</button>
        </div>
      </div>

      <template v-if="block.type === 'hero'">
        <div class="field">
          <label>Image background</label>
          <select v-model="block.backgroundImage">
            <option value="">— Choisir —</option>
            <option v-for="p in adminPhotos" :key="p.id" :value="p.filename">{{ p.filename }}</option>
          </select>
        </div>
        <div class="field"><label>Titre</label><input v-model="block.title" /></div>
        <div class="field"><label>Sous-titre</label><input v-model="block.subtitle" /></div>
      </template>

      <template v-if="block.type === 'damier'">
        <div class="field"><label>Titre</label><input v-model="block.title" /></div>
        <div class="field"><label>Texte</label><textarea v-model="block.text" /></div>
        <div class="field">
          <label>Image</label>
          <select v-model="block.image">
            <option value="">— Choisir —</option>
            <option v-for="p in adminPhotos" :key="p.id" :value="p.filename">{{ p.filename }}</option>
          </select>
        </div>
      </template>

      <template v-if="block.type === 'cta'">
        <div class="field"><label>Texte</label><textarea v-model="block.text" /></div>
        <div v-for="(link, i) in block.links" :key="i" class="field-row">
          <input v-model="link.url" placeholder="URL" />
          <select v-model="link.icon">
            <option value="instagram">Instagram</option>
            <option value="facebook">Facebook</option>
            <option value="twitter">Twitter</option>
            <option value="linkedin">LinkedIn</option>
            <option value="youtube">YouTube</option>
            <option value="link">Lien</option>
          </select>
          <button class="btn" @click="block.links.splice(i, 1)">✕</button>
        </div>
        <button class="btn" @click="block.links.push({ url: '', icon: 'link' })">+ Lien</button>
      </template>

      <template v-if="block.type === 'featured'">
        <div class="field">
          <label>Albums mis en avant</label>
          <div v-for="album in publicAlbums()" :key="album.id" class="field-row">
            <input type="checkbox" :value="album.id" v-model="block.albumIds" />
            {{ album.title }}
          </div>
        </div>
      </template>
    </div>

    <div v-if="footer()" class="block-card footer-card">
      <div class="block-header"><strong>Footer (fixe)</strong></div>
      <div class="field"><label>Texte</label><textarea v-model="footer()!.text" /></div>
      <div v-for="(link, i) in (footer() as import('@/types').FooterBlock).links" :key="i" class="field-row">
        <input v-model="link.label" placeholder="Label" />
        <input v-model="link.url" placeholder="URL" />
        <button class="btn" @click="(footer() as import('@/types').FooterBlock).links.splice(i, 1)">✕</button>
      </div>
      <button class="btn" @click="(footer() as import('@/types').FooterBlock).links.push({ label: '', url: '' })">+ Lien footer</button>
    </div>
  </div>
</template>

<style scoped>
.homepage-editor { padding: 16px; max-width: 720px; }
.toolbar { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin-bottom: 20px; }
.warn { color: var(--danger); font-size: 13px; margin-bottom: 16px; }
.block-card { background: var(--surface); border: 1px solid var(--border); border-radius: 10px; padding: 16px; margin-bottom: 12px; }
.block-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; text-transform: capitalize; }
.actions { display: flex; gap: 4px; }
.icon-btn.danger { color: var(--danger); }
.footer-card { border-color: var(--accent); }
</style>
