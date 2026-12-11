<script setup lang="ts">
import { categories, portfolios, risingCreators } from '~/data/discovery'

useHead({
  title: 'PfoBoard — ค้นพบผลงานและจ้างครีเอเตอร์ไทย',
})

const route = useRoute()
const { user } = useAuth()

const activeCategory = ref('all')
const sortBy = ref<'popular' | 'newest' | 'available'>('popular')

const searchQuery = computed(() =>
  typeof route.query.q === 'string' ? route.query.q.trim() : '',
)

const filteredPortfolios = computed(() => {
  let list = [...portfolios]

  if (activeCategory.value !== 'all') {
    list = list.filter((portfolio) => portfolio.category === activeCategory.value)
  }

  if (searchQuery.value) {
    const needle = searchQuery.value.toLowerCase()
    list = list.filter((portfolio) =>
      `${portfolio.title} ${portfolio.tags} ${portfolio.creator}`.toLowerCase().includes(needle),
    )
  }

  if (sortBy.value === 'available') {
    list = list.filter((portfolio) => portfolio.status === 'available')
  } else if (sortBy.value === 'newest') {
    list.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
  } else {
    list.sort((a, b) => b.likes - a.likes)
  }

  return list
})

async function clearSearch() {
  await navigateTo('/')
}

function resetFilters() {
  activeCategory.value = 'all'
  sortBy.value = 'popular'
  return clearSearch()
}
</script>

