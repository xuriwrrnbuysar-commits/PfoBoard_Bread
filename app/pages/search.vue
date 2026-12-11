<script setup lang="ts">
import type { CreatorListItem } from '#shared/types/creator'
import type { PortfolioListItem } from '#shared/types/portfolio'
import { categories, mockCreatorList, mockPortfolioList } from '~/data/mock'

useHead({
  title: 'ค้นหาผลงานและครีเอเตอร์ — PfoBoard',
})

const route = useRoute()
const { user } = useAuth()

const searchInput = ref('')
const activeTab = ref<'works' | 'creators'>('works')

const queryString = (key: string) =>
  typeof route.query[key] === 'string' ? (route.query[key] as string) : ''

const searchQuery = computed(() => queryString('q').trim())
const activeCategory = computed(() => {
  const value = queryString('category')
  return categories.some((category) => category.id === value) ? value : ''
})
const priceRange = computed(() => queryString('price'))
const availableOnly = computed(() => queryString('available') === 'true')

watch(
  () => route.query.q,
  (value) => {
    searchInput.value = typeof value === 'string' ? value : ''
  },
  { immediate: true },
)

watch(
  () => route.query.tab,
  (value) => {
    activeTab.value = value === 'creators' ? 'creators' : 'works'
  },
  { immediate: true },
)

const priceFilters = [
  { id: '', label: 'ทุกระดับราคา' },
  { id: 'under-5000', label: 'ไม่เกิน ฿5,000' },
  { id: '5000-15000', label: '฿5,000 – ฿15,000' },
  { id: 'over-15000', label: 'มากกว่า ฿15,000' },
]

function priceToRange(value: string): { minPrice?: number; maxPrice?: number } {
  if (value === 'under-5000') return { maxPrice: 5000 }
  if (value === '5000-15000') return { minPrice: 5000, maxPrice: 15000 }
  if (value === 'over-15000') return { minPrice: 15000 }
  return {}
}

const { data: worksData, pending: worksPending, error: worksError, refresh: refreshWorks } =
  await useAsyncData(
    'search-works',
    async () => {
      const query: Record<string, string | number> = { limit: 24 }
      if (searchQuery.value) query.q = searchQuery.value
      if (activeCategory.value) query.category = activeCategory.value
      if (availableOnly.value) query.available = 'true'
      const range = priceToRange(priceRange.value)
      if (range.minPrice !== undefined) query.minPrice = range.minPrice
      if (range.maxPrice !== undefined) query.maxPrice = range.maxPrice

      try {
        return await $fetch<{ portfolios: PortfolioListItem[] }>('/api/portfolios', { query })
      } catch {
        return {
          portfolios: mockPortfolioList({
            q: searchQuery.value,
            category: activeCategory.value,
            minPrice: range.minPrice,
            maxPrice: range.maxPrice,
            available: availableOnly.value,
            limit: 24,
          }),
        }
      }
    },
    { watch: [searchQuery, activeCategory, priceRange, availableOnly] },
  )

const { data: creatorsData, pending: creatorsPending, error: creatorsError, refresh: refreshCreators } =
  await useAsyncData(
    'search-creators',
    async () => {
      const query: Record<string, string | number> = { limit: 24 }
      if (searchQuery.value) query.q = searchQuery.value
      if (availableOnly.value) query.available = 'true'

      try {
        return await $fetch<{ creators: CreatorListItem[] }>('/api/creators', { query })
      } catch {
        return {
          creators: mockCreatorList({
            q: searchQuery.value,
            available: availableOnly.value,
            limit: 24,
          }),
        }
      }
    },
    { watch: [searchQuery, availableOnly] },
  )

const works = computed(() => worksData.value?.portfolios ?? [])
const creators = computed(() => creatorsData.value?.creators ?? [])

async function updateQuery(patch: Record<string, string | undefined>, resetTab = false) {
  const query: Record<string, string> = {}
  const merged = {
    q: queryString('q'),
    category: queryString('category'),
    price: queryString('price'),
    available: queryString('available'),
    tab: queryString('tab'),
    ...patch,
  }

  for (const [key, value] of Object.entries(merged)) {
    if (value) query[key] = value
  }
  if (!resetTab && activeTab.value === 'creators') query.tab = 'creators'

  await navigateTo({ path: '/search', query }, { replace: true })
}

async function submitSearch() {
  await updateQuery({ q: searchInput.value.trim() || undefined })
}

async function selectCategory(id: string) {
  await updateQuery({ category: activeCategory.value === id ? undefined : id })
}

async function selectPrice(id: string) {
  await updateQuery({ price: id || undefined })
}

async function toggleAvailable() {
  await updateQuery({ available: availableOnly.value ? undefined : 'true' })
}

async function selectTab(tab: 'works' | 'creators') {
  activeTab.value = tab
  await updateQuery({ tab: tab === 'creators' ? 'creators' : undefined }, true)
}

async function resetFilters() {
  searchInput.value = ''
  await navigateTo('/search', { replace: true })
}

