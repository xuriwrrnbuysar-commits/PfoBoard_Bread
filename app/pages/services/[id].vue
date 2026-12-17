<script setup lang="ts">
import type { ServiceDetailResponse, ServicePackage } from '#shared/types/service'

const route = useRoute()
const { user } = useAuth()

const serviceId = computed(() => String(route.params.id ?? ''))

const { data, error } = await useFetch<ServiceDetailResponse>(
  () => `/api/services/${serviceId.value}`,
)

if (error.value || !data.value) {
  const statusCode = error.value?.statusCode ?? 404
  throw createError({
    statusCode,
    statusMessage:
      statusCode === 404 ? 'ไม่พบบริการนี้ หรือถูกลบไปแล้ว' : 'โหลดบริการไม่สำเร็จ',
    fatal: true,
  })
}

const service = computed(() => data.value!.service)
const gallery = computed(() =>
  service.value.images.length ? service.value.images : [service.value.coverImage],
)

useHead(() => ({
  title: `${service.value.title} — PfoBoard`,
  meta: [{ name: 'description', content: service.value.description.slice(0, 160) }],
}))

const priceFormatter = new Intl.NumberFormat('th-TH')

function formatReviewDate(value: string): string {
  return new Intl.DateTimeFormat('th-TH', { dateStyle: 'medium' }).format(new Date(value))
}

const statusLabel = computed(() =>
  service.value.status === 'available' ? 'พร้อมรับงาน' : 'คิวงานเต็ม',
)

async function selectPackage(item: ServicePackage) {
  const target = `/services/${service.value.id}/hire?package=${item.id}`

  if (!user.value) {
    await navigateTo({ path: '/login', query: { redirect: target } })
    return
  }

  await navigateTo(target)
}
</script>

