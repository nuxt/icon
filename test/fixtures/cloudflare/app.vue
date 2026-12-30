<template>
  <Icon
    v-if="$nuxt.ssrContext?.url === '/icon'"
    name="ph:acorn-bold"
  />
  <p v-else>
    no icon
  </p>
</template>
