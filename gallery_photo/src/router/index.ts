/** Hash-based router for the static public gallery (GitHub Pages compatible). */
import { createRouter, createWebHashHistory } from 'vue-router'
import HomePage from '@/pages/HomePage.vue'
import ArchivePage from '@/pages/ArchivePage.vue'
import AlbumPage from '@/pages/AlbumPage.vue'

export const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', name: 'home', component: HomePage },
    { path: '/archive', name: 'archive', component: ArchivePage },
    { path: '/album/:slug', name: 'album', component: AlbumPage, props: true },
  ],
})