<template>
  <div class="mx-auto flex max-w-7xl flex-col gap-8 px-4 py-8 sm:px-6 lg:px-8">
    <!-- Header -->
    <div class="flex flex-col gap-3">
      <NuxtLink
        :to="`/creators/${service.creator.username}`"
        class="inline-flex items-center gap-1.5 self-start font-label text-label-md text-on-surface-variant transition-colors hover:text-primary"
      >
        <span class="material-symbols-outlined text-title-md" aria-hidden="true">arrow_back</span>
        <span>กลับไปหน้าโปรไฟล์ครีเอเตอร์</span>
      </NuxtLink>

      <div class="flex flex-wrap items-center justify-between gap-4">
        <div class="flex items-center gap-4">
          <UserAvatar :name="service.creator.name" :src="service.creator.avatarUrl" size="lg" />
          <div class="flex flex-col gap-0.5">
            <h1 class="font-headline text-headline-lg text-on-surface">{{ service.title }}</h1>
            <p class="font-body text-body-md text-on-surface-variant">
              โดย {{ service.creator.name }} • ★ {{ service.rating.toFixed(1) }}
              ({{ service.reviewCount }} รีวิว) • {{ service.creator.responseTime }}
            </p>
          </div>
        </div>
        <span
          class="shrink-0 rounded-full px-3 py-1 font-label text-label-sm"
          :class="
            service.status === 'available'
              ? 'bg-accent text-on-accent'
              : 'bg-surface-container text-on-surface'
          "
        >
          {{ statusLabel }}
        </span>
      </div>
    </div>

    <!-- Preview images -->
    <section class="grid grid-cols-1 gap-5 md:grid-cols-3">
      <img
        :src="gallery[0]"
        :alt="service.title"
        class="aspect-[16/9] w-full rounded-md border border-outline-variant object-cover md:col-span-2"
      >
      <div class="grid grid-cols-2 gap-4 md:grid-cols-1">
        <img
          v-for="(image, index) in gallery.slice(1, 3)"
          :key="index"
          :src="image"
          :alt="`${service.title} ตัวอย่างที่ ${index + 2}`"
          class="aspect-[16/9] w-full rounded-sm border border-outline-variant object-cover"
        >
      </div>
    </section>

    <!-- Description -->
    <section class="flex flex-col gap-2">
      <h2 class="font-headline text-headline-sm text-on-surface">รายละเอียดบริการ</h2>
      <p class="font-body text-body-lg text-on-surface-variant">{{ service.description }}</p>
      <p v-if="service.tags" class="font-body text-body-md text-on-surface-variant">
        สิ่งที่ได้รับ: {{ service.tags }}
      </p>
    </section>

    <!-- Packages -->
    <section class="flex flex-col gap-4">
      <h2 class="font-headline text-headline-md text-on-surface">เปรียบเทียบแพ็กเกจบริการ</h2>

      <div class="grid grid-cols-1 items-stretch gap-6 md:grid-cols-3">
        <article
          v-for="item in service.packages"
          :key="item.id"
          class="flex h-full flex-col justify-between gap-5 rounded-sm border bg-surface-container-low p-6"
          :class="
            item.recommended
              ? 'border-2 border-primary shadow-sm'
              : 'border border-outline-variant'
          "
        >
          <div class="flex flex-col gap-3">
            <div class="flex items-center justify-between gap-2">
              <span class="font-label text-label-md text-secondary">{{ item.name }}</span>
              <span
                v-if="item.recommended"
                class="rounded-full bg-accent px-2.5 py-0.5 font-label text-label-sm text-on-accent"
              >
                แนะนำ
              </span>
            </div>
            <p class="font-headline text-headline-lg tabular-nums text-primary">
              ฿{{ priceFormatter.format(item.price) }}
            </p>
            <p class="font-body text-body-md text-on-surface-variant">{{ item.description }}</p>
            <ul class="space-y-1.5 border-t border-outline-variant/60 pt-2 font-body text-body-md text-on-surface">
              <li v-for="deliverable in item.deliverables" :key="deliverable">• {{ deliverable }}</li>
            </ul>
          </div>
          <button
            type="button"
            class="inline-flex w-full items-center justify-center rounded px-5 py-2.5 font-label text-label-md transition-colors"
            :class="
              item.recommended
                ? 'bg-primary text-on-primary hover:bg-secondary'
                : 'border border-primary bg-surface-container-low text-primary hover:bg-primary-container'
            "
            @click="selectPackage(item)"
          >
            เลือกแพ็กเกจ
          </button>
        </article>
      </div>
    </section>

    <!-- Reviews -->
    <section
      v-if="service.reviews.length"
      class="flex flex-col gap-4 rounded-sm border border-outline-variant bg-surface-container-low p-6"
    >
      <div class="flex items-center justify-between gap-3">
        <h2 class="font-headline text-headline-sm text-on-surface">รีวิวบริการนี้</h2>
        <span class="font-label text-label-md tabular-nums text-primary">
          ★ {{ service.rating.toFixed(1) }} / 5.0
        </span>
      </div>
      <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
        <article
          v-for="review in service.reviews"
          :key="review.id"
          class="flex flex-col gap-1.5 rounded border border-outline-variant/60 bg-surface-container-lowest p-4"
        >
          <div class="flex items-start justify-between gap-3">
            <div class="flex min-w-0 flex-col gap-0.5">
              <div class="flex flex-wrap items-center gap-2">
                <span class="font-title text-title-md text-on-surface">
                  {{ review.author }} ({{ review.project }})
                </span>
                <span
                  v-if="review.verified"
                  class="inline-flex items-center gap-0.5 rounded-full bg-success-container px-2 py-0.5 font-label text-label-sm text-on-success-container"
                >
                  <span class="material-symbols-outlined text-[14px]" aria-hidden="true">verified</span>
                  ยืนยันการจ้าง
                </span>
              </div>
              <span class="font-body text-label-sm text-on-surface-variant">
                {{ formatReviewDate(review.createdAt) }}
              </span>
            </div>
            <span class="shrink-0 font-label text-label-sm tabular-nums text-on-surface-variant">
              ★ {{ review.rating.toFixed(1) }}
            </span>
          </div>
          <p class="font-body text-body-md text-on-surface-variant">{{ review.text }}</p>
        </article>
      </div>
    </section>
  </div>
</template>
