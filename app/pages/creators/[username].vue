<script setup lang="ts">
import type { CreatorProfileResponse, FollowToggleResponse } from '#shared/types/creator'

const route = useRoute()
const { user } = useAuth()

const username = computed(() => String(route.params.username ?? ''))

const { data, error } = await useFetch<CreatorProfileResponse>(
  () => `/api/creators/${username.value}`,
)

if (error.value || !data.value) {
  const statusCode = error.value?.statusCode ?? 404
  throw createError({
    statusCode,
    statusMessage: statusCode === 404 ? 'ไม่พบครีเอเตอร์รายนี้' : 'โหลดข้อมูลครีเอเตอร์ไม่สำเร็จ',
    fatal: true,
  })
}

const profile = computed(() => data.value!)
const creator = computed(() => profile.value.creator)
const portfolios = computed(() => profile.value.portfolios)
const reviews = computed(() => profile.value.reviews)

const isOwnProfile = computed(
  () => Boolean(user.value && user.value.username === creator.value.username),
)

const specialtyTags = computed(() =>
  creator.value.specialties
    .split('•')
    .map((item) => item.trim())
    .filter(Boolean),
)

const coverImage = computed(
  () => creator.value.coverImage ?? portfolios.value[0]?.image ?? '/images/hero-studio.svg',
)

const notice = ref('')

useHead(() => ({
  title: `${creator.value.name} — PfoBoard`,
  meta: [
    {
      name: 'description',
      content: creator.value.bio ?? `${creator.value.name} ครีเอเตอร์บน PfoBoard`,
    },
  ],
}))

const followerCount = ref(creator.value.followerCount)
const following = ref(creator.value.isFollowing)
const followBusy = ref(false)

function formatReviewDate(value: string): string {
  return new Intl.DateTimeFormat('th-TH', { dateStyle: 'medium' }).format(new Date(value))
}

async function toggleFollow() {
  notice.value = ''

  if (!user.value) {
    await navigateTo({ path: '/login', query: { redirect: route.fullPath } })
    return
  }

  if (followBusy.value) return
  followBusy.value = true

  try {
    const result = await $fetch<FollowToggleResponse>(
      `/api/creators/${creator.value.username}/follow`,
      { method: 'POST' },
    )
    following.value = result.following
    followerCount.value = result.followerCount
    notice.value = result.following
      ? `ติดตาม ${creator.value.name} แล้ว`
      : `เลิกติดตาม ${creator.value.name} แล้ว`
  } catch (error) {
    notice.value = getApiErrorMessage(error, 'ทำรายการติดตามไม่สำเร็จ')
  } finally {
    followBusy.value = false
  }
}

async function hire() {
  notice.value = ''

  if (!user.value) {
    await navigateTo({ path: '/login', query: { redirect: route.fullPath } })
    return
  }

  document.getElementById('creator-portfolios')?.scrollIntoView({ behavior: 'smooth' })
  notice.value = 'เลือกผลงานที่ต้องการแล้วกด “ดูแพ็กเกจบริการ” หรือเปิดหน้ารายละเอียดเพื่อเริ่มส่งบรีฟ'
}
</script>