<template>
  <div>
    <!-- Editorial hero -->
    <section class="mx-auto max-w-7xl px-4 pb-6 pt-8 sm:px-6 lg:px-8">
      <div
        class="grid grid-cols-1 items-stretch overflow-hidden rounded-md border border-outline-variant bg-surface-container-low shadow-sm lg:grid-cols-12"
      >
        <div class="flex flex-col justify-center gap-5 p-6 sm:p-8 lg:col-span-6 lg:p-10">
          <div class="flex flex-wrap items-center gap-2">
            <span class="rounded-full bg-accent px-3 py-1 font-label text-label-sm text-on-accent">
              ผลงานคัดสรรประจำสัปดาห์
            </span>
            <span class="font-label text-label-sm text-on-surface-variant">
              ครีเอเตอร์ไทยกว่า 1,200+ สตูดิโอ
            </span>
          </div>

          <h1 class="text-balance font-headline text-headline-lg text-on-surface">
            ค้นพบผลงานสร้างสรรค์ที่ใช่ และจ้างครีเอเตอร์จากสไตล์ที่คุณชอบ
          </h1>

          <p class="font-body text-body-lg text-on-surface-variant">
            บอร์ดรวมพอร์ตโฟลิโอและบริการออกแบบครบวงจร ดูผลงานจริง เปรียบเทียบแพ็กเกจ
            และเริ่มจ้างงานอย่างปลอดภัยผ่านระบบ Escrow
          </p>

          <div class="flex flex-wrap items-center gap-3 pt-1">
            <NuxtLink
              :to="user ? '/dashboard' : '/register'"
              class="inline-flex items-center justify-center rounded-[6px] bg-primary px-5 py-2.5 font-label text-label-md text-on-primary shadow-sm transition-colors duration-state-change hover:bg-secondary"
            >
              {{ user ? 'ไปที่แดชบอร์ดของฉัน' : 'สร้างโปรไฟล์ครีเอเตอร์' }}
            </NuxtLink>

            <NuxtLink
              to="/#discover"
              class="inline-flex items-center justify-center rounded-[6px] border border-primary bg-surface-container-low px-5 py-2.5 font-label text-label-md text-primary transition-colors duration-state-change hover:bg-primary-container"
            >
              สำรวจผลงานยอดนิยม
            </NuxtLink>
          </div>
        </div>

        <div
          class="relative min-h-[260px] overflow-hidden border-t border-outline-variant bg-surface-container lg:col-span-6 lg:min-h-[340px] lg:border-l lg:border-t-0"
        >
          <img
            src="/images/hero-studio.svg"
            alt="สตูดิโอสร้างสรรค์งานคราฟต์และบรรจุภัณฑ์โทนอุ่นของครีเอเตอร์บน PfoBoard"
            class="h-full w-full object-cover"
          >
          <div
            class="absolute bottom-4 left-4 right-4 flex items-center gap-3 rounded-sm border border-outline-variant bg-surface-container-low/95 px-4 py-3 shadow-sm backdrop-blur-sm sm:right-auto"
          >
            <UserAvatar name="พิมพ์ชนก สุวรรณ" size="md" />
            <div class="flex min-w-0 flex-col">
              <span class="truncate font-label text-label-md text-on-surface">สตูดิโอแนะนำ: พิมพ์ชนก สตูดิโอ</span>
              <span class="truncate font-body text-body-md text-on-surface-variant">
                สร้างแบรนด์และบรรจุภัณฑ์รักษ์โลก • 4.9 ★
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Discover feed -->
    <section id="discover" class="mx-auto flex max-w-7xl flex-col gap-8 px-4 py-8 sm:px-6 lg:px-8">
      <div id="categories" class="flex flex-col gap-4 border-b border-outline-variant pb-6">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 class="font-headline text-headline-md text-on-surface">ค้นพบผลงาน</h2>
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

        <div v-if="searchQuery" class="flex flex-wrap items-center gap-2">
          <span class="inline-flex items-center gap-1.5 rounded-full border border-outline-variant bg-surface-container-lowest px-3 py-1 font-label text-label-sm text-on-surface">
            <span class="material-symbols-outlined text-label-md" aria-hidden="true">search</span>
            ผลการค้นหา “{{ searchQuery }}”
            <button
              type="button"
              class="ml-1 text-on-surface-variant transition-colors hover:text-primary"
              aria-label="ล้างการค้นหา"
              @click="clearSearch"
            >
              <span class="material-symbols-outlined text-label-md" aria-hidden="true">close</span>
            </button>
          </span>
          <span class="font-body text-label-sm text-on-surface-variant">
            พบ {{ filteredPortfolios.length }} ผลงาน
          </span>
        </div>

        <div class="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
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
            @click="activeCategory = category.id"
          >
            <img :src="category.image" :alt="category.label" class="absolute inset-0 h-full w-full object-cover">
            <div class="absolute inset-0 bg-linear-to-r from-on-surface/95 via-on-surface/90 to-on-surface/70" />
            <span class="relative z-10 px-4 font-label text-label-md text-surface-container-lowest">
              {{ category.label }}
            </span>
          </button>

          <NuxtLink
            to="/#rising-creators"
            class="group flex h-12 items-center justify-between overflow-hidden rounded-md border border-dashed border-outline bg-surface-container-low px-4 text-left transition-colors hover:border-primary"
          >
            <span class="font-label text-label-md text-primary">ดูเพิ่มเติม</span>
            <span class="material-symbols-outlined shrink-0 text-title-md text-primary" aria-hidden="true">arrow_forward</span>
          </NuxtLink>
        </div>
      </div>

      <div v-if="filteredPortfolios.length" class="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <PortfolioCard
          v-for="portfolio in filteredPortfolios"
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
          ลองเปลี่ยนคำค้นหา หมวดหมู่ หรือตัวกรอง “พร้อมรับงานทันที” แล้วค้นหาอีกครั้ง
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
          <h2 class="font-headline text-headline-md text-on-surface">ครีเอเตอร์มาแรง</h2>
          <p class="font-body text-body-md text-on-surface-variant">
            ครีเอเตอร์หน้าใหม่มาแรงที่พร้อมรับงานออกแบบของคุณ
          </p>
        </div>
        <NuxtLink
          to="/search?tab=creators"
          class="font-label text-label-md text-primary transition-colors hover:text-secondary hover:underline"
        >
          ดูครีเอเตอร์ทั้งหมด
        </NuxtLink>
      </div>

      <div class="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <CreatorCard v-for="creator in risingCreators" :key="creator.id" :creator="creator" />
      </div>

      <div
        class="flex flex-col items-start justify-between gap-4 rounded-sm border border-outline-variant bg-surface-container-low p-5 shadow-sm sm:flex-row sm:items-center"
      >
        <div class="flex items-center gap-3">
          <span class="material-symbols-outlined shrink-0 text-headline-sm text-primary" aria-hidden="true">verified_user</span>
          <div class="flex flex-col">
            <h3 class="font-headline text-headline-sm text-on-surface">จ้างงานมั่นใจด้วยระบบคุ้มครองเงินกลาง</h3>
            <p class="font-body text-body-md text-on-surface-variant">
              เก็บรักษาเงินมัดจำและส่งมอบงานเป็นงวดตาม Milestone ปลอดภัยทั้งผู้ว่าจ้างและครีเอเตอร์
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
