<script setup lang="ts">
import type { PortfolioListItem } from '#shared/types/portfolio'

defineProps<{ portfolio: PortfolioListItem; badge?: string }>()
</script>

<template>
  <NuxtLink
    :to="`/portfolio/${portfolio.id}`"
    class="group block rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
    :aria-label="`ดูรายละเอียดผลงาน ${portfolio.title}`"
  >
    <article
      class="flex h-full flex-col overflow-hidden rounded-sm border border-outline-variant bg-surface-container-low shadow-sm transition-all duration-200 group-hover:-translate-y-0.5 group-hover:shadow-md"
    >
      <div class="relative aspect-[4/3] overflow-hidden bg-surface-container">
        <img
          :src="portfolio.image"
          :alt="portfolio.title"
          class="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
          loading="lazy"
        >
        <span
          class="absolute left-3 top-3 rounded-full px-2.5 py-0.5 font-label text-label-sm"
          :class="
            portfolio.status === 'available'
              ? 'bg-accent text-on-accent'
              : 'bg-surface-container text-on-surface'
          "
        >
          {{ portfolio.status === 'available' ? 'พร้อมรับงาน' : 'คิวเต็ม' }}
        </span>
      </div>

      <div class="flex flex-1 flex-col justify-between gap-3 p-4">
        <header class="flex flex-col gap-1">
          <span
            v-if="badge"
            class="w-fit rounded-full bg-accent-container px-2.5 py-0.5 font-label text-label-sm text-on-accent-container"
          >
            {{ badge }}
          </span>
          <h3 class="font-title text-title-md text-on-surface transition-colors group-hover:text-primary">
            {{ portfolio.title }}
          </h3>
          <p class="font-body text-body-md text-on-surface-variant">{{ portfolio.tags }}</p>
        </header>

        <div class="flex items-center justify-between border-t border-outline-variant/60 pt-2">
          <div class="flex min-w-0 items-center gap-2">
            <UserAvatar :name="portfolio.creator" size="xs" />
            <span class="truncate font-label text-label-md text-on-surface">{{ portfolio.creator }}</span>
          </div>
          <div class="flex shrink-0 items-center gap-1 text-on-surface-variant">
            <span class="material-symbols-outlined text-title-md" aria-hidden="true">favorite</span>
            <span class="font-label text-label-sm tabular-nums">{{ portfolio.likes }}</span>
          </div>
        </div>
      </div>
    </article>
  </NuxtLink>
</template>
