<script setup lang="ts">
import type { ServiceListItem } from '#shared/types/service'
import { categories, serviceCategories } from '~/data/discovery'

useHead({
  title: 'PfoBoard — จ้างฟรีแลนซ์มืออาชีพ ได้งานไว ตรงเวลา',
})

const route = useRoute()
const { user } = useAuth()

const searchInput = ref('')

watch(
  () => route.query.q,
  (value) => {
    searchInput.value = typeof value === 'string' ? value : ''
  },
  { immediate: true },
)

const searchQuery = computed(() =>
  typeof route.query.q === 'string' ? route.query.q.trim() : '',
)

const activeCategory = computed(() => {
  const value = typeof route.query.category === 'string' ? route.query.category : 'all'
  return categories.some((category) => category.id === value) ? value : 'all'
})

const { data, pending, error, refresh } = await useAsyncData(
  'home-services',
  async () => {
    const query: Record<string, string | number> = { limit: 8 }
    if (searchQuery.value) query.q = searchQuery.value
    if (activeCategory.value !== 'all') query.category = activeCategory.value

    return await $fetch<{ services: ServiceListItem[] }>('/api/services', { query })
  },
  { watch: [searchQuery, activeCategory] },
)

const services = computed(() => data.value?.services ?? [])
const featured = computed(() => services.value[0] ?? null)

const popularTags = [
  'ออกแบบโลโก้',
  'ทำเว็บ Nuxt',
  'ยิงแอด TikTok',
  'ออกแบบบรรจุภัณฑ์',
]

async function applySearch() {
  const query: Record<string, string> = {}
  if (searchInput.value.trim()) query.q = searchInput.value.trim()
  if (activeCategory.value !== 'all') query.category = activeCategory.value
  await navigateTo({ path: '/', query }, { replace: true })
}

async function selectTag(tag: string) {
  searchInput.value = tag
  await navigateTo({ path: '/', query: { q: tag } }, { replace: true })
}

async function selectCategory(id: string) {
  const query: Record<string, string> = {}
  if (id !== 'all') query.category = id
  if (searchQuery.value) query.q = searchQuery.value
  await navigateTo({ path: '/', query }, { replace: true })
}

async function clearFilters() {
  searchInput.value = ''
  await navigateTo('/', { replace: true })
}
</script>

