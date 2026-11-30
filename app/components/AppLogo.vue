<script setup lang="ts">
withDefaults(defineProps<{ compact?: boolean }>(), { compact: false })
</script>

<template>
  <NuxtLink
    to="/"
    class="flex items-center gap-2.5 rounded-[6px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
    aria-label="PfoBoard — หน้าแรก"
  >
    <span
      class="flex shrink-0 items-center justify-center rounded-[6px] bg-primary font-headline text-on-primary"
      :class="compact ? 'h-8 w-8 text-headline-sm' : 'h-9 w-9 text-headline-sm'"
      aria-hidden="true"
    >
      P
    </span>
    <span
      class="font-headline text-on-surface"
      :class="compact ? 'text-headline-sm' : 'text-headline-md'"
    >
      PfoBoard
    </span>
  </NuxtLink>
</template>
