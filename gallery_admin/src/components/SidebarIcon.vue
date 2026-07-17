/** SVG icon set for sidebar navigation items. */
<script setup lang="ts">
defineProps<{ name: string }>()

const icons: Record<string, string> = {
  image: 'M4 4h16v16H4V4zm2 2v8l3-3 2 2 4-4 3 3V6H6zm2 8.5a1.5 1.5 0 100-3 1.5 1.5 0 000 3z',
  import: 'M12 4v8m0 0l-3-3m3 3l3-3M5 20h14a1 1 0 001-1v-5h-2v4H6v-4H4v5a1 1 0 001 1z',
  clock: 'M12 8v4l3 2m6-2a9 9 0 11-18 0 9 9 0 0118 0z',
  pin: 'M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5A2.5 2.5 0 1112 6a2.5 2.5 0 010 5.5z',
  folder: 'M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V7z',
  tag: 'M7 7h.01M3 7v8a2 2 0 002 2h8.586a1 1 0 00.707-.293l4.414-4.414a1 1 0 000-1.414l-4.414-4.414A1 1 0 0013.586 3H5a2 2 0 00-2 2z',
  home: 'M3 12l9-9 9 9M5 10v10h14V10',
  gear: 'M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z M15 12a3 3 0 11-6 0 3 3 0 016 0z',
  user: 'M12 12a4 4 0 100-8 4 4 0 000 8zm-8 9a8 8 0 0116 0H4z',
}
</script>

<template>
  <svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path :d="icons[name] ?? icons.tag" />
  </svg>
</template>

<style scoped>
.nav-icon {
  width: 16px;
  height: 16px;
  flex-shrink: 0;
  opacity: 0.85;
}
</style>
