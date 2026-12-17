<script setup lang="ts">
import type { CreatorListResponse, CreatorListItem } from '#shared/types/creator'
import type { HomeResponse } from '#shared/types/home'
import type { PortfolioListItem } from '#shared/types/portfolio'

useHead({
  title: 'PfoBoard — จ้างครีเอเตอร์มืออาชีพ ได้งานไว ตรงเวลา',
})

const route = useRoute()
const { user } = useAuth()

const activeCategory = ref('all')
const sortBy = ref<'popular' | 'newest' | 'available'>('popular')
const searchTerm = ref('')

const searchQuery = computed(() =>
  typeof route.query.q === 'string' ? route.query.q.trim() : '',
)

const { data: homeData, error: homeError } = await useFetch<HomeResponse>('/api/home')

if (homeError.value || !homeData.value) {
  throw createError({
    statusCode: homeError.value?.statusCode ?? 500,
    statusMessage: 'โหลดข้อมูลหน้าแรกไม่สำเร็จ',
    fatal: true,
  })
}

const home = computed(() => homeData.value!)
const banners = computed(() => home.value.banners)
const categories = computed(() => home.value.categories)
const featuredCreators = computed(() => home.value.featuredCreators)
const featuredPortfolios = computed(() => home.value.featuredPortfolios)
const popularTags = computed(() => home.value.popularTags)

watch(
  [() => route.query.category, categories],
  ([value, list]) => {
    const category = typeof value === 'string' ? value : 'all'
    activeCategory.value = list.some((item) => item.id === category) ? category : 'all'
  },
  { immediate: true },
)

const portfolioQuery = computed(() => {
  const query: Record<string, string | number> = {
    q: searchQuery.value,
    sort: sortBy.value === 'available' ? 'popular' : sortBy.value,
    limit: 24,
  }

  if (activeCategory.value !== 'all') query.category = activeCategory.value
  if (sortBy.value === 'available') query.available = 'true'

  return query
})

const {
  data: portfolioData,
  error: portfolioError,
  refresh: refreshPortfolios,
} = await useFetch<{ portfolios: PortfolioListItem[] }>('/api/portfolios', {
  query: portfolioQuery,
})

const visiblePortfolios = computed(() => portfolioData.value?.portfolios ?? [])

const {
  data: creatorData,
  error: creatorError,
  refresh: refreshCreators,
} = await useFetch<CreatorListResponse>('/api/creators', {
  query: { limit: 12 },
})

const visibleCreators = computed<Array<{ creator: CreatorListItem; badge?: string }>>(() => {
  const featured = featuredCreators.value
  const featuredIds = new Set(featured.map((item) => item.id))
  const rest = (creatorData.value?.creators ?? []).filter((item) => !featuredIds.has(item.id))

  return [
    ...featured.map((item) => ({
      creator: item,
      badge: item.label || 'ครีเอเตอร์แนะนำ',
    })),
    ...rest.map((creator) => ({ creator })),
  ].slice(0, 6)
})

const activeCategoryLabel = computed(
  () => categories.value.find((item) => item.id === activeCategory.value)?.label ?? 'ทั้งหมด',
)

const numberFormatter = new Intl.NumberFormat('th-TH')
const stats = computed(() => [
  { value: numberFormatter.format(home.value.stats.creators), label: 'ครีเอเตอร์พร้อมงาน' },
  { value: numberFormatter.format(home.value.stats.portfolios), label: 'ผลงานคัดสรร' },
  { value: home.value.stats.averageRating.toFixed(1), label: 'คะแนนเฉลี่ยจากผู้ว่าจ้าง' },
])

const bannerIndex = ref(0)
const activeBanner = computed(() => banners.value[bannerIndex.value] ?? null)

watch(banners, (list) => {
  if (bannerIndex.value >= list.length) bannerIndex.value = 0
})

function stepBanner(step: number) {
  const total = banners.value.length
  if (!total) return
  bannerIndex.value = (bannerIndex.value + step + total) % total
}

function goBanner(index: number) {
  bannerIndex.value = index
}

const topCreator = computed<CreatorListItem | null>(
  () => featuredCreators.value[0] ?? creatorData.value?.creators?.[0] ?? null,
)

async function submitSearch() {
  const value = searchTerm.value.trim()
  await navigateTo({ path: '/search', query: value ? { q: value } : {} })
}

