/** Shopping cart modal: review selection and download ZIP. */
<script setup lang="ts">
import { useGallery } from '@/composables/useGallery'
import { downloadCartZip } from '@/services/downloadZip'

const {
  state,
  cartAlbums,
  cartPhotos,
  cartPhotoCount,
  photoSrc,
  removeCartPhoto,
  removeCartAlbum,
} = useGallery()

async function download() {
  await downloadCartZip(state.index, state.cartPhotoIds, state.cartAlbumIds, photoSrc)
}
</script>

<template>
  <div v-if="state.showCart" class="modal-overlay" @click.self="state.showCart = false">
    <div class="modal cart-modal">
      <button class="modal-close" @click="state.showCart = false">✕</button>
      <h2>Panier</h2>
      <p class="count">{{ cartPhotoCount }} photo(s) sélectionnée(s)</p>

      <div v-if="cartAlbums.length" class="section">
        <h3>Albums</h3>
        <ul class="album-list">
          <li v-for="a in cartAlbums" :key="a.id">
            <span>{{ a.title }}</span>
            <button class="remove" @click="removeCartAlbum(a.id)">✕</button>
          </li>
        </ul>
      </div>

      <button
        v-if="cartPhotoCount || cartAlbums.length"
        class="btn outline detail-btn"
        @click="state.cartShowDetail = !state.cartShowDetail"
      >
        {{ state.cartShowDetail ? 'Masquer le détail' : 'Voir le détail' }}
      </button>

      <div v-if="state.cartShowDetail && cartPhotos.length" class="photo-detail">
        <div v-for="p in cartPhotos" :key="p.id" class="detail-row">
          <img :src="photoSrc(p.filename)" :alt="p.filename" />
          <span class="fname">{{ p.filename }}</span>
          <button class="remove" @click="removeCartPhoto(p.id)">✕</button>
        </div>
      </div>

      <button class="btn" :disabled="!cartPhotoCount && !state.cartAlbumIds.length" @click="download">
        Télécharger (ZIP)
      </button>
    </div>
  </div>
</template>

<style scoped>
.cart-modal { max-width: 520px; }

h2 { margin-bottom: 8px; font-weight: 400; }
.count { color: var(--text-muted); margin-bottom: 16px; font-size: 14px; }
.section { margin-bottom: 16px; }
.section h3 {
  font-size: 13px;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  margin-bottom: 8px;
}

.album-list, .detail-row { list-style: none; }

.album-list li, .detail-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 14px;
  line-height: 1.8;
  padding: 4px 0;
}

.detail-btn { width: 100%; justify-content: center; margin-bottom: 12px; }

.photo-detail {
  max-height: 240px;
  overflow-y: auto;
  margin-bottom: 16px;
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 8px;
}

.detail-row img {
  width: 48px;
  height: 48px;
  object-fit: cover;
  border-radius: 4px;
  flex-shrink: 0;
}

.fname {
  flex: 1;
  font-size: 12px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.remove {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: var(--border);
  font-size: 12px;
  flex-shrink: 0;
}

.remove:hover { background: var(--danger); color: #fff; }

.btn { width: 100%; justify-content: center; margin-top: 8px; }
.btn:disabled { opacity: 0.4; cursor: not-allowed; }
</style>
