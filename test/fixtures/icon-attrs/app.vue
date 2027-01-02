<script setup lang="ts">
import { ref } from 'vue'
import { useFetch } from '#imports'

const icon = { body: '<text>attribute</text>' }
const { data: note } = await useFetch<{ body: string }>('/api/note', { key: 'note-1' })

const showSvg = ref(false)
</script>

<template>
  <div>
    <Icon
      id="svg"
      name="ph:acorn-bold"
      mode="svg"
      :icon="icon"
      class="custom"
      style="color: red"
      width="2em"
      aria-label="Acorn"
      data-test="svg"
    />
    <Icon
      id="css"
      name="ph:acorn-bold"
      mode="css"
      :icon="icon"
    />
    <p>{{ note?.body }}</p>
    <Icon
      name="note-1"
      mode="css"
    />
    <button @click="showSvg = true">
      Show
    </button>
    <Icon
      v-if="showSvg"
      id="note"
      name="note-1"
      mode="svg"
    />
  </div>
</template>
