/** Dynamic homepage rendered from index.json homepage blocks. */
<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { useGallery } from '@/composables/useGallery'
import type { FeaturedBlock } from '@/types'
import { isAdminAlbum } from '@/types'

const { state, photoSrc, albumCoverSrc } = useGallery()

const blocks = computed(() => state.index.homepage.filter((b) => b.type !== 'footer'))

function featuredAlbums(block: FeaturedBlock) {
  const ids = block.albumIds.length
    ? block.albumIds
    : [...state.index.albums].filter((a) => !isAdminAlbum(a)).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 4).map((a) => a.id)
  return ids.map((id) => state.index.albums.find((a) => a.id === id)).filter((a) => a && !isAdminAlbum(a))
}

function albumCover(albumId: string) {
  const album = state.index.albums.find((a) => a.id === albumId)
  return album ? albumCoverSrc(album) : ''
}
</script>

<template>
  <div class="home">
    <template v-for="block in blocks" :key="block.id">
      <section v-if="block.type === 'hero'" class="hero" :style="block.backgroundImage ? { backgroundImage: `url(${photoSrc(block.backgroundImage)})` } : {}">
        <div class="hero-content">
          <h1>{{ block.title }}</h1>
          <p>{{ block.subtitle }}</p>
        </div>
      </section>

      <section v-else-if="block.type === 'damier'" class="damier container">
        <div class="damier-text">
          <h2>{{ block.title }}</h2>
          <p>{{ block.text }}</p>
        </div>
        <img v-if="block.image" :src="photoSrc(block.image)" alt="" />
      </section>

      <section v-else-if="block.type === 'cta'" class="cta container">
        <p>{{ block.text }}</p>
        <div class="links">
          <a v-for="(l, i) in block.links" :key="i" :href="l.url" target="_blank" rel="noopener">{{ l.icon }}</a>
        </div>
      </section>

      <section v-else-if="block.type === 'featured'" class="featured container">
        <div class="featured-head">
          <RouterLink to="/archive" class="btn outline">Tous les albums</RouterLink>
        </div>
        <div class="slider">
          <RouterLink
            v-for="album in featuredAlbums(block)"
            :key="album!.id"
            :to="`/album/${album!.url}`"
            class="feat-card card-hover"
          >
            <img v-if="albumCover(album!.id)" :src="albumCover(album!.id)" alt="" />
            <span>{{ album!.title }}</span>
          </RouterLink>
        </div>
      </section>
    </template>
  </div>
</template>

<style scoped>
.hero {
  min-height: 70vh;
  background: #333 center/cover no-repeat;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  text-align: center;
}

.hero-content h1 { font-size: clamp(2rem, 5vw, 3.5rem); font-weight: 300; margin-bottom: 8px; }
.hero-content p { font-size: 1.1rem; opacity: 0.9; }

.damier {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 40px;
  padding: 64px 20px;
  align-items: center;
}

@media (max-width: 700px) { .damier { grid-template-columns: 1fr; } }

.damier h2 { font-weight: 400; margin-bottom: 12px; }
.damier img { width: 100%; border-radius: 8px; }

.cta {
  text-align: center;
  padding: 48px 20px;
  background: var(--surface);
}

.cta .links { display: flex; gap: 16px; justify-content: center; margin-top: 16px; text-transform: capitalize; }

.featured { padding: 48px 20px; }

.featured-head {
  display: flex;
  justify-content: flex-end;
  margin-bottom: 16px;
}

.slider {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 16px;
}

.feat-card {
  position: relative;
  border-radius: 8px;
  overflow: hidden;
  aspect-ratio: 4/3;
}

.feat-card img { width: 100%; height: 100%; object-fit: cover; }
.feat-card span {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  padding: 12px;
  background: linear-gradient(transparent, rgba(0,0,0,0.7));
  color: #fff;
  font-size: 14px;
}
</style>
