<script setup lang="ts">
import type { AdminBannerItem, AdminFeaturedItem, AdminSiteContentResponse } from '#shared/types/admin'

definePageMeta({
  layout: 'admin',
  middleware: ['auth', 'admin'],
})

useHead({ title: 'จัดการเนื้อหาหน้าเว็บไซต์ — PfoBoard Admin' })

const { data, error, refresh } = await useFetch<AdminSiteContentResponse>('/api/admin/site-content')

if (error.value || !data.value) {
  throw createError({
    statusCode: error.value?.statusCode ?? 500,
    statusMessage: 'โหลดข้อมูลเนื้อหาหน้าเว็บไม่สำเร็จ',
    fatal: true,
  })
}

const bannersDraft = ref<AdminBannerItem[]>([])

watch(
  data,
  (value) => {
    bannersDraft.value = (value?.banners ?? []).map((item) => ({ ...item }))
  },
  { immediate: true },
)

const featured = computed(() => data.value?.featured ?? [])
const creatorOptions = computed(() => data.value?.creatorOptions ?? [])
const portfolioOptions = computed(() => data.value?.portfolioOptions ?? [])

const imageOptions = [
  '/images/hero-studio.svg',
  '/images/work-brand-coffee.svg',
  '/images/work-tea.svg',
  '/images/work-app.svg',
  '/images/work-illustration.svg',
  '/images/work-ceramics.svg',
  '/images/work-bakery.svg',
]

const notice = ref('')
const actionError = ref('')

function clearMessages() {
  notice.value = ''
  actionError.value = ''
}

function originalBanner(id: string): AdminBannerItem | undefined {
  return data.value?.banners.find((item) => item.id === id)
}

function isDirty(banner: AdminBannerItem): boolean {
  const original = originalBanner(banner.id)
  if (!original) return true
  return (
    banner.title !== original.title ||
    banner.subtitle !== original.subtitle ||
    banner.linkUrl !== original.linkUrl ||
    banner.status !== original.status
  )
}

const dirtyCount = computed(() => bannersDraft.value.filter(isDirty).length)

const savingAll = ref(false)

async function saveAll() {
  if (savingAll.value) return
  clearMessages()

  const changed = bannersDraft.value.filter(isDirty)
  if (!changed.length) {
    notice.value = 'ไม่มีการเปลี่ยนแปลงที่ต้องบันทึก'
    return
  }

  savingAll.value = true
  try {
    for (const banner of changed) {
      await $fetch(`/api/admin/banners/${banner.id}`, {
        method: 'PATCH',
        body: {
          title: banner.title.trim(),
          subtitle: banner.subtitle.trim(),
          linkUrl: banner.linkUrl.trim(),
          status: banner.status,
        },
      })
    }
    await refresh()
    notice.value = `บันทึกการเปลี่ยนแปลงแบนเนอร์ ${changed.length} รายการแล้ว`
  } catch (err) {
    actionError.value = getApiErrorMessage(err, 'บันทึกการเปลี่ยนแปลงไม่สำเร็จ')
  } finally {
    savingAll.value = false
  }
}

function resetBanner(id: string) {
  const original = originalBanner(id)
  const target = bannersDraft.value.find((item) => item.id === id)
  if (original && target) {
    target.title = original.title
    target.subtitle = original.subtitle
    target.linkUrl = original.linkUrl
    target.status = original.status
  }
}

// Add banner
const showAdd = ref(false)
const newBanner = reactive({
  title: '',
  subtitle: '',
  imageUrl: imageOptions[0]!,
  linkUrl: '/search',
  status: 'draft' as 'draft' | 'published',
})
const adding = ref(false)

function toggleAdd() {
  showAdd.value = !showAdd.value
  clearMessages()
}

