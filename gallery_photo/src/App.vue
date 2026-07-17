/** Public site root: header, routed pages, footer, cart and contact modals. */
<script setup lang="ts">
import { onMounted } from 'vue'
import { RouterView } from 'vue-router'
import { useGallery } from '@/composables/useGallery'
import SiteHeader from '@/components/SiteHeader.vue'
import SiteFooter from '@/components/SiteFooter.vue'
import CartModal from '@/components/CartModal.vue'
import ContactModal from '@/components/ContactModal.vue'

const { load } = useGallery()
onMounted(() => load())
</script>

<template>
  <div class="app-layout">
    <SiteHeader />
    <main class="main-content">
      <RouterView />
    </main>
    <SiteFooter />
  </div>
  <CartModal />
  <ContactModal />
</template>

<style scoped>
.app-layout {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.main-content {
  flex: 1;
}
</style>