<template>
  <div class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
    <div class="flex flex-col gap-8">
      <section class="overflow-hidden rounded-md border border-outline-variant bg-surface-container-low shadow-sm">
        <div class="h-48 overflow-hidden border-b border-outline-variant bg-surface-container sm:h-56">
          <img :src="coverImage" :alt="`ภาพปก ${creator.name}`" class="h-full w-full object-cover">
        </div>

        <div class="flex flex-col justify-between gap-4 px-6 pb-6 pt-4 md:flex-row md:items-end sm:px-8">
          <div class="flex items-end gap-4">
            <div class="-mt-14 shrink-0 rounded-full border-4 border-surface-container-low shadow-sm">
              <UserAvatar :name="creator.name" :src="creator.avatarUrl" size="xl" />
            </div>
            <div class="flex flex-col gap-1">
              <div class="flex flex-wrap items-center gap-2.5">
                <h1 class="font-headline text-headline-lg text-on-surface">{{ creator.name }}</h1>
                <span
                  class="rounded-full px-2.5 py-0.5 font-label text-label-sm"
                  :class="creator.available ? 'bg-accent text-on-accent' : 'bg-surface-container text-on-surface-variant'"
                >
                  {{ creator.available ? 'พร้อมรับงาน' : 'คิวเต็ม' }}
                </span>
              </div>
              <p class="font-body text-body-md text-on-surface-variant">
                {{ creator.specialties }} • เริ่มต้น ฿{{ creator.startingPrice.toLocaleString('th-TH') }} • ผู้ติดตาม {{ followerCount.toLocaleString('th-TH') }} คน
              </p>
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-3">
            <NuxtLink
              v-if="isOwnProfile"
              to="/dashboard/profile"
              class="inline-flex items-center justify-center rounded bg-primary px-5 py-2.5 font-label text-label-md text-on-primary transition-colors hover:bg-secondary"
            >
              แก้ไขโปรไฟล์
            </NuxtLink>
            <template v-else>
              <button
                type="button"
                class="inline-flex items-center justify-center rounded border border-primary bg-surface-container-low px-5 py-2.5 font-label text-label-md text-primary transition-colors hover:bg-primary-container disabled:opacity-60"
                :disabled="followBusy"
                :aria-pressed="following"
                @click="toggleFollow"
              >
                {{ following ? 'ติดตามแล้ว' : 'ติดตาม' }}
              </button>
              <NuxtLink
                v-if="portfolios.length"
                :to="`/services/${portfolios[0]!.id}`"
                class="inline-flex items-center justify-center rounded border border-primary bg-surface-container-low px-5 py-2.5 font-label text-label-md text-primary transition-colors hover:bg-primary-container"
              >
                ดูแพ็กเกจบริการ
              </NuxtLink>
              <button
                type="button"
                class="inline-flex items-center justify-center rounded bg-primary px-5 py-2.5 font-label text-label-md text-on-primary transition-colors hover:bg-secondary"
                @click="hire"
              >
                จ้างงานจากผลงาน
              </button>
              <NuxtLink
                :to="`/dashboard/report?user=${creator.username}`"
                class="inline-flex items-center justify-center gap-1.5 rounded border border-outline-variant bg-surface-container-lowest px-4 py-2.5 font-label text-label-md text-on-surface-variant transition-colors hover:border-primary hover:text-primary"
                aria-label="รายงานหรือบล็อกผู้ใช้งาน"
              >
                <span class="material-symbols-outlined text-title-md" aria-hidden="true">flag</span>
              </NuxtLink>
            </template>
          </div>
        </div>
      </section>

      <div
        v-if="notice"
        role="status"
        class="rounded-[6px] border border-accent/50 bg-accent-container px-4 py-2.5 font-body text-body-md text-on-accent-container"
      >
        {{ notice }}
      </div>

      <div class="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        <div class="flex flex-col gap-6 lg:col-span-4">
          <section class="flex flex-col gap-4 rounded-sm border border-outline-variant bg-surface-container-low p-6 shadow-sm">
            <h2 class="font-headline text-headline-sm text-on-surface">เกี่ยวกับครีเอเตอร์</h2>
            <p class="font-body text-body-md text-on-surface-variant">
              {{ creator.bio ?? 'ครีเอเตอร์คุณภาพจาก PfoBoard พร้อมรับงานออกแบบและงานสร้างสรรค์' }}
            </p>
            <div v-if="specialtyTags.length" class="flex flex-wrap gap-2 border-t border-outline-variant/60 pt-2">
              <span
                v-for="tag in specialtyTags"
                :key="tag"
                class="rounded bg-surface-container px-3 py-1 font-label text-label-sm text-on-surface"
              >
                {{ tag }}
              </span>
            </div>
          </section>

          <section class="flex flex-col gap-4 rounded-sm border border-outline-variant bg-surface-container-low p-6 shadow-sm">
            <h2 class="font-headline text-headline-sm text-on-surface">สถิติการทำงาน</h2>
            <div class="grid grid-cols-3 gap-2 border-y border-outline-variant/60 py-3 text-center">
              <div>
                <span class="block font-headline text-headline-sm tabular-nums text-on-surface">
                  {{ creator.rating.toFixed(1) }}
                </span>
                <span class="font-label text-label-sm text-on-surface-variant">คะแนนรีวิว</span>
              </div>
              <div>
                <span class="block font-headline text-headline-sm tabular-nums text-on-surface">
                  {{ creator.completedJobs }}
                </span>
                <span class="font-label text-label-sm text-on-surface-variant">งานสำเร็จ</span>
              </div>
              <div>
                <span class="block font-headline text-headline-sm text-on-surface">
                  {{ creator.portfolioCount }}
                </span>
                <span class="font-label text-label-sm text-on-surface-variant">ผลงาน</span>
              </div>
            </div>
            <p class="font-body text-body-md text-on-surface-variant">{{ creator.responseTime }}</p>
          </section>

          <section class="flex flex-col gap-4 rounded-sm border border-outline-variant bg-surface-container-low p-6 shadow-sm">
            <div class="flex items-center justify-between">
              <h2 class="font-headline text-headline-sm text-on-surface">
                รีวิวจากผู้ว่าจ้าง ({{ creator.reviewCount }})
              </h2>
              <span class="font-label text-label-md tabular-nums text-primary">
                ★ {{ creator.rating.toFixed(1) }}
              </span>
            </div>
            <div v-if="reviews.length" class="flex flex-col gap-3">
              <article
                v-for="review in reviews"
                :key="review.id"
                class="rounded border border-outline-variant/60 bg-surface-container-lowest p-4"
              >
                <div class="flex flex-wrap items-start justify-between gap-2">
                  <div class="flex flex-col">
                    <div class="flex flex-wrap items-center gap-2">
                      <span class="font-label text-label-md text-on-surface">{{ review.author }}</span>
                      <span
                        v-if="review.verified"
                        class="inline-flex items-center gap-0.5 rounded-full bg-success-container px-2 py-0.5 font-label text-label-sm text-on-success-container"
                      >
                        <span class="material-symbols-outlined text-[14px]" aria-hidden="true">verified</span>
                        ยืนยันการจ้าง
                      </span>
                    </div>
                    <span class="font-body text-label-sm text-on-surface-variant">
                      {{ review.project }} • {{ review.serviceTitle }}
                    </span>
                    <span class="font-body text-label-sm text-on-surface-variant">
                      {{ formatReviewDate(review.createdAt) }}
                    </span>
                  </div>
                  <span class="font-label text-label-md tabular-nums text-primary">
                    ★ {{ review.rating.toFixed(1) }}
                  </span>
                </div>
                <p class="mt-2 font-body text-body-md text-on-surface-variant">{{ review.text }}</p>
              </article>
            </div>
            <p v-else class="rounded border border-dashed border-outline-variant bg-surface-container-lowest px-4 py-6 text-center font-body text-body-md text-on-surface-variant">
              ยังไม่มีรีวิวที่แสดงในขณะนี้ — รีวิวจะปรากฏหลังงานเสร็จสมบูรณ์
            </p>
          </section>
        </div>

        <div class="flex flex-col gap-8 lg:col-span-8">
          <section id="creator-portfolios" class="flex flex-col gap-4">
            <div class="flex items-center justify-between">
              <h2 class="font-headline text-headline-md text-on-surface">
                ผลงานในบอร์ด ({{ portfolios.length }})
              </h2>
              <span class="font-label text-label-md text-on-surface-variant">เรียงตามล่าสุด</span>
            </div>

            <div v-if="portfolios.length" class="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <NuxtLink
                v-for="portfolio in portfolios"
                :key="portfolio.id"
                :to="`/portfolio/${portfolio.id}`"
                class="group overflow-hidden rounded-sm border border-outline-variant bg-surface-container-low shadow-sm transition-shadow hover:shadow-md"
              >
                <div class="aspect-[4/3] overflow-hidden bg-surface-container">
                  <img
                    :src="portfolio.image"
                    :alt="portfolio.title"
                    class="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                    loading="lazy"
                  >
                </div>
                <div class="flex items-center justify-between gap-2 p-4">
                  <div class="min-w-0">
                    <h3 class="truncate font-title text-title-md text-on-surface">{{ portfolio.title }}</h3>
                    <p class="truncate font-body text-body-md text-on-surface-variant">{{ portfolio.tags }}</p>
                  </div>
                  <span class="shrink-0 font-label text-label-sm tabular-nums text-on-surface-variant">
                    {{ portfolio.likes }} ♥
                  </span>
                </div>
              </NuxtLink>
            </div>
            <p v-else class="rounded border border-dashed border-outline-variant px-6 py-12 text-center font-body text-body-md text-on-surface-variant">
              ครีเอเตอร์รายนี้ยังไม่มีผลงานเผยแพร่
            </p>
          </section>

          <section v-if="portfolios.length" class="flex flex-col gap-4">
            <h2 class="font-headline text-headline-md text-on-surface">แพ็กเกจบริการที่เปิดรับ</h2>
            <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <article
                v-for="portfolio in portfolios.slice(0, 4)"
                :key="`package-${portfolio.id}`"
                class="flex flex-col justify-between gap-4 rounded-sm border border-outline-variant bg-surface-container-low p-5 shadow-sm"
              >
                <div class="flex flex-col gap-1">
                  <h3 class="font-title text-title-md text-on-surface">{{ portfolio.title }}</h3>
                  <p class="font-body text-body-md text-on-surface-variant">
                    {{ portfolio.tags }} • ปรับแต่งตามบรีฟ
                  </p>
                </div>
                <div class="flex items-center justify-between border-t border-outline-variant/60 pt-3">
                  <span class="font-headline text-headline-sm tabular-nums text-primary">
                    ฿{{ portfolio.startingPrice.toLocaleString('th-TH') }}
                  </span>
                  <NuxtLink
                    :to="`/portfolio/${portfolio.id}`"
                    class="font-label text-label-md text-primary hover:underline"
                  >
                    ดูรายละเอียด
                  </NuxtLink>
                </div>
              </article>
            </div>
          </section>
        </div>
      </div>
    </div>
  </div>
</template>
