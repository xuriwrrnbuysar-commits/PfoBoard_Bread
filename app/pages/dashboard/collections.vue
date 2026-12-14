<script setup lang="ts">
import type {
  CollectionBoard,
  CollectionsResponse,
  CollectionWork,
} from '#shared/types/collection'

definePageMeta({ middleware: 'auth' })

useHead({ title: 'คอลเลกชันของฉัน — PfoBoard' })

const { data, error, refresh } = await useFetch<CollectionsResponse>('/api/me/collections')

if (error.value || !data.value) {
  throw createError({
    statusCode: error.value?.statusCode ?? 500,
    statusMessage: 'โหลดคอลเลกชันไม่สำเร็จ',
    fatal: true,
  })
}

const collections = computed(() => data.value?.collections ?? [])
const savedWorks = computed(() => data.value?.savedWorks ?? [])

const categoryLabels: Record<string, string> = {
  branding: 'งานแบรนด์',
  packaging: 'บรรจุภัณฑ์',
  uiux: 'เว็บไซต์และ UI/UX',
  illustration: 'ภาพประกอบ',
  photo: 'ภาพถ่ายและวิดีโอ',
  marketing: 'การตลาดและคอนเทนต์',
}

const activeFilter = ref('all')
const selectedBoard = ref('')

const filters = computed(() => {
  const counts = new Map<string, number>()
  for (const board of collections.value) {
    for (const item of board.items) {
      counts.set(item.category, (counts.get(item.category) ?? 0) + 1)
    }
  }
  return Array.from(counts.entries()).map(([category, count]) => ({
    key: category,
    label: categoryLabels[category] ?? 'งานสร้างสรรค์',
    count,
  }))
})

const visibleBoards = computed(() => {
  if (activeFilter.value === 'all') return collections.value
  return collections.value.filter((board) =>
    board.items.some((item) => item.category === activeFilter.value),
  )
})

const selected = computed<CollectionBoard | null>(
  () => collections.value.find((item) => item.id === selectedBoard.value) ?? null,
)

const previewWorks = computed<CollectionWork[]>(() => {
  if (selected.value) return selected.value.items
  if (activeFilter.value === 'all') return savedWorks.value
  return savedWorks.value.filter((item) => item.category === activeFilter.value)
})

function updatedLabel(value: string): string {
  const diff = Date.now() - new Date(value).getTime()
  const days = Math.floor(diff / (24 * 60 * 60 * 1000))
  if (days <= 0) return 'อัปเดตวันนี้'
  if (days === 1) return 'อัปเดตเมื่อวานนี้'
  if (days < 7) return `อัปเดต ${days} วันที่แล้ว`
  if (days < 30) return `อัปเดต ${Math.floor(days / 7)} สัปดาห์ที่แล้ว`
  return new Intl.DateTimeFormat('th-TH', { dateStyle: 'medium' }).format(new Date(value))
}

function collage(board: CollectionBoard): string[] {
  const images = board.items.map((item) => item.coverImage).filter(Boolean)
  if (!images.length) return []
  return [images[0]!, images[1] ?? images[0]!, images[2] ?? images[0]!]
}

const showCreate = ref(false)
const newName = ref('')
const newDescription = ref('')
const creating = ref(false)
const errorMessage = ref('')

async function createCollection() {
  errorMessage.value = ''
  if (!newName.value.trim()) {
    errorMessage.value = 'กรุณากรอกชื่อคอลเลกชัน'
    return
  }

  creating.value = true
  try {
    await $fetch('/api/me/collections', {
      method: 'POST',
      body: { name: newName.value.trim(), description: newDescription.value.trim() },
    })
    newName.value = ''
    newDescription.value = ''
    showCreate.value = false
    await refresh()
  } catch (error) {
    errorMessage.value = getApiErrorMessage(error, 'สร้างคอลเลกชันไม่สำเร็จ')
  } finally {
    creating.value = false
  }
}

function selectBoard(id: string) {
  selectedBoard.value = selectedBoard.value === id ? '' : id
}
</script>