function selectCategory(id: string) {
  activeCategory.value = id
}

function resetFilters() {
  activeCategory.value = 'all'
  sortBy.value = 'popular'
  return navigateTo({ path: '/', query: {} }, { replace: true })
}
</script>

<template>
  <div>
    <!-- Hero -->
    <section class="border-b border-outline-variant bg-surface-container-low">
      <div class="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 py-10 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-14">
        <div class="flex flex-col gap-5 lg:col-span-7">
          <span
            class="inline-flex w-fit items-center gap-2 rounded-full border border-outline-variant bg-surface-container-lowest px-3 py-1 font-label text-label-sm text-primary"
          >
            <span class="material-symbols-outlined text-title-md" aria-hidden="true">verified_user</span>
            คุ้มครองเงินค่าจ้างจนกว่าคุณจะอนุมัติงาน
          </span>

          <h1 class="text-balance font-headline text-headline-lg text-on-surface">
            จ้างครีเอเตอร์มืออาชีพ<br>ได้งานไว ตรงเวลา ราคาโปร่งใส
          </h1>
          <p class="max-w-xl font-body text-body-lg text-on-surface-variant">
            รวมนักออกแบบและครีเอเตอร์ไทยที่ผ่านการคัดสรร ครอบคลุมงานออกแบบแบรนด์
            บรรจุภัณฑ์ เว็บไซต์ ภาพประกอบ ภาพถ่าย วิดีโอ และงานคอนเทนต์
          </p>

          <form
            role="search"
            class="flex max-w-xl flex-col gap-2 rounded-md border border-outline-variant bg-surface-container-lowest p-2 sm:flex-row"
            @submit.prevent="submitSearch"
          >
            <div class="flex flex-1 items-center gap-2 px-3">
              <span class="material-symbols-outlined text-title-md text-on-surface-variant" aria-hidden="true">search</span>
              <input
                v-model="searchTerm"
                type="search"
                aria-label="ค้นหาบริการ"
                placeholder="คุณกำลังมองหาบริการอะไรอยู่?"
                class="w-full border-0 bg-transparent p-0 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-0"
              >
            </div>
            <button
              type="submit"
              class="shrink-0 rounded-[6px] bg-primary px-6 py-2.5 font-label text-label-md text-on-primary transition-colors hover:bg-secondary"
            >
              ค้นหาครีเอเตอร์
            </button>
          </form>

          <div v-if="popularTags.length" class="flex flex-wrap items-center gap-2">
            <span class="font-label text-label-sm text-on-surface-variant">คำค้นหายอดนิยม:</span>
            <NuxtLink
              v-for="tag in popularTags"
              :key="tag"
              :to="{ path: '/search', query: { q: tag } }"
              class="rounded-full bg-primary-container px-3 py-1 font-label text-label-sm text-on-primary-container hover:opacity-90"
            >
              {{ tag }}
            </NuxtLink>
          </div>

          <div class="flex flex-wrap items-center gap-3 pt-1">
            <NuxtLink
              :to="user ? '/dashboard' : '/register'"
              class="inline-flex items-center justify-center rounded-[6px] bg-primary px-5 py-2.5 font-label text-label-md text-on-primary shadow-sm transition-colors hover:bg-secondary"
            >
              {{ user ? 'ไปที่แดชบอร์ดของฉัน' : 'เริ่มต้นหาครีเอเตอร์' }}
            </NuxtLink>
            <NuxtLink
              to="/#discover"
              class="inline-flex items-center justify-center rounded-[6px] border border-primary bg-surface-container-low px-5 py-2.5 font-label text-label-md text-primary transition-colors hover:bg-primary-container"
            >
              ดูผลงานยอดนิยม
            </NuxtLink>
          </div>
        </div>

        <div class="flex flex-col gap-4 lg:col-span-5">
          <div class="overflow-hidden rounded-md border border-outline-variant bg-surface-container-lowest shadow-sm">
            <div class="aspect-[16/10] overflow-hidden bg-surface-container">
              <img
                src="/images/hero-studio.svg"
                alt="บรรยากาศการทำงานของครีเอเตอร์ PfoBoard"
                class="h-full w-full object-cover"
              >
            </div>
            <div class="flex items-center justify-between gap-3 p-4">
              <div class="flex min-w-0 items-center gap-3">
                <UserAvatar :name="topCreator?.name ?? 'PfoBoard'" :src="topCreator?.avatarUrl" size="md" />
                <div class="min-w-0">
                  <p class="truncate font-title text-title-md text-on-surface">
                    {{ topCreator?.name ?? 'ครีเอเตอร์ PfoBoard' }}
                  </p>
                  <p class="truncate font-body text-body-md text-on-surface-variant">
                    {{ topCreator?.specialties ?? 'พร้อมรับงานออกแบบ' }}
                  </p>
                </div>
              </div>
              <span class="shrink-0 rounded-full bg-accent-container px-2.5 py-1 font-label text-label-sm text-on-accent-container">
                ยืนยันแล้ว
              </span>
            </div>
          </div>

          <dl class="grid grid-cols-3 gap-3">
            <div
              v-for="stat in stats"
              :key="stat.label"
              class="flex flex-col items-center gap-0.5 rounded-md border border-outline-variant bg-surface-container-lowest px-2 py-3 text-center"
            >
              <dt class="font-headline text-headline-sm tabular-nums text-primary">{{ stat.value }}</dt>
              <dd class="font-label text-label-sm text-on-surface-variant">{{ stat.label }}</dd>
            </div>
          </dl>
        </div>
      </div>
    </section>

    <!-- Published announcement banners -->
    <section v-if="activeBanner" aria-label="ประกาศจากทีมงาน" class="border-b border-outline-variant bg-surface-container-lowest">
      <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div class="relative overflow-hidden rounded-md border border-outline-variant shadow-sm">
          <img
            :src="activeBanner.imageUrl"
            :alt="activeBanner.title"
            class="aspect-[16/6] min-h-48 w-full object-cover"
          >
          <div class="absolute inset-0 bg-linear-to-r from-on-surface/95 via-on-surface/75 to-on-surface/20" />
          <div class="absolute inset-0 flex flex-col justify-end gap-2 p-5 sm:p-7">
            <span class="w-fit rounded-full bg-accent px-2.5 py-0.5 font-label text-label-sm text-on-accent">
              ประกาศจากทีมงาน
            </span>
            <h2 class="max-w-2xl text-balance font-headline text-headline-md text-surface-container-lowest">
              {{ activeBanner.title }}
            </h2>
            <p v-if="activeBanner.subtitle" class="max-w-xl font-body text-body-md text-surface-container-lowest/90">
              {{ activeBanner.subtitle }}
            </p>
            <div class="flex flex-wrap items-center gap-3 pt-1">
              <NuxtLink
                v-if="activeBanner.linkUrl"
                :to="activeBanner.linkUrl"
                class="inline-flex items-center justify-center rounded-[6px] bg-primary px-5 py-2 font-label text-label-md text-on-primary transition-colors hover:bg-secondary"
              >
                ดูรายละเอียด
              </NuxtLink>

              <div v-if="banners.length > 1" class="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="ประกาศก่อนหน้า"
                  class="inline-flex h-8 w-8 items-center justify-center rounded-full border border-surface-container-lowest/50 text-surface-container-lowest transition-colors hover:bg-surface-container-lowest/20"
                  @click="stepBanner(-1)"
                >
                  <span class="material-symbols-outlined text-title-md" aria-hidden="true">chevron_left</span>
                </button>
                <button
                  v-for="(banner, index) in banners"
                  :key="banner.id"
                  type="button"
                  :aria-label="`ไปยังประกาศลำดับที่ ${index + 1}`"
                  :aria-current="bannerIndex === index ? 'true' : undefined"
                  class="h-2 rounded-full transition-all"
                  :class="bannerIndex === index ? 'w-5 bg-accent' : 'w-2 bg-surface-container-lowest/50'"
                  @click="goBanner(index)"
                />
                <button
                  type="button"
                  aria-label="ประกาศถัดไป"
                  class="inline-flex h-8 w-8 items-center justify-center rounded-full border border-surface-container-lowest/50 text-surface-container-lowest transition-colors hover:bg-surface-container-lowest/20"
                  @click="stepBanner(1)"
                >
                  <span class="material-symbols-outlined text-title-md" aria-hidden="true">chevron_right</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Featured works -->
    <section
      v-if="featuredPortfolios.length"
      aria-label="ผลงานแนะนำโดยทีมงาน"
      class="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 pt-8 sm:px-6 lg:px-8"
    >
      <div class="flex flex-wrap items-end justify-between gap-3 border-b border-outline-variant pb-4">
        <div>
          <h2 class="font-headline text-headline-md text-on-surface">ผลงานแนะนำโดยทีมงาน</h2>
          <p class="font-body text-body-md text-on-surface-variant">
            ผลงานคัดสรรจากครีเอเตอร์ที่ทีมงานเลือกมาให้ชมก่อนใคร
          </p>
        </div>
        <NuxtLink
          to="/search"
          class="font-label text-label-md text-primary transition-colors hover:text-secondary hover:underline"
        >
          ดูผลงานทั้งหมด
        </NuxtLink>
      </div>

      <div class="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <PortfolioCard
          v-for="portfolio in featuredPortfolios"
          :key="portfolio.featuredId"
          :portfolio="portfolio"
          :badge="portfolio.label || 'ผลงานแนะนำ'"
        />
      </div>
    </section>

    <!-- Discover feed -->
    <section id="discover" class="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
      <div class="flex flex-col gap-4 border-b border-outline-variant pb-6">
        <div class="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 class="font-headline text-headline-md text-on-surface">
              {{ searchQuery ? `ผลการค้นหา “${searchQuery}”` : 'ค้นพบผลงาน' }}
            </h2>
            <p class="font-body text-body-md text-on-surface-variant">
              เลือกดูสไตล์งานที่ถูกใจเพื่อกดบันทึกหรือจ้างงานทันที
            </p>
          </div>

          <div class="flex items-center gap-2">
            <label for="feed-sort" class="font-label text-label-md text-on-surface-variant">เรียงตาม:</label>
            <select
              id="feed-sort"
              v-model="sortBy"
              class="rounded-[6px] border border-outline-variant bg-surface-container-lowest px-3 py-1.5 font-body text-body-md text-on-surface focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            >
              <option value="popular">ยอดนิยม</option>
              <option value="newest">มาใหม่ล่าสุด</option>
              <option value="available">พร้อมรับงานทันที</option>
            </select>
          </div>
        </div>

        <div id="categories" class="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
          <button
            v-for="category in categories"
            :key="category.id"
            type="button"
            :aria-pressed="activeCategory === category.id"
            class="group relative flex h-12 items-center overflow-hidden rounded-md border text-left"
            :class="
              activeCategory === category.id
                ? 'border-2 border-primary'
                : 'border border-outline-variant hover:border-primary'
            "
            @click="selectCategory(category.id)"
          >
            <img
              :src="category.image"
              :alt="category.label"
              class="absolute inset-0 h-full w-full object-cover"
            >
            <div class="absolute inset-0 bg-linear-to-r from-on-surface/95 via-on-surface/90 to-on-surface/70" />
            <span class="relative z-10 truncate px-4 font-label text-label-md text-surface-container-lowest">
              {{ category.label }}
            </span>
          </button>

          <NuxtLink
            to="/search"
            class="group flex h-12 items-center justify-between overflow-hidden rounded-md border border-dashed border-outline bg-surface-container-low px-4 text-left transition-colors hover:border-primary"
          >
            <span class="font-label text-label-md text-primary">ดูเพิ่มเติม</span>
            <span class="material-symbols-outlined shrink-0 text-title-md text-primary" aria-hidden="true">arrow_forward</span>
          </NuxtLink>
        </div>
      </div>

      <p v-if="visiblePortfolios.length" class="font-body text-body-md text-on-surface-variant">
        พบ {{ visiblePortfolios.length }} ผลงานในหมวด {{ activeCategoryLabel }}
      </p>

      <div
        v-if="portfolioError"
        role="alert"
        class="flex flex-wrap items-center justify-between gap-3 rounded-md border border-error/40 bg-error-container px-4 py-3"
      >
        <p class="font-body text-body-md text-on-error-container">โหลดรายการผลงานไม่สำเร็จ กรุณาลองใหม่อีกครั้ง</p>
        <button
          type="button"
          class="rounded border border-error px-4 py-1.5 font-label text-label-md text-error transition-colors hover:bg-error/10"
          @click="refreshPortfolios()"
        >
          ลองใหม่
        </button>
      </div>

      <div v-else-if="visiblePortfolios.length" class="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <PortfolioCard
          v-for="portfolio in visiblePortfolios"
          :key="portfolio.id"
          :portfolio="portfolio"
        />
      </div>

      <div
        v-else
        class="flex flex-col items-center justify-center gap-3 rounded-md border border-dashed border-outline bg-surface-container-low px-6 py-16 text-center"
      >
        <span class="material-symbols-outlined text-[40px] text-primary" aria-hidden="true">search_off</span>
        <h3 class="font-headline text-headline-sm text-on-surface">ยังไม่พบผลงานที่ตรงกับการค้นหา</h3>
        <p class="max-w-md font-body text-body-md text-on-surface-variant">
          ลองเปลี่ยนคำค้นหา หมวดหมู่ หรือตัวกรอง แล้วค้นหาอีกครั้ง
        </p>
        <button
          type="button"
          class="mt-1 inline-flex items-center justify-center rounded-[6px] border border-primary bg-surface-container-low px-5 py-2.5 font-label text-label-md text-primary transition-colors hover:bg-primary-container"
          @click="resetFilters"
        >
          ล้างตัวกรองทั้งหมด
        </button>
      </div>
    </section>

    <!-- Rising creators -->
    <section id="rising-creators" class="mx-auto flex max-w-7xl flex-col gap-6 px-4 pb-16 pt-6 sm:px-6 lg:px-8">
      <div class="flex flex-wrap items-end justify-between gap-3 border-t border-outline-variant pt-8">
        <div>
          <h2 class="font-headline text-headline-md text-on-surface">ครีเอเตอร์ที่พร้อมรับงาน</h2>
          <p class="font-body text-body-md text-on-surface-variant">
            ทำความรู้จักสไตล์การทำงานและเลือกครีเอเตอร์ที่ใช่สำหรับโปรเจกต์ของคุณ
          </p>
        </div>
        <NuxtLink
          to="/search?tab=creators"
          class="font-label text-label-md text-primary transition-colors hover:text-secondary hover:underline"
        >
          ดูครีเอเตอร์ทั้งหมด
        </NuxtLink>
      </div>

      <div
        v-if="creatorError"
        role="alert"
        class="flex flex-wrap items-center justify-between gap-3 rounded-md border border-error/40 bg-error-container px-4 py-3"
      >
        <p class="font-body text-body-md text-on-error-container">โหลดรายชื่อครีเอเตอร์ไม่สำเร็จ กรุณาลองใหม่อีกครั้ง</p>
        <button
          type="button"
          class="rounded border border-error px-4 py-1.5 font-label text-label-md text-error transition-colors hover:bg-error/10"
          @click="refreshCreators()"
        >
          ลองใหม่
        </button>
      </div>

      <div v-else class="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <CreatorCard
          v-for="entry in visibleCreators"
          :key="entry.creator.id"
          :creator="entry.creator"
          :badge="entry.badge"
        />
      </div>

      <div
        v-if="!creatorError && !visibleCreators.length"
        class="rounded-md border border-dashed border-outline bg-surface-container-low px-6 py-10 text-center"
      >
        <p class="font-body text-body-md text-on-surface-variant">ยังไม่มีครีเอเตอร์ที่พร้อมรับงานในขณะนี้</p>
      </div>

      <div
        class="flex flex-col items-start justify-between gap-4 rounded-sm border border-outline-variant bg-surface-container-low p-5 shadow-sm sm:flex-row sm:items-center"
      >
        <div class="flex items-center gap-3">
          <span class="material-symbols-outlined shrink-0 text-headline-sm text-primary" aria-hidden="true">verified_user</span>
          <div class="flex flex-col">
            <h3 class="font-headline text-headline-sm text-on-surface">จ้างงานมั่นใจด้วยระบบคุ้มครองเงินกลาง</h3>
            <p class="font-body text-body-md text-on-surface-variant">
              เก็บรักษาเงินค่าจ้างและส่งมอบงานเป็นงวดตามข้อตกลง ปลอดภัยทั้งผู้ว่าจ้างและครีเอเตอร์
            </p>
          </div>
        </div>
        <NuxtLink
          to="/#about"
          class="shrink-0 font-label text-label-md text-primary transition-colors hover:text-secondary hover:underline"
        >
          อ่านเพิ่มเติม
        </NuxtLink>
      </div>
    </section>
  </div>
</template>