async function addBanner() {
  if (adding.value) return
  clearMessages()

  if (newBanner.title.trim().length < 2) {
    actionError.value = 'กรุณากรอกชื่อแบนเนอร์อย่างน้อย 2 ตัวอักษร'
    return
  }
  if (!newBanner.imageUrl.trim()) {
    actionError.value = 'กรุณาเลือกรูปภาพแบนเนอร์'
    return
  }

  adding.value = true
  try {
    const created = await $fetch<AdminBannerItem>('/api/admin/banners', {
      method: 'POST',
      body: {
        title: newBanner.title.trim(),
        subtitle: newBanner.subtitle.trim(),
        imageUrl: newBanner.imageUrl.trim(),
        linkUrl: newBanner.linkUrl.trim(),
        status: newBanner.status,
      },
    })
    notice.value = `เพิ่มแบนเนอร์ “${created.title}” เรียบร้อยแล้ว`
    newBanner.title = ''
    newBanner.subtitle = ''
    newBanner.imageUrl = imageOptions[0]!
    newBanner.linkUrl = '/search'
    newBanner.status = 'draft'
    showAdd.value = false
    await refresh()
  } catch (err) {
    actionError.value = getApiErrorMessage(err, 'เพิ่มแบนเนอร์ไม่สำเร็จ')
  } finally {
    adding.value = false
  }
}

const deletingBannerId = ref('')

async function deleteBanner(banner: AdminBannerItem) {
  if (deletingBannerId.value) return
  clearMessages()
  deletingBannerId.value = banner.id

  try {
    await $fetch(`/api/admin/banners/${banner.id}`, { method: 'DELETE' })
    notice.value = `ลบแบนเนอร์ “${banner.title}” แล้ว`
    await refresh()
  } catch (err) {
    actionError.value = getApiErrorMessage(err, 'ลบแบนเนอร์ไม่สำเร็จ')
  } finally {
    deletingBannerId.value = ''
  }
}

// Featured items
const featuredType = ref<'creator' | 'portfolio'>('creator')
const featuredCreatorId = ref('')
const featuredPortfolioId = ref('')
const featuredLabel = ref('')
const addingFeatured = ref(false)

const featuredRefId = computed(() =>
  featuredType.value === 'creator' ? featuredCreatorId.value : featuredPortfolioId.value,
)

async function addFeatured() {
  if (addingFeatured.value) return
  clearMessages()

  if (!featuredRefId.value) {
    actionError.value = 'กรุณาเลือกรายการที่ต้องการเพิ่ม'
    return
  }

  addingFeatured.value = true
  try {
    await $fetch('/api/admin/featured', {
      method: 'POST',
      body: {
        type: featuredType.value,
        refId: featuredRefId.value,
        label: featuredLabel.value.trim(),
      },
    })
    notice.value = 'เพิ่มรายการแนะนำบนหน้าแรกแล้ว'
    featuredLabel.value = ''
    featuredCreatorId.value = ''
    featuredPortfolioId.value = ''
    await refresh()
  } catch (err) {
    actionError.value = getApiErrorMessage(err, 'เพิ่มรายการแนะนำไม่สำเร็จ')
  } finally {
    addingFeatured.value = false
  }
}

const featuredBusyId = ref('')

async function togglePinned(item: AdminFeaturedItem) {
  if (featuredBusyId.value) return
  clearMessages()
  featuredBusyId.value = item.id

  try {
    await $fetch(`/api/admin/featured/${item.id}`, {
      method: 'PATCH',
      body: { pinned: !item.pinned },
    })
    notice.value = item.pinned
      ? `ยกเลิกการปักหมุด “${item.title}” แล้ว`
      : `ปักหมุด “${item.title}” บนหน้าแรกแล้ว`
    await refresh()
  } catch (err) {
    actionError.value = getApiErrorMessage(err, 'เปลี่ยนสถานะการปักหมุดไม่สำเร็จ')
  } finally {
    featuredBusyId.value = ''
  }
}

async function removeFeatured(item: AdminFeaturedItem) {
  if (featuredBusyId.value) return
  clearMessages()
  featuredBusyId.value = item.id

  try {
    await $fetch(`/api/admin/featured/${item.id}`, { method: 'DELETE' })
    notice.value = `ลบ “${item.title}” ออกจากรายการแนะนำแล้ว`
    await refresh()
  } catch (err) {
    actionError.value = getApiErrorMessage(err, 'ลบรายการแนะนำไม่สำเร็จ')
  } finally {
    featuredBusyId.value = ''
  }
}

function formatUpdated(value: string): string {
  return new Intl.DateTimeFormat('th-TH', { dateStyle: 'medium', timeStyle: 'short' }).format(
    new Date(value),
  )
}
</script>

