<script setup lang="ts">
import type { PortfolioDetail, PortfolioDetailResponse } from '#shared/types/portfolio'
import type { CollectionBoard, CollectionsResponse } from '#shared/types/collection'

const route = useRoute()
const { user } = useAuth()

const portfolioId = computed(() => String(route.params.id ?? ''))

const { data, error } = await useFetch<PortfolioDetailResponse>(
  () => `/api/portfolios/${portfolioId.value}`,
)

if (error.value || !data.value) {
  const statusCode = error.value?.statusCode ?? 404
  throw createError({
    statusCode,
    statusMessage:
      statusCode === 404 ? 'ไม่พบผลงานนี้ หรือถูกลบไปแล้ว' : 'โหลดรายละเอียดผลงานไม่สำเร็จ',
    fatal: true,
  })
}

const portfolio = computed<PortfolioDetail>(() => data.value!.portfolio)
const gallery = computed(() =>
  portfolio.value.images.length ? portfolio.value.images : [portfolio.value.coverImage],
)
const activeImage = ref(0)

watch(portfolio, () => {
  activeImage.value = 0
})

const notice = ref('')

useHead(() => ({
  title: `${portfolio.value.title} — PfoBoard`,
  meta: [{ name: 'description', content: portfolio.value.description.slice(0, 160) }],
}))

const publishedLabel = computed(() =>
  new Intl.DateTimeFormat('th-TH', { dateStyle: 'long' }).format(
    new Date(portfolio.value.publishedAt),
  ),
)

const startingPriceLabel = computed(
  () => `฿${portfolio.value.startingPrice.toLocaleString('th-TH')}`,
)

const statusLabel = computed(() =>
  portfolio.value.status === 'available' ? 'พร้อมรับงานสไตล์นี้' : 'คิวงานเต็ม',
)

async function viewServicePackages() {
  notice.value = ''
  await navigateTo(`/services/${portfolio.value.id}`)
}

const saveOpen = ref(false)
const saveLoading = ref(false)
const savingBoardId = ref('')
const saveError = ref('')
const boards = ref<CollectionBoard[]>([])

async function loadCollections() {
  saveLoading.value = true
  saveError.value = ''
  try {
    const result = await $fetch<CollectionsResponse>('/api/me/collections')
    boards.value = result.collections
  } catch (error) {
    saveError.value = getApiErrorMessage(error, 'โหลดคอลเลกชันไม่สำเร็จ')
  } finally {
    saveLoading.value = false
  }
}

async function saveToCollection() {
  notice.value = ''

  if (!user.value) {
    await navigateTo({ path: '/login', query: { redirect: route.fullPath } })
    return
  }

  saveOpen.value = !saveOpen.value
  if (saveOpen.value && !boards.value.length) {
    await loadCollections()
  }
}

function isSaved(board: CollectionBoard): boolean {
  return board.items.some((item) => item.id === portfolio.value.id)
}

async function toggleBoard(board: CollectionBoard) {
  savingBoardId.value = board.id
  saveError.value = ''
  const saved = isSaved(board)

  try {
    await $fetch(`/api/me/collections/${board.id}/items`, {
      method: saved ? 'DELETE' : 'POST',
      body: { portfolioId: portfolio.value.id },
    })

    if (saved) {
      board.items = board.items.filter((item) => item.id !== portfolio.value.id)
    } else {
      board.items = [
        {
          id: portfolio.value.id,
          title: portfolio.value.title,
          coverImage: portfolio.value.coverImage,
          category: portfolio.value.category,
          creatorName: portfolio.value.creator.name,
          likes: portfolio.value.likes,
        },
        ...board.items,
      ]
    }
    board.count = board.items.length
    notice.value = saved ? 'นำออกจากคอลเลกชันแล้ว' : `บันทึกใน “${board.name}” แล้ว`
  } catch (error) {
    saveError.value = getApiErrorMessage(error, 'อัปเดตคอลเลกชันไม่สำเร็จ')
  } finally {
    savingBoardId.value = ''
  }
}

