/** Site-wide settings editor (public menu title). */
<script setup lang="ts">
import { useGalleryStore } from '@/composables/useGalleryStore'

const { state, getAdminAlbum, setNav } = useGalleryStore()
const adminAlbum = () => getAdminAlbum()
</script>

<template>
  <div class="admin-settings">
    <h2>Paramètres admin</h2>

    <div class="field">
      <label>Titre du menu (lien homepage)</label>
      <input v-model="state.index.siteSettings.menuTitle" placeholder="Portfolio" />
    </div>

    <div class="section-title">Album admin (photos de page)</div>
    <p class="hint">
      L'album « admin » est réservé aux visuels de la page d'accueil. Il n'apparaît pas sur le site public.
    </p>
    <button
      class="btn"
      @click="adminAlbum() && setNav({ kind: 'album', albumId: adminAlbum()!.id })"
    >
      Gérer les photos admin →
    </button>
  </div>
</template>

<style scoped>
.admin-settings {
  padding: 16px;
  max-width: 520px;
}

.admin-settings h2 {
  margin-bottom: 16px;
  font-size: 18px;
}

.hint {
  font-size: 13px;
  color: var(--text-muted);
  margin-bottom: 12px;
  line-height: 1.5;
}
</style>
