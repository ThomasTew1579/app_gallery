/** Photographer business card editor (contact info, ZIP readme message). */
<script setup lang="ts">
import { computed } from 'vue'
import { useGalleryStore } from '@/composables/useGalleryStore'

const { state, getAdminPhotos } = useGalleryStore()
const card = state.index.photographer
const adminPhotos = computed(() => getAdminPhotos())
</script>

<template>
  <div class="photographer-editor">
    <h2>Carte de visite</h2>
    <div class="field">
      <label>Photo</label>
      <select v-model="card.photo">
        <option value="">— Choisir —</option>
        <option v-for="p in adminPhotos" :key="p.id" :value="p.filename">{{ p.filename }}</option>
      </select>
    </div>
    <div class="field"><label>Nom</label><input v-model="card.name" /></div>
    <div class="field"><label>Email</label><input v-model="card.email" type="email" /></div>
    <div class="field"><label>Message readme.txt</label><textarea v-model="card.readmeMessage" rows="4" /></div>

    <div class="section-title">Réseaux sociaux</div>
    <div v-for="(s, i) in card.socials" :key="i" class="field-row social-row">
      <input v-model="s.label" placeholder="Label" />
      <input v-model="s.url" placeholder="URL" />
      <select v-model="s.icon">
        <option value="instagram">Instagram</option>
        <option value="facebook">Facebook</option>
        <option value="twitter">Twitter</option>
        <option value="linkedin">LinkedIn</option>
        <option value="link">Lien</option>
      </select>
      <button class="btn" @click="card.socials.splice(i, 1)">✕</button>
    </div>
    <button class="btn" @click="card.socials.push({ label: '', url: '', icon: 'link' })">+ Réseau</button>
  </div>
</template>

<style scoped>
.photographer-editor {
  padding: 16px;
  max-width: 520px;
}

.photographer-editor h2 {
  margin-bottom: 16px;
  font-size: 18px;
}

.social-row {
  margin-bottom: 8px;
  flex-wrap: wrap;
}

.social-row input, .social-row select {
  flex: 1;
  min-width: 100px;
}
</style>