const resultCount = computed(() => (activeTab.value === 'works' ? works.value.length : creators.value.length))
const loading = computed(() => (activeTab.value === 'works' ? worksPending.value : creatorsPending.value))
const loadError = computed(() => (activeTab.value === 'works' ? worksError.value : creatorsError.value))

function refreshActive() {
  return activeTab.value === 'works' ? refreshWorks() : refreshCreators()
}

const categoryLabel = (id: string) => categories.find((category) => category.id === id)?.label ?? id
</script>

<template>
  <div class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
    <div class="flex flex-col gap-8">
      <!-- Search hero -->
      <section class="mx-auto flex w-full max-w-2xl flex-col gap-3">
        <h1 class="text-center font-headline text-headline-lg text-on-surface">ค้นหาผลงานและครีเอเตอร์</h1>
        <form
          role="search"
          class="flex items-center overflow-hidden rounded border border-outline-variant bg-surface-container-lowest focus-within:border-primary"
          @submit.prevent="submitSearch"
        >
          <span class="flex items-center pl-3.5 text-on-surface-variant" aria-hidden="true">
            <span class="material-symbols-outlined text-headline-sm">search</span>
          </span>
          <input
            v-model="searchInput"
            type="search"
            aria-label="ค้นหาผลงานหรือทักษะ"
            placeholder="ลองค้นหา โลโก้, บรรจุภัณฑ์, เว็บไซต์, ภาพประกอบ..."
            class="w-full border-0 bg-transparent px-3 py-2.5 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:ring-0"
          >
          <button
            type="submit"
            class="inline-flex shrink-0 items-center justify-center rounded bg-primary px-5 py-2.5 font-label text-label-md text-on-primary transition-colors hover:bg-secondary"
          >
            ค้นหา
          </button>
        </form>
      </section>

      <div class="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        <!-- Filters -->
        <aside class="flex flex-col gap-5 rounded-sm border border-outline-variant bg-surface-container-low p-5 lg:col-span-3">
          <div class="flex items-center justify-between">
            <h2 class="font-headline text-headline-sm text-on-surface">ตัวกรอง</h2>
            <button
              type="button"
              class="font-label text-label-sm text-primary hover:underline"
              @click="resetFilters"
            >
              ล้างทั้งหมด
            </button>
          </div>

          <div class="flex flex-col gap-2">
            <span class="font-label text-label-md text-on-surface">หมวดหมู่งาน</span>
            <label
              v-for="category in categories.filter((item) => item.id !== 'all')"
              :key="category.id"
              class="flex items-center gap-2 font-body text-body-md text-on-surface"
            >
              <input
                type="checkbox"
                class="rounded border-outline text-primary focus:ring-primary"
                :checked="activeCategory === category.id"
                @change="selectCategory(category.id)"
              >
              <span>{{ categoryLabel(category.id) }}</span>
            </label>
          </div>

          <div class="flex flex-col gap-2 border-t border-outline-variant/60 pt-4">
            <span class="font-label text-label-md text-on-surface">งบประมาณเริ่มต้น</span>
            <label
              v-for="price in priceFilters"
              :key="price.id || 'any'"
              class="flex items-center gap-2 font-body text-body-md text-on-surface"
            >
              <input
                type="radio"
                name="price"
                class="border-outline text-primary focus:ring-primary"
                :checked="priceRange === price.id"
                @change="selectPrice(price.id)"
              >
              <span>{{ price.label }}</span>
            </label>
          </div>

          <div class="border-t border-outline-variant/60 pt-4">
            <label class="flex items-center gap-2 font-body text-body-md text-on-surface">
              <input
                type="checkbox"
                class="rounded border-outline text-primary focus:ring-primary"
                :checked="availableOnly"
                @change="toggleAvailable"
              >
              <span>เฉพาะครีเอเตอร์ที่พร้อมรับงาน</span>
            </label>
          </div>
        </aside>

        <!-- Results -->
        <div class="flex flex-col gap-6 lg:col-span-9">
          <div class="flex flex-wrap items-center justify-between gap-3 border-b border-outline-variant pb-3">
            <div class="flex items-center gap-3" role="tablist" aria-label="ประเภทผลการค้นหา">
              <button
                type="button"
                role="tab"
                class="rounded-full px-4 py-1.5 font-label text-label-md transition-colors"
                :class="activeTab === 'works' ? 'bg-primary text-on-primary' : 'border border-outline-variant bg-surface-container-low text-on-surface'"
                :aria-selected="activeTab === 'works'"
                @click="selectTab('works')"
              >
                ผลงาน ({{ works.length }})
              </button>
              <button
                type="button"
                role="tab"
                class="rounded-full px-4 py-1.5 font-label text-label-md transition-colors"
                :class="activeTab === 'creators' ? 'bg-primary text-on-primary' : 'border border-outline-variant bg-surface-container-low text-on-surface'"
                :aria-selected="activeTab === 'creators'"
                @click="selectTab('creators')"
              >
                ครีเอเตอร์ ({{ creators.length }})
              </button>
            </div>
            <span class="font-body text-body-md text-on-surface-variant">
              พบ {{ resultCount }} รายการ
              <template v-if="searchQuery">สำหรับ “{{ searchQuery }}”</template>
            </span>
          </div>

          <div v-if="loading" class="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
            <div
              v-for="index in 6"
              :key="index"
              class="overflow-hidden rounded-sm border border-outline-variant bg-surface-container-low"
            >
              <div class="aspect-[4/3] animate-pulse bg-surface-container" />
              <div class="space-y-3 p-4">
                <div class="h-4 w-2/3 animate-pulse rounded bg-surface-container" />
                <div class="h-4 w-1/2 animate-pulse rounded bg-surface-container" />
              </div>
            </div>
          </div>

          <div
            v-else-if="loadError"
            class="flex flex-col items-center justify-center gap-3 rounded-md border border-dashed border-error/40 bg-error-container px-6 py-12 text-center text-on-error-container"
          >
            <span class="material-symbols-outlined text-[40px]" aria-hidden="true">error</span>
            <h3 class="font-headline text-headline-sm">โหลดผลการค้นหาไม่สำเร็จ</h3>
            <button
              type="button"
              class="rounded-[6px] border border-primary px-5 py-2.5 font-label text-label-md text-primary hover:bg-primary-container"
              @click="refreshActive"
            >
              ลองอีกครั้ง
            </button>
          </div>

          <template v-else-if="activeTab === 'works'">
            <div v-if="works.length" class="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
              <PortfolioCard v-for="portfolio in works" :key="portfolio.id" :portfolio="portfolio" />
            </div>
            <div
              v-else
              class="flex flex-col items-center justify-center gap-3 rounded-md border border-dashed border-outline bg-surface-container-low px-6 py-16 text-center"
            >
              <span class="material-symbols-outlined text-[40px] text-primary" aria-hidden="true">search_off</span>
              <h3 class="font-headline text-headline-sm text-on-surface">ยังไม่พบผลงานที่ตรงกับเงื่อนไข</h3>
              <p class="max-w-md font-body text-body-md text-on-surface-variant">
                ลองเปลี่ยนคำค้นหา หมวดหมู่ หรือช่วงราคา แล้วค้นหาอีกครั้ง
              </p>
              <button
                type="button"
                class="rounded-[6px] border border-primary px-5 py-2.5 font-label text-label-md text-primary hover:bg-primary-container"
                @click="resetFilters"
              >
                ล้างตัวกรองทั้งหมด
              </button>
            </div>
          </template>

          <template v-else>
            <div v-if="creators.length" class="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <NuxtLink
                v-for="creator in creators"
                :key="creator.id"
                :to="`/creators/${creator.username}`"
                class="flex items-center justify-between gap-3 rounded-sm border border-outline-variant bg-surface-container-low p-4 transition-shadow hover:shadow-md"
              >
                <div class="flex min-w-0 items-center gap-3">
                  <UserAvatar :name="creator.name" :src="creator.avatarUrl" size="md" />
                  <div class="min-w-0">
                    <h3 class="truncate font-title text-title-md text-on-surface">{{ creator.name }}</h3>
                    <p class="truncate font-body text-body-md text-on-surface-variant">
                      {{ creator.specialties }} • เริ่มต้น ฿{{ creator.startingPrice.toLocaleString('th-TH') }}
                    </p>
                  </div>
                </div>
                <span
                  class="shrink-0 rounded-full px-2.5 py-0.5 font-label text-label-sm"
                  :class="creator.available ? 'bg-accent text-on-accent' : 'bg-surface-container text-on-surface-variant'"
                >
                  {{ creator.available ? 'พร้อมรับงาน' : 'คิวเต็ม' }}
                </span>
              </NuxtLink>
            </div>
            <div
              v-else
              class="flex flex-col items-center justify-center gap-3 rounded-md border border-dashed border-outline bg-surface-container-low px-6 py-16 text-center"
            >
              <span class="material-symbols-outlined text-[40px] text-primary" aria-hidden="true">person_search</span>
              <h3 class="font-headline text-headline-sm text-on-surface">ยังไม่พบครีเอเตอร์ที่ตรงกับเงื่อนไข</h3>
              <button
                type="button"
                class="rounded-[6px] border border-primary px-5 py-2.5 font-label text-label-md text-primary hover:bg-primary-container"
                @click="resetFilters"
              >
                ล้างตัวกรองทั้งหมด
              </button>
            </div>
          </template>

          <p v-if="!user && activeTab === 'creators'" class="font-body text-body-md text-on-surface-variant">
            <NuxtLink to="/register" class="text-primary hover:underline">สมัครสมาชิก</NuxtLink>
            เพื่อติดตามครีเอเตอร์และส่งข้อความคุยงาน
          </p>
        </div>
      </div>
    </div>
  </div>
</template>
