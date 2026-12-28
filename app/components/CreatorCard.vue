<script setup lang="ts">
import type { CreatorListItem } from '#shared/types/creator'

defineProps<{ creator: CreatorListItem; badge?: string }>()

const priceFormatter = new Intl.NumberFormat('th-TH')
</script>

<template>
  <article
    class="flex flex-col justify-between gap-3 rounded-sm border border-outline-variant bg-surface-container-low p-4 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
  >
    <header class="flex items-center gap-3">
      <UserAvatar :name="creator.name" :src="creator.avatarUrl" size="lg" />
      <div class="min-w-0 flex-1">
        <p v-if="badge" class="truncate font-label text-label-sm text-primary">{{ badge }}</p>
        <h3 class="truncate font-title text-title-md text-on-surface">{{ creator.name }}</h3>
        <p class="truncate font-body text-body-md text-on-surface-variant">{{ creator.specialties }}</p>
      </div>
    </header>

    <div class="flex flex-wrap items-center gap-x-3 gap-y-1 font-body text-body-md text-on-surface-variant">
      <span class="inline-flex items-center gap-1 text-primary">
        <span class="material-symbols-outlined text-title-md" aria-hidden="true">star</span>
        <span class="font-label text-label-md tabular-nums">{{ creator.rating.toFixed(1) }}</span>
      </span>
      <span>งานสำเร็จ {{ creator.completedJobs }} งาน</span>
      <span>เริ่มต้น ฿{{ priceFormatter.format(creator.startingPrice) }}</span>
    </div>

    <footer class="flex items-center justify-between border-t border-outline-variant/60 pt-2">
      <span
        class="rounded-full px-2.5 py-0.5 font-label text-label-sm"
        :class="
          creator.available
            ? 'bg-accent text-on-accent'
            : 'bg-surface-container text-on-surface'
        "
      >
        {{ creator.available ? 'พร้อมรับงาน' : 'คิวเต็มสัปดาห์นี้' }}
      </span>
      <NuxtLink
        :to="`/creators/${creator.username}`"
        class="font-label text-label-md text-primary transition-colors hover:text-secondary"
      >
        ดูโปรไฟล์
      </NuxtLink>
    </footer>
  </article>
</template>
