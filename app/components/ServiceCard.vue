<script setup lang="ts">
import type { ServiceListItem } from '#shared/types/service'

const props = defineProps<{ service: ServiceListItem }>()

const badgeLabel = computed(() =>
  props.service.badge === 'pro' ? 'Pro' : props.service.badge === 'verified' ? 'ยืนยันแล้ว' : '',
)

const formattedPrice = computed(
  () => `฿${props.service.price.toLocaleString('th-TH')}`,
)
</script>

<template>
  <article
    class="flex flex-col overflow-hidden rounded-md border border-outline-variant bg-surface-container-lowest transition-colors duration-state-change hover:border-primary"
  >
    <div class="aspect-[4/3] overflow-hidden bg-surface-container">
      <img
        v-if="service.imageUrl"
        :src="service.imageUrl"
        :alt="service.title"
        class="h-full w-full object-cover"
        loading="lazy"
      >
      <div
        v-else
        class="flex h-full w-full items-center justify-center text-on-surface-variant"
        aria-hidden="true"
      >
        <span class="material-symbols-outlined text-headline-lg">image</span>
      </div>
    </div>

    <div class="flex flex-1 flex-col justify-between gap-3 p-4">
      <div class="space-y-2">
        <div class="flex items-center justify-between gap-2">
          <div class="flex min-w-0 items-center gap-2">
            <UserAvatar :name="service.creatorName" :src="service.creatorAvatarUrl" size="xs" />
            <span class="truncate font-body text-body-md text-on-surface-variant">
              {{ service.creatorName }}
            </span>
          </div>
          <span
            v-if="service.badge"
            class="shrink-0 rounded-full px-2 py-0.5 font-label text-label-sm"
            :class="
              service.badge === 'pro'
                ? 'bg-accent-container text-on-accent-container'
                : 'bg-success-container text-on-success-container'
            "
          >
            {{ badgeLabel }}
          </span>
        </div>

        <h3 class="line-clamp-2 font-title text-title-md text-on-surface">
          {{ service.title }}
        </h3>
      </div>

      <div class="flex items-center justify-between gap-2 border-t border-outline-variant pt-3">
        <div class="flex items-center gap-1 text-body-md">
          <span class="material-symbols-outlined text-title-md text-secondary" aria-hidden="true">star</span>
          <span class="font-label text-label-md text-on-surface">{{ service.rating.toFixed(1) }}</span>
          <span class="font-body text-body-md text-on-surface-variant">({{ service.reviewCount }})</span>
        </div>
        <div class="text-right">
          <span class="block font-body text-label-sm text-on-surface-variant">เริ่มต้น</span>
          <span class="font-mono text-mono-sm font-semibold text-primary">{{ formattedPrice }}</span>
        </div>
      </div>
    </div>
  </article>
</template>
