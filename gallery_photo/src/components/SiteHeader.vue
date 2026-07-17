/** Global site header with navigation and mobile burger menu. */
<script setup lang="ts">
import { ref } from 'vue'
import { RouterLink } from 'vue-router'
import { useGallery } from '@/composables/useGallery'

const { state, cartPhotoCount, menuTitle } = useGallery()
const menuOpen = ref(false)

function closeMenu() {
  menuOpen.value = false
}
</script>

<template>
  <header class="site-header">
    <div class="container inner">
      <RouterLink to="/" class="logo" @click="closeMenu">{{ menuTitle }}</RouterLink>

      <button class="burger" aria-label="Menu" @click="menuOpen = !menuOpen">
        <span :class="{ open: menuOpen }" />
      </button>

      <nav :class="{ open: menuOpen }">
        <RouterLink to="/archive" @click="closeMenu">Albums</RouterLink>
        <button @click="state.showContact = true; closeMenu()">Contact</button>
        <button class="cart" @click="state.showCart = true; closeMenu()">
          Panier
          <span v-if="cartPhotoCount || state.cartAlbumIds.length" class="badge">
            {{ cartPhotoCount + state.cartAlbumIds.length }}
          </span>
        </button>
      </nav>
    </div>
  </header>
</template>

<style scoped>
.site-header {
  position: sticky;
  top: 0;
  z-index: 50;
  background: var(--surface);
  border-bottom: 1px solid var(--border);
  height: var(--header-h);
}

.inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 100%;
  position: relative;
}

.logo {
  font-size: 18px;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  z-index: 2;
}

nav {
  display: flex;
  align-items: center;
  gap: 24px;
  font-size: 13px;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

nav a.router-link-active { border-bottom: 1px solid var(--text); }

.cart { position: relative; }

.badge {
  position: absolute;
  top: -8px;
  right: -12px;
  background: var(--accent);
  color: #fff;
  font-size: 10px;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.burger {
  display: none;
  width: 32px;
  height: 32px;
  align-items: center;
  justify-content: center;
  z-index: 2;
}

.burger span,
.burger span::before,
.burger span::after {
  display: block;
  width: 22px;
  height: 2px;
  background: var(--text);
  position: relative;
  transition: transform 0.2s;
}

.burger span::before,
.burger span::after {
  content: '';
  position: absolute;
  left: 0;
}

.burger span::before { top: -7px; }
.burger span::after { top: 7px; }

.burger span.open { background: transparent; }
.burger span.open::before { transform: rotate(45deg); top: 0; }
.burger span.open::after { transform: rotate(-45deg); top: 0; }

@media (max-width: 700px) {
  .burger { display: flex; }

  nav {
    position: fixed;
    top: var(--header-h);
    left: 0;
    right: 0;
    background: var(--surface);
    flex-direction: column;
    padding: 24px;
    gap: 20px;
    border-bottom: 1px solid var(--border);
    transform: translateY(-120%);
    opacity: 0;
    pointer-events: none;
    transition: transform 0.25s, opacity 0.25s;
  }

  nav.open {
    transform: translateY(0);
    opacity: 1;
    pointer-events: auto;
  }
}
</style>