async function createSavedBoard() {
  savingBoardId.value = 'new'
  saveError.value = ''
  try {
    const created = await $fetch<{ id: string; name: string }>('/api/me/collections', {
      method: 'POST',
      body: { name: 'ผลงานที่บันทึกไว้' },
    })
    await loadCollections()
    const board = boards.value.find((item) => item.id === created.id)
    if (board) await toggleBoard(board)
  } catch (error) {
    saveError.value = getApiErrorMessage(error, 'สร้างคอลเลกชันไม่สำเร็จ')
  } finally {
    savingBoardId.value = ''
  }
}

async function reportProblem() {
  notice.value = ''

  if (!user.value) {
    await navigateTo({ path: '/login', query: { redirect: route.fullPath } })
    return
  }

  await navigateTo({
    path: '/dashboard/report',
    query: { type: 'portfolio', ref: portfolio.value.id },
  })
}

async function viewCreatorWorks() {
  await navigateTo(`/creators/${portfolio.value.creator.username}`)
}
</script>

<template>
  <div class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
    <div class="flex flex-col gap-6">
      <!-- Back + engagement -->
      <div class="flex flex-wrap items-center justify-between gap-4">
        <NuxtLink
          to="/#discover"
          class="inline-flex items-center gap-1.5 font-label text-label-md text-on-surface-variant transition-colors hover:text-primary"
        >
          <span class="material-symbols-outlined text-title-md" aria-hidden="true">arrow_back</span>
          <span>กลับไปหน้าค้นพบผลงาน</span>
        </NuxtLink>

        <div class="flex items-center gap-4 text-on-surface-variant">
          <span class="inline-flex items-center gap-1 font-label text-label-md tabular-nums">
            <span class="material-symbols-outlined text-title-md text-primary" aria-hidden="true">favorite</span>
            <span>{{ portfolio.likes.toLocaleString('th-TH') }} ถูกใจ</span>
          </span>
          <span class="inline-flex items-center gap-1 font-label text-label-md tabular-nums">
            <span class="material-symbols-outlined text-title-md" aria-hidden="true">visibility</span>
            <span>{{ portfolio.views.toLocaleString('th-TH') }} เข้าชม</span>
          </span>
        </div>
      </div>

      <div class="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        <!-- Gallery + details -->
        <div class="flex flex-col gap-6 lg:col-span-8">
          <div class="overflow-hidden rounded-md border border-outline-variant bg-surface-container-low shadow-sm">
            <div class="aspect-[16/10] overflow-hidden bg-surface-container">
              <img
                :src="gallery[activeImage]"
                :alt="portfolio.title"
                class="h-full w-full object-cover"
              >
            </div>
          </div>

          <div v-if="gallery.length > 1" class="grid grid-cols-4 gap-3">
            <button
              v-for="(image, index) in gallery"
              :key="`${image}-${index}`"
              type="button"
              class="aspect-[4/3] overflow-hidden rounded-sm border bg-surface-container transition-colors"
              :class="activeImage === index ? 'border-2 border-primary' : 'border-outline-variant hover:border-primary'"
              :aria-label="`ดูภาพที่ ${index + 1}`"
              :aria-pressed="activeImage === index"
              @click="activeImage = index"
            >
              <img :src="image" :alt="`${portfolio.title} ภาพที่ ${index + 1}`" class="h-full w-full object-cover">
            </button>
          </div>

          <section class="flex flex-col gap-5 rounded-sm border border-outline-variant bg-surface-container-low p-6 shadow-sm sm:p-8">
            <div class="flex flex-wrap items-start justify-between gap-3">
              <div class="flex flex-col gap-1">
                <h1 class="font-headline text-headline-lg text-on-surface">{{ portfolio.title }}</h1>
                <span class="font-body text-body-md text-on-surface-variant">
                  {{ portfolio.tags }} • เผยแพร่เมื่อ {{ publishedLabel }}
                </span>
              </div>
              <span
                class="rounded-full px-3 py-1 font-label text-label-sm"
                :class="
                  portfolio.status === 'available'
                    ? 'bg-accent text-on-accent'
                    : 'bg-surface-container text-on-surface'
                "
              >
                {{ statusLabel }}
              </span>
            </div>

            <p class="font-body text-body-lg text-on-surface-variant">{{ portfolio.description }}</p>

            <div v-if="portfolio.processSteps.length" class="flex flex-col gap-3 rounded bg-surface-container p-4">
              <div class="flex items-center gap-2 text-on-surface">
                <span class="material-symbols-outlined text-title-md text-primary" aria-hidden="true">layers</span>
                <h2 class="font-headline text-headline-sm text-on-surface">เบื้องหลังการทำงานทีละขั้น</h2>
              </div>
              <div class="grid grid-cols-1 gap-3 font-body text-body-md text-on-surface-variant sm:grid-cols-3">
                <div
                  v-for="step in portfolio.processSteps"
                  :key="step.title"
                  class="rounded border border-outline-variant/60 bg-surface-container-low p-3"
                >
                  <span class="block font-label text-label-md text-on-surface">{{ step.title }}</span>
                  <span>{{ step.detail }}</span>
                </div>
              </div>
            </div>

            <div v-if="portfolio.tools.length" class="flex flex-col gap-2 border-t border-outline-variant/60 pt-2">
              <span class="font-label text-label-sm text-on-surface-variant">เครื่องมือที่ใช้และแท็กสไตล์</span>
              <div class="flex flex-wrap gap-2">
                <span
                  v-for="tool in portfolio.tools"
                  :key="tool"
                  class="rounded bg-surface-container px-3 py-1 font-label text-label-sm text-on-surface"
                >
                  {{ tool }}
                </span>
              </div>
            </div>
          </section>
        </div>

        <!-- Sidebar -->
        <aside class="flex flex-col gap-6 lg:col-span-4">
          <section class="flex flex-col gap-4 rounded-sm border border-outline-variant bg-surface-container-low p-6 shadow-sm">
            <div class="flex items-baseline justify-between gap-2">
              <h2 class="font-headline text-headline-sm text-on-surface">สนใจงานสไตล์นี้?</h2>
              <span class="font-label text-label-md tabular-nums text-primary">เริ่มต้น {{ startingPriceLabel }}</span>
            </div>
            <p class="font-body text-body-md text-on-surface-variant">
              ส่งบรีฟและงบประมาณของคุณให้ครีเอเตอร์ เพื่อประเมินราคาและระยะเวลาส่งมอบงาน
            </p>

            <div
              v-if="notice"
              role="status"
              class="rounded-[6px] border border-accent/50 bg-accent-container px-3 py-2 font-body text-body-md text-on-accent-container"
            >
              {{ notice }}
            </div>

            <button
              type="button"
              class="inline-flex w-full items-center justify-center gap-2 rounded-[6px] bg-primary px-5 py-2.5 font-label text-label-md text-on-primary transition-colors hover:bg-secondary"
              @click="viewServicePackages"
            >
              ดูแพ็กเกจบริการ
            </button>
            <button
              type="button"
              class="inline-flex w-full items-center justify-center gap-2 rounded-[6px] border border-primary bg-surface-container-low px-5 py-2.5 font-label text-label-md text-primary transition-colors hover:bg-primary-container"
              @click="saveToCollection"
            >
              <span class="material-symbols-outlined text-title-md" aria-hidden="true">bookmark</span>
              <span>บันทึกในคอลเลกชัน</span>
            </button>

            <div
              v-if="saveOpen"
              class="flex flex-col gap-3 rounded border border-outline-variant bg-surface-container-lowest p-4"
            >
              <div class="flex items-center justify-between gap-2">
                <span class="font-label text-label-md text-on-surface">เลือกคอลเลกชัน</span>
                <NuxtLink
                  to="/dashboard/collections"
                  class="font-label text-label-sm text-primary hover:underline"
                >
                  จัดการคอลเลกชัน
                </NuxtLink>
              </div>

              <p v-if="saveLoading" class="font-body text-body-md text-on-surface-variant">
                กำลังโหลด…
              </p>

              <div v-else-if="boards.length" class="flex flex-col gap-1.5">
                <label
                  v-for="board in boards"
                  :key="board.id"
                  class="flex cursor-pointer items-center justify-between gap-3 rounded border border-outline-variant/60 px-3 py-2 transition-colors hover:border-primary"
                >
                  <span class="flex flex-col">
                    <span class="font-label text-label-md text-on-surface">{{ board.name }}</span>
                    <span class="font-body text-label-sm text-on-surface-variant">
                      {{ board.count }} ผลงาน
                    </span>
                  </span>
                  <input
                    type="checkbox"
                    :checked="isSaved(board)"
                    :disabled="savingBoardId === board.id"
                    class="h-5 w-5 rounded border-outline text-primary focus:ring-primary"
                    @change="toggleBoard(board)"
                  >
                </label>
              </div>

              <button
                v-else
                type="button"
                :disabled="savingBoardId === 'new'"
                class="inline-flex items-center justify-center gap-2 rounded border border-primary bg-surface-container-low px-4 py-2 font-label text-label-md text-primary transition-colors hover:bg-primary-container disabled:opacity-60"
                @click="createSavedBoard"
              >
                <span class="material-symbols-outlined text-title-md" aria-hidden="true">add</span>
                สร้างคอลเลกชัน “ผลงานที่บันทึกไว้”
              </button>

              <p v-if="saveError" class="font-body text-label-md text-error">{{ saveError }}</p>
            </div>
          </section>

          <section class="flex flex-col gap-4 rounded-sm border border-outline-variant bg-surface-container-low p-6 shadow-sm">
            <div class="flex items-center gap-3">
              <UserAvatar :name="portfolio.creator.name" :src="portfolio.creator.avatarUrl" size="lg" />
              <div class="min-w-0 flex-1">
                <h3 class="font-title text-title-md text-on-surface">{{ portfolio.creator.name }}</h3>
                <p class="font-body text-body-md text-on-surface-variant">{{ portfolio.creator.specialties }}</p>
              </div>
            </div>

            <div class="grid grid-cols-3 gap-2 border-y border-outline-variant/60 py-3 text-center">
              <div>
                <span class="block font-headline text-headline-sm tabular-nums text-on-surface">
                  {{ portfolio.creator.rating.toFixed(1) }}
                </span>
                <span class="font-label text-label-sm text-on-surface-variant">คะแนนรีวิว</span>
              </div>
              <div>
                <span class="block font-headline text-headline-sm tabular-nums text-on-surface">
                  {{ portfolio.creator.completedJobs }}
                </span>
                <span class="font-label text-label-sm text-on-surface-variant">งานสำเร็จ</span>
              </div>
              <div>
                <span class="block font-headline text-headline-sm text-on-surface">
                  {{ portfolio.creator.responseTime }}
                </span>
                <span class="font-label text-label-sm text-on-surface-variant">การตอบกลับ</span>
              </div>
            </div>

            <p v-if="portfolio.creator.bio" class="font-body text-body-md text-on-surface-variant">
              {{ portfolio.creator.bio }}
            </p>

            <div class="flex items-center justify-between gap-3">
              <button
                type="button"
                class="font-label text-label-md text-primary hover:underline"
                @click="viewCreatorWorks"
              >
                ดูผลงานทั้งหมดของครีเอเตอร์
              </button>
              <button
                type="button"
                class="font-label text-label-sm text-on-surface-variant transition-colors hover:text-error"
                @click="reportProblem"
              >
                รายงานปัญหา
              </button>
            </div>
          </section>
        </aside>
      </div>
    </div>
  </div>
</template>