<template>
  <div class="mx-auto flex max-w-7xl flex-col gap-8 px-4 py-8 sm:px-6 lg:px-8">
    <NuxtLink
      to="/dashboard"
      class="inline-flex items-center gap-1.5 self-start font-label text-label-md text-on-surface-variant transition-colors hover:text-primary"
    >
      <span class="material-symbols-outlined text-title-md" aria-hidden="true">arrow_back</span>
      <span>กลับไปแดชบอร์ด</span>
    </NuxtLink>

    <!-- Title -->
    <div class="flex flex-wrap items-center justify-between gap-4">
      <div class="flex flex-col gap-1">
        <h1 class="font-headline text-headline-lg text-on-surface">คอลเลกชันของฉัน</h1>
        <p class="font-body text-body-md text-on-surface-variant">
          จัดกลุ่มผลงานที่ชื่นชอบไว้เป็นบอร์ดสำหรับอ้างอิงและส่งต่อให้ครีเอเตอร์
        </p>
      </div>
      <button
        type="button"
        class="inline-flex items-center justify-center gap-2 rounded bg-primary px-5 py-2.5 font-label text-label-md text-on-primary shadow-sm transition-colors hover:bg-secondary"
        @click="showCreate = !showCreate"
      >
        <span class="material-symbols-outlined text-title-md" aria-hidden="true">add</span>
        <span>สร้างคอลเลกชันใหม่</span>
      </button>
    </div>

    <!-- Create form -->
    <form
      v-if="showCreate"
      class="flex flex-col gap-4 rounded-md border border-outline-variant bg-surface-container-low p-6"
      @submit.prevent="createCollection"
    >
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div class="flex flex-col gap-1.5">
          <label for="collection-name" class="font-label text-label-md text-on-surface">
            ชื่อคอลเลกชัน
          </label>
          <input
            id="collection-name"
            v-model="newName"
            type="text"
            maxlength="60"
            placeholder="เช่น ไอเดียโลโก้และแบรนด์"
            class="w-full rounded border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-1 focus:ring-primary"
          >
        </div>
        <div class="flex flex-col gap-1.5">
          <label for="collection-description" class="font-label text-label-md text-on-surface">
            คำอธิบาย (ไม่บังคับ)
          </label>
          <input
            id="collection-description"
            v-model="newDescription"
            type="text"
            maxlength="200"
            placeholder="อธิบายธีมของบอร์ดสั้น ๆ"
            class="w-full rounded border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-1 focus:ring-primary"
          >
        </div>
      </div>
      <div
        v-if="errorMessage"
        role="alert"
        class="rounded-[6px] border border-error/40 bg-error-container px-4 py-2.5 font-body text-body-md text-on-error-container"
      >
        {{ errorMessage }}
      </div>
      <div class="flex justify-end gap-3">
        <button
          type="button"
          class="rounded border border-outline-variant px-4 py-2 font-label text-label-md text-on-surface-variant hover:border-primary hover:text-primary"
          @click="showCreate = false"
        >
          ยกเลิก
        </button>
        <button
          type="submit"
          :disabled="creating"
          class="rounded bg-primary px-5 py-2.5 font-label text-label-md text-on-primary transition-colors hover:bg-secondary disabled:opacity-60"
        >
          {{ creating ? 'กำลังสร้าง…' : 'สร้างคอลเลกชัน' }}
        </button>
      </div>
    </form>

    <!-- Filters -->
    <div class="flex flex-wrap items-center gap-2">
      <button
        type="button"
        class="rounded-full px-4 py-1.5 font-label text-label-sm transition-colors"
        :class="
          activeFilter === 'all' && !selectedBoard
            ? 'bg-primary text-on-primary'
            : 'border border-outline-variant bg-surface-container-low text-on-surface-variant hover:border-primary'
        "
        @click="activeFilter = 'all'; selectedBoard = ''"
      >
        ทั้งหมด ({{ collections.length }} บอร์ด)
      </button>
      <button
        v-for="filter in filters"
        :key="filter.key"
        type="button"
        class="rounded-full px-4 py-1.5 font-label text-label-sm transition-colors"
        :class="
          activeFilter === filter.key
            ? 'bg-primary text-on-primary'
            : 'border border-outline-variant bg-surface-container-low text-on-surface-variant hover:border-primary'
        "
        @click="activeFilter = filter.key; selectedBoard = ''"
      >
        {{ filter.label }}
      </button>
    </div>

    <!-- Boards -->
    <section class="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
      <div
        v-if="!visibleBoards.length"
        class="col-span-full flex flex-col items-center gap-3 rounded-md border border-outline-variant bg-surface-container-low px-6 py-14 text-center"
      >
        <span class="material-symbols-outlined text-headline-lg text-on-surface-variant" aria-hidden="true">
          collections_bookmark
        </span>
        <p class="font-body text-body-md text-on-surface-variant">
          ยังไม่มีคอลเลกชัน — กด “สร้างคอลเลกชันใหม่” เพื่อเริ่มจัดกลุ่มผลงานที่ชอบ
        </p>
      </div>

      <template v-else>
        <article
          v-for="board in visibleBoards"
          :key="board.id"
          class="overflow-hidden rounded-md border bg-surface-container-low shadow-sm transition-colors"
          :class="selectedBoard === board.id ? 'border-2 border-primary' : 'border-outline-variant'"
        >
          <button type="button" class="block w-full text-left" @click="selectBoard(board.id)">
            <div class="grid h-48 grid-cols-3 gap-1 overflow-hidden bg-surface-container p-1">
              <template v-if="collage(board).length">
                <img
                  :src="collage(board)[0]"
                  :alt="board.name"
                  class="col-span-2 h-full min-h-0 w-full rounded-sm object-cover"
                >
                <div class="col-span-1 grid h-full min-h-0 grid-rows-2 gap-1">
                  <img
                    :src="collage(board)[1]"
                    :alt="board.name"
                    class="h-full min-h-0 w-full rounded-sm object-cover"
                  >
                  <img
                    :src="collage(board)[2]"
                    :alt="board.name"
                    class="h-full min-h-0 w-full rounded-sm object-cover"
                  >
                </div>
              </template>
              <div
                v-else
                class="col-span-3 flex h-full items-center justify-center text-on-surface-variant"
              >
                <span class="material-symbols-outlined text-headline-lg" aria-hidden="true">
                  image
                </span>
              </div>
            </div>
            <div class="flex items-center justify-between p-4">
              <div class="min-w-0">
                <h2 class="truncate font-title text-title-md text-on-surface">{{ board.name }}</h2>
                <p class="font-body text-body-md tabular-nums text-on-surface-variant">
                  {{ board.count }} ผลงาน · {{ updatedLabel(board.updatedAt) }}
                </p>
              </div>
              <span
                class="material-symbols-outlined text-title-md text-on-surface-variant"
                aria-hidden="true"
              >
                {{ selectedBoard === board.id ? 'expand_less' : 'chevron_right' }}
              </span>
            </div>
          </button>
        </article>
      </template>
    </section>

    <!-- Works preview -->
    <section class="flex flex-col gap-4">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <h2 class="font-headline text-headline-md text-on-surface">
          {{ selected ? `ผลงานในบอร์ด: ${selected.name}` : 'ผลงานที่บันทึกล่าสุด' }}
        </h2>
        <button
          v-if="selected"
          type="button"
          class="font-label text-label-md text-primary hover:underline"
          @click="selectedBoard = ''"
        >
          ดูทั้งหมด
        </button>
      </div>

      <div v-if="!previewWorks.length" class="rounded-md border border-outline-variant bg-surface-container-low px-6 py-12 text-center">
        <p class="font-body text-body-md text-on-surface-variant">
          ยังไม่มีผลงานในส่วนนี้ — เปิดผลงานที่ชอบแล้วกด “บันทึกในคอลเลกชัน”
        </p>
      </div>

      <div v-else class="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <NuxtLink
          v-for="work in previewWorks"
          :key="work.id"
          :to="`/portfolio/${work.id}`"
          class="overflow-hidden rounded-md border border-outline-variant bg-surface-container-low shadow-sm transition-colors hover:border-primary"
        >
          <img
            :src="work.coverImage"
            :alt="work.title"
            class="aspect-[4/3] w-full object-cover"
          >
          <div class="flex flex-col gap-2 p-4">
            <h3 class="font-title text-title-md text-on-surface">{{ work.title }}</h3>
            <div class="flex items-center justify-between gap-2">
              <span class="truncate font-body text-body-md text-on-surface-variant">
                {{ work.creatorName }}
              </span>
              <span class="shrink-0 font-label text-label-sm tabular-nums text-on-surface-variant">
                ♥ {{ work.likes }}
              </span>
            </div>
          </div>
        </NuxtLink>
      </div>
    </section>
  </div>
</template>