<template>
  <main id="site-content" class="flex flex-1 flex-col gap-8 p-6 lg:p-8">
    <header class="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 class="font-headline text-headline-lg text-on-surface">จัดการเนื้อหาหน้าเว็บไซต์</h1>
        <p class="font-body text-body-md text-on-surface-variant">
          กำหนดแบนเนอร์ประกาศ ผลงานแนะนำ และครีเอเตอร์มาแรงหน้าแรก
        </p>
      </div>
      <button
        type="button"
        :disabled="savingAll"
        class="inline-flex items-center justify-center gap-2 rounded bg-primary px-5 py-2.5 font-label text-label-md text-on-primary transition-colors hover:bg-secondary disabled:opacity-60"
        @click="saveAll"
      >
        <span>{{ savingAll ? 'กำลังบันทึก…' : 'บันทึกการเปลี่ยนแปลง' }}</span>
        <span
          v-if="dirtyCount"
          class="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-on-primary px-1.5 font-label text-label-sm tabular-nums text-primary"
        >
          {{ dirtyCount }}
        </span>
      </button>
    </header>

    <p
      v-if="notice"
      role="status"
      class="rounded-[6px] border border-success/40 bg-success-container px-4 py-2.5 font-body text-body-md text-on-success-container"
    >
      {{ notice }}
    </p>
    <p
      v-if="actionError"
      role="alert"
      class="rounded-[6px] border border-error/40 bg-error-container px-4 py-2.5 font-body text-body-md text-on-error-container"
    >
      {{ actionError }}
    </p>

    <!-- Banners -->
    <section class="flex flex-col gap-4 rounded-sm border border-outline-variant bg-surface-container-low p-6">
      <div class="flex flex-wrap items-center justify-between gap-4">
        <h2 class="font-headline text-headline-sm text-on-surface">แบนเนอร์และประกาศหน้าแรก</h2>
        <button
          type="button"
          class="inline-flex shrink-0 items-center justify-center rounded border border-primary bg-surface-container-low px-5 py-2.5 font-label text-label-md text-primary transition-colors hover:bg-primary-container"
          @click="toggleAdd"
        >
          {{ showAdd ? 'ปิดแบบฟอร์ม' : '+ เพิ่มแบนเนอร์' }}
        </button>
      </div>

      <form
        v-if="showAdd"
        class="flex flex-col gap-4 rounded border border-outline-variant bg-surface-container-lowest p-4"
        @submit.prevent="addBanner"
      >
        <h3 class="font-headline text-title-md text-on-surface">เพิ่มแบนเนอร์ใหม่</h3>
        <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div class="flex flex-col gap-1.5">
            <label for="new-banner-title" class="font-label text-label-md text-on-surface">ชื่อแบนเนอร์</label>
            <input
              id="new-banner-title"
              v-model="newBanner.title"
              type="text"
              maxlength="80"
              placeholder="เช่น แคมเปญครีเอเตอร์หน้าใหม่"
              class="w-full rounded border border-outline-variant bg-surface-container-lowest px-3 py-2 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-1 focus:ring-primary"
            >
          </div>
          <div class="flex flex-col gap-1.5">
            <label for="new-banner-subtitle" class="font-label text-label-md text-on-surface">
              คำอธิบาย (ไม่บังคับ)
            </label>
            <input
              id="new-banner-subtitle"
              v-model="newBanner.subtitle"
              type="text"
              maxlength="160"
              placeholder="ข้อความสั้นๆ ใต้ชื่อแบนเนอร์"
              class="w-full rounded border border-outline-variant bg-surface-container-lowest px-3 py-2 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-1 focus:ring-primary"
            >
          </div>
          <div class="flex flex-col gap-1.5">
            <label for="new-banner-image" class="font-label text-label-md text-on-surface">รูปภาพ</label>
            <input
              id="new-banner-image"
              v-model="newBanner.imageUrl"
              type="text"
              list="banner-image-options"
              placeholder="/images/hero-studio.svg"
              class="w-full rounded border border-outline-variant bg-surface-container-lowest px-3 py-2 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-1 focus:ring-primary"
            >
            <datalist id="banner-image-options">
              <option v-for="path in imageOptions" :key="path" :value="path" />
            </datalist>
          </div>
          <div class="flex flex-col gap-1.5">
            <label for="new-banner-link" class="font-label text-label-md text-on-surface">
              ลิงก์ปลายทาง (ไม่บังคับ)
            </label>
            <input
              id="new-banner-link"
              v-model="newBanner.linkUrl"
              type="text"
              maxlength="300"
              placeholder="/search"
              class="w-full rounded border border-outline-variant bg-surface-container-lowest px-3 py-2 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-1 focus:ring-primary"
            >
          </div>
          <div class="flex flex-col gap-1.5">
            <label for="new-banner-status" class="font-label text-label-md text-on-surface">สถานะ</label>
            <select
              id="new-banner-status"
              v-model="newBanner.status"
              class="w-full rounded border border-outline-variant bg-surface-container-lowest px-3 py-2 font-body text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
            >
              <option value="draft">ฉบับร่าง</option>
              <option value="published">เผยแพร่</option>
            </select>
          </div>
        </div>
        <div class="flex justify-end gap-3">
          <button
            type="button"
            class="rounded border border-outline-variant px-5 py-2.5 font-label text-label-md text-on-surface-variant transition-colors hover:border-primary hover:text-primary"
            @click="toggleAdd"
          >
            ยกเลิก
          </button>
          <button
            type="submit"
            :disabled="adding"
            class="rounded bg-primary px-5 py-2.5 font-label text-label-md text-on-primary transition-colors hover:bg-secondary disabled:opacity-60"
          >
            {{ adding ? 'กำลังบันทึก…' : 'เพิ่มแบนเนอร์' }}
          </button>
        </div>
      </form>

      <div
        v-if="!bannersDraft.length"
        class="flex flex-col items-center gap-2 rounded border border-dashed border-outline-variant px-4 py-10 text-center"
      >
        <span class="material-symbols-outlined text-headline-lg text-on-surface-variant" aria-hidden="true">
          web_asset_off
        </span>
        <p class="font-body text-body-md text-on-surface-variant">
          ยังไม่มีแบนเนอร์บนหน้าแรก กด “เพิ่มแบนเนอร์” เพื่อเริ่มต้น
        </p>
      </div>

      <div v-else class="grid grid-cols-1 gap-4 md:grid-cols-2">
        <article
          v-for="banner in bannersDraft"
          :key="banner.id"
          class="flex flex-col gap-3 rounded border bg-surface-container-lowest p-4"
          :class="isDirty(banner) ? 'border-primary' : 'border-outline-variant'"
        >
          <img
            :src="banner.imageUrl"
            :alt="banner.title || 'แบนเนอร์หน้าแรก'"
            class="aspect-video w-full rounded object-cover"
          >

          <div class="flex items-center justify-between gap-2">
            <span class="font-label text-label-sm text-on-surface-variant">
              แก้ไขล่าสุด {{ formatUpdated(banner.updatedAt) }}
            </span>
            <div class="flex items-center gap-2">
              <span
                v-if="isDirty(banner)"
                class="rounded-full bg-accent-container px-2.5 py-0.5 font-label text-label-sm text-on-accent-container"
              >
                ยังไม่บันทึก
              </span>
              <span
                class="rounded-full px-2.5 py-0.5 font-label text-label-sm"
                :class="
                  banner.status === 'published'
                    ? 'bg-success-container text-on-success-container'
                    : 'bg-accent-container text-on-accent-container'
                "
              >
                {{ banner.status === 'published' ? 'กำลังแสดง' : 'ฉบับร่าง' }}
              </span>
            </div>
          </div>

          <div class="flex flex-col gap-1.5">
            <label :for="`banner-title-${banner.id}`" class="font-label text-label-sm text-on-surface-variant">
              ชื่อแบนเนอร์
            </label>
            <input
              :id="`banner-title-${banner.id}`"
              v-model="banner.title"
              type="text"
              maxlength="80"
              class="w-full rounded border border-outline-variant bg-surface-container-lowest px-3 py-2 font-body text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
            >
          </div>

          <div class="flex flex-col gap-1.5">
            <label :for="`banner-subtitle-${banner.id}`" class="font-label text-label-sm text-on-surface-variant">
              คำอธิบาย
            </label>
            <input
              :id="`banner-subtitle-${banner.id}`"
              v-model="banner.subtitle"
              type="text"
              maxlength="160"
              placeholder="คำอธิบายสั้นๆ"
              class="w-full rounded border border-outline-variant bg-surface-container-lowest px-3 py-2 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-1 focus:ring-primary"
            >
          </div>

          <div class="flex flex-col gap-1.5">
            <label :for="`banner-link-${banner.id}`" class="font-label text-label-sm text-on-surface-variant">
              ลิงก์ปลายทาง
            </label>
            <input
              :id="`banner-link-${banner.id}`"
              v-model="banner.linkUrl"
              type="text"
              maxlength="300"
              placeholder="/search"
              class="w-full rounded border border-outline-variant bg-surface-container-lowest px-3 py-2 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-1 focus:ring-primary"
            >
          </div>

          <div class="flex flex-wrap items-center justify-between gap-2 border-t border-outline-variant/60 pt-3">
            <select
              v-model="banner.status"
              :aria-label="`สถานะแบนเนอร์ ${banner.title}`"
              class="rounded border border-outline-variant bg-surface-container-lowest px-3 py-2 font-body text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
            >
              <option value="draft">ฉบับร่าง</option>
              <option value="published">เผยแพร่</option>
            </select>
            <div class="flex items-center gap-3">
              <button
                v-if="isDirty(banner)"
                type="button"
                class="font-label text-label-md text-on-surface-variant hover:text-on-surface"
                @click="resetBanner(banner.id)"
              >
                ย้อนกลับ
              </button>
              <button
                type="button"
                :disabled="deletingBannerId === banner.id"
                class="font-label text-label-md text-error hover:underline disabled:opacity-60"
                @click="deleteBanner(banner)"
              >
                {{ deletingBannerId === banner.id ? 'กำลังลบ…' : 'ลบแบนเนอร์' }}
              </button>
            </div>
          </div>
        </article>
      </div>
    </section>

    <!-- Featured creators & works -->
    <section class="flex flex-col gap-4 rounded-sm border border-outline-variant bg-surface-container-low p-6">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h2 class="font-headline text-headline-sm text-on-surface">
          ผลงานและครีเอเตอร์แนะนำบนหน้าแรก
        </h2>
        <span class="font-body text-body-md text-on-surface-variant">
          ปักหมุดอยู่ {{ featured.filter((item) => item.pinned).length }} รายการ
        </span>
      </div>

      <div
        v-if="!featured.length"
        class="rounded border border-dashed border-outline-variant px-4 py-8 text-center"
      >
        <p class="font-body text-body-md text-on-surface-variant">ยังไม่มีรายการแนะนำบนหน้าแรก</p>
      </div>

      <div v-else class="divide-y divide-outline-variant/60">
        <div
          v-for="item in featured"
          :key="item.id"
          class="flex flex-wrap items-center justify-between gap-4 py-3"
        >
          <div class="flex min-w-0 items-center gap-3">
            <img
              v-if="item.imageUrl"
              :src="item.imageUrl"
              :alt="item.title"
              class="h-10 w-10 shrink-0 rounded-full border border-outline-variant object-cover"
              :class="item.type === 'portfolio' ? 'rounded-sm' : 'rounded-full'"
            >
            <span
              v-else
              class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-outline-variant bg-surface-container text-primary"
            >
              <span class="material-symbols-outlined text-title-md" aria-hidden="true">
                {{ item.type === 'creator' ? 'person' : 'image' }}
              </span>
            </span>
            <div class="flex min-w-0 flex-col">
              <span class="truncate font-label text-label-md text-on-surface">
                {{ item.title }}
                <template v-if="item.subtitle"> · {{ item.subtitle }}</template>
              </span>
              <span class="truncate font-body text-body-md text-on-surface-variant">
                {{ item.label || (item.type === 'creator' ? 'ครีเอเตอร์แนะนำ' : 'ผลงานแนะนำ') }}
              </span>
            </div>
          </div>
          <div class="flex shrink-0 items-center gap-3">
            <span
              class="font-label text-label-md"
              :class="item.pinned ? 'text-primary' : 'text-on-surface-variant'"
            >
              {{ item.pinned ? 'ปักหมุดแล้ว' : 'ไม่ได้ปักหมุด' }}
            </span>
            <button
              type="button"
              :disabled="featuredBusyId === item.id"
              class="rounded border border-outline-variant px-3 py-1.5 font-label text-label-sm text-on-surface-variant transition-colors hover:border-primary hover:text-primary disabled:opacity-60"
              @click="togglePinned(item)"
            >
              {{ item.pinned ? 'ยกเลิกปักหมุด' : 'ปักหมุด' }}
            </button>
            <button
              type="button"
              :disabled="featuredBusyId === item.id"
              class="font-label text-label-sm text-error hover:underline disabled:opacity-60"
              @click="removeFeatured(item)"
            >
              ลบ
            </button>
          </div>
        </div>
      </div>

      <!-- Add featured item -->
      <form
        class="flex flex-col gap-3 rounded border border-outline-variant bg-surface-container-lowest p-4"
        @submit.prevent="addFeatured"
      >
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h3 class="font-headline text-title-md text-on-surface">เพิ่มรายการแนะนำ</h3>
          <div class="flex items-center gap-1.5 rounded border border-outline-variant p-1">
            <button
              type="button"
              class="rounded px-3 py-1 font-label text-label-sm transition-colors"
              :class="
                featuredType === 'creator'
                  ? 'bg-primary text-on-primary'
                  : 'text-on-surface-variant hover:text-primary'
              "
              @click="featuredType = 'creator'"
            >
              ครีเอเตอร์
            </button>
            <button
              type="button"
              class="rounded px-3 py-1 font-label text-label-sm transition-colors"
              :class="
                featuredType === 'portfolio'
                  ? 'bg-primary text-on-primary'
                  : 'text-on-surface-variant hover:text-primary'
              "
              @click="featuredType = 'portfolio'"
            >
              ผลงาน
            </button>
          </div>
        </div>

        <div class="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div class="flex flex-col gap-1.5">
            <label for="featured-ref" class="font-label text-label-sm text-on-surface-variant">
              {{ featuredType === 'creator' ? 'เลือกครีเอเตอร์' : 'เลือกผลงาน' }}
            </label>
            <select
              v-if="featuredType === 'creator'"
              id="featured-ref"
              v-model="featuredCreatorId"
              class="w-full rounded border border-outline-variant bg-surface-container-lowest px-3 py-2 font-body text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
            >
              <option value="">-- เลือกครีเอเตอร์ --</option>
              <option v-for="option in creatorOptions" :key="option.id" :value="option.id">
                {{ option.name }} (@{{ option.username }})
              </option>
            </select>
            <select
              v-else
              id="featured-ref"
              v-model="featuredPortfolioId"
              class="w-full rounded border border-outline-variant bg-surface-container-lowest px-3 py-2 font-body text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
            >
              <option value="">-- เลือกผลงาน --</option>
              <option v-for="option in portfolioOptions" :key="option.id" :value="option.id">
                {{ option.title }}
              </option>
            </select>
          </div>
          <div class="flex flex-col gap-1.5">
            <label for="featured-label" class="font-label text-label-sm text-on-surface-variant">
              ป้ายกำกับ (ไม่บังคับ)
            </label>
            <input
              id="featured-label"
              v-model="featuredLabel"
              type="text"
              maxlength="80"
              placeholder="เช่น ตำแหน่ง: ผลงานแนะนำ #3"
              class="w-full rounded border border-outline-variant bg-surface-container-lowest px-3 py-2 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-1 focus:ring-primary"
            >
          </div>
          <div class="flex items-end">
            <button
              type="submit"
              :disabled="addingFeatured"
              class="w-full rounded bg-primary px-5 py-2.5 font-label text-label-md text-on-primary transition-colors hover:bg-secondary disabled:opacity-60"
            >
              {{ addingFeatured ? 'กำลังเพิ่ม…' : 'เพิ่มรายการแนะนำ' }}
            </button>
          </div>
        </div>
      </form>
    </section>
  </main>
</template>