<template>
  <div>
    <!-- Hero -->
    <section class="border-b border-outline-variant bg-surface-container-low">
      <div
        class="mx-auto grid max-w-7xl grid-cols-1 items-center gap-8 px-4 py-10 sm:px-6 lg:grid-cols-12 lg:py-14"
      >
        <div class="space-y-5 lg:col-span-7">
          <div
            class="inline-flex items-center gap-2 rounded-full border border-outline-variant bg-primary-container px-3 py-1 text-on-primary-container"
          >
            <span class="material-symbols-outlined text-label-md text-primary" aria-hidden="true">
              verified_user
            </span>
            <span class="font-label text-label-sm">คุ้มครองเงินค่าจ้าง 100% จนกว่าคุณจะอนุมัติงาน</span>
          </div>

          <h1 class="font-display text-display-lg-mobile text-on-surface md:text-display-lg">
            จ้างฟรีแลนซ์มืออาชีพ<br>ได้งานไว ตรงเวลา ราคาโปร่งใส
          </h1>
          <p class="max-w-xl font-body text-body-lg text-on-surface-variant">
            รวมฟรีแลนซ์ผ่านการยืนยันตัวตน ครอบคลุมงานออกแบบ พัฒนาเว็บ Nuxt การตลาดออนไลน์
            และตัดต่อวิดีโอ
          </p>

          <form
            class="flex max-w-xl flex-col gap-2 rounded-md border border-outline-variant bg-surface-container-lowest p-2 sm:flex-row"
            role="search"
            @submit.prevent="applySearch"
          >
            <div class="flex flex-1 items-center gap-2 px-3">
              <span class="material-symbols-outlined text-title-md text-on-surface-variant" aria-hidden="true">
                search
              </span>
              <input
                v-model="searchInput"
                type="text"
                aria-label="ค้นหาบริการ"
                placeholder="คุณกำลังมองหาบริการอะไรอยู่?"
                class="w-full border-0 bg-transparent p-0 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-0"
              >
            </div>
            <button
              type="submit"
              class="shrink-0 rounded-[6px] bg-primary px-6 py-2.5 font-label text-label-md text-on-primary transition-colors duration-state-change hover:bg-secondary"
            >
              ค้นหาฟรีแลนซ์
            </button>
          </form>

          <div class="flex flex-wrap items-center gap-2 pt-1">
            <span class="font-label text-label-sm text-on-surface-variant">คำค้นหายอดนิยม:</span>
            <button
              v-for="tag in popularTags"
              :key="tag"
              type="button"
              class="rounded-full bg-primary-container px-3 py-1 font-label text-label-sm text-on-primary-container hover:opacity-90"
              @click="selectTag(tag)"
            >
              {{ tag }}
            </button>
          </div>
        </div>

        <div class="hidden lg:col-span-5 lg:block">
          <div class="space-y-3 rounded-md border border-outline-variant bg-surface-container-lowest p-4 text-on-surface">
            <div class="aspect-video overflow-hidden rounded-[6px] bg-surface-container">
              <img
                v-if="featured?.imageUrl"
                :src="featured.imageUrl"
                :alt="featured.title"
                class="h-full w-full object-cover"
              >
              <div
                v-else
                class="flex h-full w-full items-center justify-center text-on-surface-variant"
                aria-hidden="true"
              >
                <span class="material-symbols-outlined text-headline-lg">image</span>
              </div>
            </div>
            <div class="flex items-center justify-between gap-3">
              <div class="flex min-w-0 items-center gap-3">
                <UserAvatar
                  v-if="featured"
                  :name="featured.creatorName"
                  :src="featured.creatorAvatarUrl"
                  size="md"
                />
                <div
                  v-else
                  class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface-container text-on-surface-variant"
                  aria-hidden="true"
                >
                  <span class="material-symbols-outlined text-title-md">person</span>
                </div>
                <div class="min-w-0">
                  <p class="truncate font-title text-title-md text-on-surface">
                    {{ featured?.title ?? 'ผลงานคัดสรรจากครีเอเตอร์ PfoBoard' }}
                  </p>
                  <p class="truncate font-body text-body-md text-on-surface-variant">
                    <template v-if="featured">โดย {{ featured.creatorName }} · ยืนยันตัวตนแล้ว</template>
                    <template v-else>เลือกดูบริการคุณภาพจากครีเอเตอร์ไทย</template>
                  </p>
                </div>
              </div>
              <span
                class="shrink-0 rounded-full bg-accent-container px-2.5 py-1 font-label text-label-sm text-on-accent-container"
              >
                {{ featured?.badge === 'verified' ? 'ยืนยันแล้ว' : 'Pro' }}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Category quick strip -->
    <section id="categories" class="mx-auto max-w-7xl px-4 pb-4 pt-8 sm:px-6">
      <div class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <button
          v-for="category in serviceCategories"
          :key="category.id"
          type="button"
          class="flex flex-col items-center gap-2 rounded-md border bg-surface-container-lowest p-4 text-center transition-colors duration-state-change hover:border-primary"
          :class="activeCategory === category.id ? 'border-2 border-primary' : 'border-outline-variant'"
          :aria-pressed="activeCategory === category.id"
          @click="selectCategory(category.id)"
        >
          <span class="flex h-10 w-10 items-center justify-center rounded-full bg-primary-container text-primary">
            <span class="material-symbols-outlined" aria-hidden="true">{{ category.icon }}</span>
          </span>
          <span class="font-label text-label-md text-on-surface">{{ category.label }}</span>
        </button>
      </div>
    </section>

    <!-- Recommended services -->
    <section class="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      <div class="flex items-end justify-between gap-4">
        <div>
          <h2 class="font-headline text-headline-lg text-on-surface">บริการแนะนำยอดนิยม</h2>
          <p class="font-body text-body-md text-on-surface-variant">
            คัดสรรฟรีแลนซ์คุณภาพ ส่งงานตรงเวลา และได้รับรีวิวระดับ 5 ดาว
          </p>
        </div>
        <button
          type="button"
          class="inline-flex shrink-0 items-center gap-1 font-label text-label-md text-primary hover:underline"
          @click="clearFilters"
        >
          <span>ดูทั้งหมด</span>
          <span class="material-symbols-outlined text-title-md" aria-hidden="true">arrow_forward</span>
        </button>
      </div>

      <div v-if="pending" class="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <div
          v-for="index in 4"
          :key="index"
          class="overflow-hidden rounded-md border border-outline-variant bg-surface-container-lowest"
        >
          <div class="aspect-[4/3] animate-pulse bg-surface-container" />
          <div class="space-y-3 p-4">
            <div class="h-4 w-2/3 animate-pulse rounded bg-surface-container" />
            <div class="h-4 w-full animate-pulse rounded bg-surface-container" />
            <div class="h-4 w-1/2 animate-pulse rounded bg-surface-container" />
          </div>
        </div>
      </div>

      <div
        v-else-if="error"
        class="flex flex-col items-center justify-center gap-3 rounded-md border border-dashed border-error/40 bg-error-container px-6 py-12 text-center text-on-error-container"
      >
        <span class="material-symbols-outlined text-[40px]" aria-hidden="true">error</span>
        <h3 class="font-headline text-headline-sm">โหลดบริการไม่สำเร็จ</h3>
        <p class="max-w-md font-body text-body-md">กรุณาลองใหม่อีกครั้ง</p>
        <button
          type="button"
          class="mt-1 rounded-[6px] border border-primary px-5 py-2.5 font-label text-label-md text-primary hover:bg-primary-container"
          @click="refresh()"
        >
          ลองอีกครั้ง
        </button>
      </div>

      <div
        v-else-if="services.length"
        class="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4"
      >
        <ServiceCard v-for="service in services" :key="service.id" :service="service" />
      </div>

      <div
        v-else
        class="flex flex-col items-center justify-center gap-3 rounded-md border border-dashed border-outline bg-surface-container-low px-6 py-16 text-center"
      >
        <span class="material-symbols-outlined text-[40px] text-primary" aria-hidden="true">search_off</span>
        <h3 class="font-headline text-headline-sm text-on-surface">ยังไม่พบบริการที่ตรงกับการค้นหา</h3>
        <p class="max-w-md font-body text-body-md text-on-surface-variant">
          ลองเปลี่ยนคำค้นหาหรือหมวดหมู่ แล้วค้นหาอีกครั้ง
        </p>
        <button
          type="button"
          class="mt-1 rounded-[6px] border border-primary px-5 py-2.5 font-label text-label-md text-primary hover:bg-primary-container"
          @click="clearFilters"
        >
          ล้างตัวกรองทั้งหมด
        </button>
      </div>
    </section>

    <!-- Trust strip -->
    <section id="how-it-works" class="border-y border-outline-variant bg-surface-container-lowest">
      <div class="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-4 py-10 sm:px-6 md:grid-cols-3">
        <div class="flex items-start gap-4">
          <div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-[6px] bg-primary-container text-primary">
            <span class="material-symbols-outlined" aria-hidden="true">verified_user</span>
          </div>
          <div>
            <h3 class="font-title text-title-md text-on-surface">ฟรีแลนซ์ยืนยันตัวตนทุกคน</h3>
            <p class="font-body text-body-md text-on-surface-variant">
              ตรวจสอบบัตรประชาชนและผลงานจริงก่อนเปิดรับงาน ลดความเสี่ยงโดนเทงาน
            </p>
          </div>
        </div>
        <div class="flex items-start gap-4">
          <div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-[6px] bg-primary-container text-primary">
            <span class="material-symbols-outlined" aria-hidden="true">shield</span>
          </div>
          <div>
            <h3 class="font-title text-title-md text-on-surface">ระบบคุ้มครองเงิน Escrow</h3>
            <p class="font-body text-body-md text-on-surface-variant">
              เงินค่าจ้างจะถูกเก็บรักษาอย่างปลอดภัย และโอนให้ฟรีแลนซ์เมื่อคุณกดอนุมัติงาน
            </p>
          </div>
        </div>
        <div class="flex items-start gap-4">
          <div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-[6px] bg-primary-container text-primary">
            <span class="material-symbols-outlined" aria-hidden="true">receipt_long</span>
          </div>
          <div>
            <h3 class="font-title text-title-md text-on-surface">ออกใบกำกับภาษี / หัก ณ ที่จ่ายได้</h3>
            <p class="font-body text-body-md text-on-surface-variant">
              รองรับการจ้างงานในนามนิติบุคคล พร้อมเอกสารบัญชีครบถ้วนสำหรับบริษัท
            </p>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>
