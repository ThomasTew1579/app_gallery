/** Fixed toolbar: save, sync folder, grid, filters, batch actions on selection. */
<script setup lang="ts">
import { ref } from 'vue'
import { useGalleryStore } from '@/composables/useGalleryStore'

const { state, isDirty, save, rotateSelected, toggleFavorite, applyTextTag, selectAllVisible, clearSelection, refreshFromFolder } = useGalleryStore()
const showTagMenu = ref(false)
const showFilterMenu = ref(false)
const syncing = ref(false)

async function onRefresh() {
  if (!confirm('Analyser le dossier photos et retirer du JSON les fichiers manquants ?')) return
  syncing.value = true
  try {
    const { removed, added } = await refreshFromFolder()
    alert(`Mise à jour terminée : ${added} ajoutée(s), ${removed} supprimée(s).`)
  } finally {
    syncing.value = false
  }
}

async function onSave() {
  await save()
}

function setColumns(v: number) {
  state.gridColumns = Math.min(10, Math.max(2, v))
}

function setDateSep(v: typeof state.dateSeparator) {
  state.dateSeparator = v
}

function applyFilter(key: keyof typeof state.headerFilters, value: unknown) {
  state.filtersActive = true
  ;(state.headerFilters as Record<string, unknown>)[key] = value
}

function resetFilters() {
  state.filtersActive = false
  state.headerFilters = { orientation: 'all', favoriteOnly: false, textTagId: null }
}
</script>

<template>
  <header class="header">
    <button class="btn" :class="isDirty ? 'danger' : 'success'" @click="onSave">
      {{ isDirty ? '● Non enregistré' : '✓ Enregistré' }}
    </button>

    <button class="btn" :disabled="syncing" title="Analyser le dossier photos" @click="onRefresh">
      ↻ Mise à jour
    </button>

    <button class="btn" @click="selectAllVisible()">Tout sélectionner</button>

    <button
      v-if="state.selectedPhotoIds.size"
      class="icon-btn clear-cart"
      title="Vider le panier"
      @click="clearSelection()"
    >
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6h14" />
        <line x1="10" y1="11" x2="10" y2="17" />
        <line x1="14" y1="11" x2="14" y2="17" />
      </svg>
    </button>

    <div class="group">
      <button class="icon-btn" @click="setColumns(state.gridColumns - 1)">−</button>
      <input
        type="range"
        min="2"
        max="10"
        :value="state.gridColumns"
        @input="setColumns(Number(($event.target as HTMLInputElement).value))"
      />
      <button class="icon-btn" @click="setColumns(state.gridColumns + 1)">+</button>
    </div>

    <button class="btn" :class="{ active: state.coverMode }" @click="state.coverMode = !state.coverMode">
      {{ state.coverMode ? 'Cover' : 'Fit' }}
    </button>

    <div class="dropdown">
      <button class="btn" @click="showTagMenu = !showTagMenu">Tags ▾</button>
      <div v-if="showTagMenu" class="menu" @mouseleave="showTagMenu = false">
        <button
          v-for="tag in state.index.textTags"
          :key="tag.id"
          class="menu-item"
          @click="applyTextTag(tag.id); showTagMenu = false"
        >
          <span class="tag-dot" :style="{ background: tag.color }" />
          {{ tag.name }}
        </button>
        <p v-if="!state.index.textTags.length" class="muted">Aucun tag</p>
      </div>
    </div>

    <button class="btn" @click="toggleFavorite()">♥ Favori</button>

    <div class="group date-sep">
      <button
        v-for="d in ([['year','Année'],['month','Mois'],['day','Journée'],['all','Tout']] as const)"
        :key="d[0]"
        class="btn sm"
        :class="{ active: state.dateSeparator === d[0] }"
        @click="setDateSep(d[0])"
      >{{ d[1] }}</button>
    </div>

    <button class="btn" @click="rotateSelected">↺ Rotation</button>

    <div class="dropdown">
      <button class="btn" :class="{ active: state.filtersActive }" @click="showFilterMenu = !showFilterMenu">
        Filtres ▾
      </button>
      <div v-if="showFilterMenu" class="menu" @mouseleave="showFilterMenu = false">
        <label class="menu-item"><input type="checkbox" :checked="state.headerFilters.favoriteOnly" @change="applyFilter('favoriteOnly', ($event.target as HTMLInputElement).checked)" /> Favoris</label>
        <label class="menu-item"><input type="radio" name="ori" :checked="state.headerFilters.orientation === 'all'" @change="applyFilter('orientation', 'all')" /> Tous formats</label>
        <label class="menu-item"><input type="radio" name="ori" :checked="state.headerFilters.orientation === 'landscape'" @change="applyFilter('orientation', 'landscape')" /> Paysage</label>
        <label class="menu-item"><input type="radio" name="ori" :checked="state.headerFilters.orientation === 'portrait'" @change="applyFilter('orientation', 'portrait')" /> Portrait</label>
        <button class="menu-item reset" @click="resetFilters(); showFilterMenu = false">Réinitialiser</button>
      </div>
    </div>
  </header>
</template>

<style scoped>
.header {
  position: fixed;
  top: 0;
  left: var(--sidebar-w);
  right: 0;
  height: var(--header-h);
  background: var(--surface);
  border-bottom: 1px solid var(--border);
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 12px;
  z-index: 120;
}

.group {
  display: flex;
  align-items: center;
  gap: 4px;
}

.group input[type="range"] {
  width: 80px;
  padding: 0;
  border: none;
  background: transparent;
}

.date-sep .sm { padding: 4px 8px; font-size: 12px; }

.clear-cart {
  color: var(--danger);
  border-color: color-mix(in srgb, var(--danger) 40%, var(--border));
}

.clear-cart:hover { background: color-mix(in srgb, var(--danger) 12%, transparent); }

.dropdown { position: relative; }

.menu {
  position: absolute;
  top: 100%;
  left: 0;
  margin-top: 4px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 8px;
  min-width: 160px;
  z-index: 150;
  padding: 4px;
}

.menu-item {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 8px 10px;
  border-radius: 6px;
  text-align: left;
}

.menu-item:hover { background: var(--surface2); }
.menu-item.reset { color: var(--danger); }
.muted { padding: 8px; color: var(--text-muted); font-size: 12px; }
</style>
