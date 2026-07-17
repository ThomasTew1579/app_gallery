/** Contact modal displaying photographer email from index.json. */
<script setup lang="ts">
import { computed } from 'vue'
import { useGallery } from '@/composables/useGallery'

const { state, photoSrc } = useGallery()

const p = computed(() => state.index.photographer)
</script>

<template>
  <div v-if="state.showContact" class="modal-overlay" @click.self="state.showContact = false">
    <div class="modal contact">
      <button class="modal-close" @click="state.showContact = false">✕</button>

      <img
        v-if="p.photo"
        :src="photoSrc(p.photo)"
        alt=""
        class="avatar"
      />
      <div v-else class="avatar placeholder" />

      <h2>{{ p.name || 'Nom non renseigné' }}</h2>

      <a v-if="p.email" :href="`mailto:${p.email}`" class="email">{{ p.email }}</a>
      <p v-else class="empty-field">Email non renseigné</p>

      <p v-if="p.readmeMessage" class="message">{{ p.readmeMessage }}</p>

      <div v-if="p.socials?.length" class="socials">
        <a v-for="(s, i) in p.socials" :key="i" :href="s.url" target="_blank" rel="noopener">
          {{ s.label || s.icon }}
        </a>
      </div>
      <p v-else class="empty-field">Aucun réseau social</p>
    </div>
  </div>
</template>

<style scoped>
.contact { text-align: center; }

.avatar {
  width: 100px;
  height: 100px;
  border-radius: 50%;
  object-fit: cover;
  margin: 0 auto 16px;
  display: block;
}

.avatar.placeholder {
  background: var(--border);
}

h2 { font-weight: 400; margin-bottom: 8px; }

.email {
  display: block;
  color: var(--accent);
  margin-bottom: 12px;
  font-size: 14px;
}

.message {
  font-size: 14px;
  line-height: 1.6;
  color: var(--text-muted);
  margin-bottom: 16px;
  white-space: pre-wrap;
}

.empty-field {
  font-size: 13px;
  color: var(--text-muted);
  margin-bottom: 12px;
}

.socials {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  justify-content: center;
}

.socials a {
  font-size: 13px;
  text-decoration: underline;
}
</style>
