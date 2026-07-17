/** Admin root layout: sidebar, header, main view, right panel, lightbox. */
<script setup lang="ts">
import { onMounted } from 'vue'
import { useGalleryStore } from '@/composables/useGalleryStore'
import AppHeader from '@/components/AppHeader.vue'
import SidebarLeft from '@/components/SidebarLeft.vue'
import PhotoGrid from '@/components/PhotoGrid.vue'
import Lightbox from '@/components/Lightbox.vue'
import RightPanel from '@/components/RightPanel.vue'
import HomepageEditor from '@/components/HomepageEditor.vue'
import AdminSettingsEditor from '@/components/AdminSettingsEditor.vue'
import PhotographerEditor from '@/components/PhotographerEditor.vue'

const { load, state } = useGalleryStore()

onMounted(() => load())
</script>

<template>
  <div class="app" :class="{ 'panel-open': state.rightPanel }">
    <SidebarLeft />
    <AppHeader />
    <main class="main">
      <div v-if="state.loading" class="loading">Chargement…</div>
      <HomepageEditor v-else-if="state.navView.kind === 'homepage'" />
      <AdminSettingsEditor v-else-if="state.navView.kind === 'admin'" />
      <PhotographerEditor v-else-if="state.navView.kind === 'photographer'" />
      <PhotoGrid v-else />
    </main>
    <RightPanel />
    <Lightbox />
  </div>
</template>

<style scoped>
.app {
  min-height: 100vh;
}

.main {
  margin-left: var(--sidebar-w);
  margin-top: var(--header-h);
  height: calc(100vh - var(--header-h));
  overflow-y: auto;
}

.loading {
  padding: 48px;
  text-align: center;
  color: var(--text-muted);
}
</style>
