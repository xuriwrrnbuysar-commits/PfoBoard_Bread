<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    name: string
    src?: string | null
    size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl'
  }>(),
  { src: null, size: 'md' },
)

const sizeClass = computed(
  () =>
    ({
      xs: 'h-6 w-6 text-[10px]',
      sm: 'h-8 w-8 text-label-sm',
      md: 'h-9 w-9 text-label-md',
      lg: 'h-11 w-11 text-title-md',
      xl: 'h-16 w-16 text-headline-sm',
    })[props.size],
)

const palettes = [
  'bg-primary-container text-on-primary-container',
  'bg-accent-container text-on-accent-container',
  'bg-secondary-container text-on-secondary-container',
  'bg-success-container text-on-success-container',
  'bg-surface-container-high text-on-surface',
]

const palette = computed(() => {
  const score = Array.from(props.name).reduce((total, char) => total + char.charCodeAt(0), 0)
  return palettes[score % palettes.length]
})

const initials = computed(() =>
  props.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0] ?? '')
    .join('')
    .toUpperCase(),
)
</script>

<template>
  <img
    v-if="src"
    :src="src"
    :alt="name"
    class="shrink-0 rounded-full border border-outline-variant/60 object-cover"
    :class="sizeClass"
    loading="lazy"
  >
  <span
    v-else
    class="flex shrink-0 items-center justify-center rounded-full border border-outline-variant/60 font-label"
    :class="[sizeClass, palette]"
    aria-hidden="true"
  >
    {{ initials }}
  </span>
</template>
