<script setup lang="ts">
import type { CategoryListResponse } from '#shared/types/category'
import {
  IMAGE_UPLOAD_MAX_BYTES,
  IMAGE_UPLOAD_TYPES,
  type UploadResponse,
} from '#shared/types/upload'

definePageMeta({ middleware: 'auth' })

useHead({ title: 'เพิ่มผลงานและแพ็กเกจบริการ — PfoBoard' })

const { user } = useAuth()

const { data: categoriesData, error: categoriesError } = await useFetch<CategoryListResponse>(
  '/api/categories',
)
const categories = computed(() => categoriesData.value?.categories ?? [])
const serviceCategories = computed(() => categories.value.filter((item) => item.id !== 'all'))

const galleryOptions = [
  { src: '/images/work-brand-coffee.svg', label: 'แบรนด์กาแฟ' },
  { src: '/images/work-bakery.svg', label: 'เบเกอรี่' },
  { src: '/images/work-tea.svg', label: 'บรรจุภัณฑ์ชา' },
  { src: '/images/work-app.svg', label: 'แอปและเว็บไซต์' },
  { src: '/images/work-illustration.svg', label: 'ภาพประกอบ' },
  { src: '/images/work-ceramics.svg', label: 'ภาพสินค้า' },
  { src: '/images/work-typography.svg', label: 'ตัวอักษร' },
  { src: '/images/work-fashion.svg', label: 'แฟชั่น' },
]

const form = reactive({
  title: '',
  category: '',
  description: '',
  tags: '',
  coverImage: galleryOptions[0]!.src,
  startingPrice: 3500,
})

watch(
  serviceCategories,
  (list) => {
    if (!form.category && list[0]) {
      form.category = list[0].id
    }
  },
  { immediate: true },
)

const submitting = ref(false)
const errorMessage = ref('')
const notice = ref('')

const uploadingCover = ref(false)
const coverUploadError = ref('')

async function onPickCover(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0] ?? null
  coverUploadError.value = ''

  if (!file) return

  if (!(IMAGE_UPLOAD_TYPES as readonly string[]).includes(file.type)) {
    coverUploadError.value = 'รองรับเฉพาะไฟล์รูปภาพ PNG, JPG, WEBP หรือ GIF เท่านั้น'
    input.value = ''
    return
  }

  if (file.size > IMAGE_UPLOAD_MAX_BYTES) {
    coverUploadError.value = 'ไฟล์รูปภาพต้องมีขนาดไม่เกิน 3 MB'
    input.value = ''
    return
  }

  uploadingCover.value = true
  notice.value = ''

  try {
    const body = new FormData()
    body.append('file', file)
    const result = await $fetch<UploadResponse>('/api/uploads', {
      method: 'POST',
      body,
    })
    form.coverImage = result.url
    errorMessage.value = ''
    notice.value = 'อัปโหลดภาพผลงานเรียบร้อยแล้ว'
  } catch (error) {
    coverUploadError.value = getApiErrorMessage(error, 'อัปโหลดภาพผลงานไม่สำเร็จ')
  } finally {
    uploadingCover.value = false
    input.value = ''
  }
}

const isCreator = computed(() => user.value?.role === 'creator')

const categoryLabel = computed(
  () => categories.value.find((item) => item.id === form.category)?.label ?? 'บริการสร้างสรรค์',
)

const tagsPreview = computed(() =>
  form.tags
    .split(',')
    .map((tag) => tag.trim())
    .filter(Boolean)
    .join(' • '),
)

const priceLabel = computed(() =>
  new Intl.NumberFormat('th-TH').format(Math.max(0, Number(form.startingPrice) || 0)),
)

function validate(): string | null {
  if (!form.category) return 'กรุณาเลือกหมวดหมู่บริการที่เปิดใช้งาน'
  if (form.title.trim().length < 3) return 'กรุณากรอกชื่อผลงานอย่างน้อย 3 ตัวอักษร'
  if (form.description.trim().length < 10) return 'กรุณากรอกรายละเอียดอย่างน้อย 10 ตัวอักษร'
  if (!form.tags.trim()) return 'กรุณากรอกแท็กสไตล์งานอย่างน้อย 1 แท็ก'
  if (!form.coverImage) return 'กรุณาเลือกภาพผลงาน'
  if (!Number.isFinite(form.startingPrice) || form.startingPrice < 100) {
    return 'ราคาเริ่มต้นต้องอย่างน้อย 100 บาท'
  }
  return null
}

async function submit(published: boolean) {
  errorMessage.value = ''
  notice.value = ''

  const validationError = validate()
  if (validationError) {
    errorMessage.value = validationError
    return
  }

  submitting.value = true
  try {
    const result = await $fetch<{ id: string; published: boolean }>('/api/portfolios', {
      method: 'POST',
      body: {
        title: form.title.trim(),
        category: form.category,
        description: form.description.trim(),
        tags: tagsPreview.value,
        coverImage: form.coverImage,
        startingPrice: Number(form.startingPrice),
        published,
      },
    })

    if (result.published) {
      await navigateTo(`/portfolio/${result.id}`)
    } else {
      notice.value = 'บันทึกแบบร่างเรียบร้อยแล้ว — เผยแพร่ได้ทุกเมื่อจากหน้าจัดการผลงาน'
    }
  } catch (error) {
    errorMessage.value = getApiErrorMessage(error, 'บันทึกผลงานไม่สำเร็จ กรุณาลองใหม่อีกครั้ง')
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div class="mx-auto flex max-w-7xl flex-col gap-8 px-4 py-8 sm:px-6 lg:px-8">
    <header class="flex flex-wrap items-center justify-between gap-4">
      <div class="flex flex-col gap-1">
        <h1 class="font-headline text-headline-lg text-on-surface">เพิ่มผลงานและแพ็กเกจบริการ</h1>
        <p class="font-body text-body-md text-on-surface-variant">
          อัปโหลดภาพผลงานจริงและเชื่อมต่อกับแพ็กเกจรับงานเพื่อให้ลูกค้ากดจ้างได้ทันที
        </p>
      </div>
      <div class="flex items-center gap-2">
        <span class="rounded-full bg-primary px-4 py-1.5 font-label text-label-sm text-on-primary">เพิ่มผลงานใหม่</span>
        <span class="rounded-full border border-outline-variant bg-surface-container-low px-4 py-1.5 font-label text-label-sm text-on-surface-variant">
          สร้างแพ็กเกจบริการ
        </span>
      </div>
    </header>

    <div
      v-if="!isCreator"
      class="rounded-md border border-error/40 bg-error-container px-4 py-3 font-body text-body-md text-on-error-container"
    >
      การเพิ่มผลงานและบริการใช้ได้เฉพาะบัญชีครีเอเตอร์
      <NuxtLink to="/dashboard" class="font-label underline">กลับไปแดชบอร์ด</NuxtLink>
    </div>

    <div v-else class="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
      <form
        class="flex flex-col gap-6 rounded-md border border-outline-variant bg-surface-container-low p-6 shadow-sm sm:p-8 lg:col-span-8"
        @submit.prevent="submit(true)"
      >
        <div class="flex flex-col gap-2">
          <span class="font-label text-label-md text-on-surface">ภาพผลงาน</span>
          <div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <button
              v-for="image in galleryOptions"
              :key="image.src"
              type="button"
              class="group relative aspect-[4/3] overflow-hidden rounded border bg-surface-container-lowest text-left"
              :class="form.coverImage === image.src ? 'border-2 border-primary' : 'border-outline-variant hover:border-primary'"
              :aria-pressed="form.coverImage === image.src"
              :disabled="uploadingCover"
              @click="form.coverImage = image.src"
            >
              <img :src="image.src" :alt="image.label" class="h-full w-full object-cover">
              <span
                v-if="form.coverImage === image.src"
                class="absolute left-1.5 top-1.5 rounded bg-primary px-2 py-0.5 font-label text-label-sm text-on-primary"
              >
                ภาพปก
              </span>
            </button>
          </div>

          <div class="flex flex-wrap items-center gap-3 pt-1">
            <label
              class="inline-flex cursor-pointer items-center gap-2 rounded border border-primary bg-surface-container-low px-4 py-2 font-label text-label-md text-primary transition-colors hover:bg-primary-container"
              :class="uploadingCover ? 'cursor-wait opacity-60' : ''"
            >
              <span class="material-symbols-outlined text-title-md" aria-hidden="true">upload</span>
              <span>{{ uploadingCover ? 'กำลังอัปโหลด…' : 'อัปโหลดภาพผลงาน' }}</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                class="sr-only"
                :disabled="uploadingCover"
                @change="onPickCover"
              >
            </label>
            <span class="font-body text-label-sm text-on-surface-variant">
              PNG, JPG, WEBP หรือ GIF ไม่เกิน 3 MB — หรือเลือกภาพตัวอย่างจากคลังด้านบน
            </span>
          </div>

          <div
            v-if="form.coverImage.startsWith('/api/uploads/')"
            class="flex items-center gap-3 rounded border border-primary bg-primary-container/40 p-3"
          >
            <img
              :src="form.coverImage"
              alt="ภาพผลงานที่อัปโหลด"
              class="h-16 w-24 shrink-0 rounded object-cover"
            >
            <div class="flex flex-col gap-0.5">
              <span class="font-label text-label-md text-on-surface">ภาพที่อัปโหลด</span>
              <span class="font-body text-label-sm text-on-surface-variant">ภาพนี้จะใช้เป็นภาพปกผลงาน</span>
            </div>
          </div>

          <p v-if="coverUploadError" role="alert" class="font-body text-label-md text-error">
            {{ coverUploadError }}
          </p>
        </div>

        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div class="flex flex-col gap-1.5">
            <label for="work-title" class="font-label text-label-md text-on-surface">ชื่อผลงาน</label>
            <input
              id="work-title"
              v-model="form.title"
              type="text"
              maxlength="120"
              placeholder="เช่น แบรนด์ร้านกาแฟคั่วอ่อน"
              class="w-full rounded border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-1 focus:ring-primary"
            >
          </div>

          <div class="flex flex-col gap-1.5">
            <label for="work-category" class="font-label text-label-md text-on-surface">หมวดหมู่</label>
            <select
              id="work-category"
              v-model="form.category"
              class="w-full rounded border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 font-body text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
            >
              <option v-for="category in serviceCategories" :key="category.id" :value="category.id">
                {{ category.label }}
              </option>
            </select>
            <p v-if="categoriesError" role="alert" class="font-body text-label-sm text-error">
              โหลดรายการหมวดหมู่ไม่สำเร็จ กรุณารีเฟรชหน้านี้ใหม่อีกครั้ง
            </p>
            <p v-else-if="!serviceCategories.length" class="font-body text-label-sm text-on-surface-variant">
              ยังไม่มีหมวดหมู่ที่เปิดใช้งานในระบบ
            </p>
          </div>
        </div>

        <div class="flex flex-col gap-1.5">
          <label for="work-desc" class="font-label text-label-md text-on-surface">รายละเอียดและแนวคิดการออกแบบ</label>
          <textarea
            id="work-desc"
            v-model="form.description"
            rows="4"
            maxlength="2000"
            placeholder="เล่าโจทย์ แนวคิด และสิ่งที่ลูกค้าจะได้รับจากงานชิ้นนี้"
            class="w-full rounded border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-1 focus:ring-primary"
          />
        </div>

        <div class="flex flex-col gap-2">
          <label for="work-tags" class="font-label text-label-md text-on-surface">แท็กสไตล์งาน</label>
          <div v-if="tagsPreview" class="flex flex-wrap gap-2">
            <span
              v-for="tag in tagsPreview.split(' • ')"
              :key="tag"
              class="rounded-full bg-primary-container px-3 py-1 font-label text-label-sm text-on-primary-container"
            >
              {{ tag }}
            </span>
          </div>
          <input
            id="work-tags"
            v-model="form.tags"
            type="text"
            maxlength="160"
            placeholder="คั่นด้วยจุลภาค เช่น โลโก้, คู่มือแบรนด์, บรรจุภัณฑ์"
            class="w-full rounded border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-1 focus:ring-primary"
          >
        </div>

        <div class="flex flex-col gap-4 border-t border-outline-variant/60 pt-4">
          <h2 class="font-headline text-headline-sm text-on-surface">เชื่อมต่อแพ็กเกจรับงานสไตล์นี้</h2>
          <div class="flex flex-col gap-1.5">
            <label for="service-price" class="font-label text-label-md text-on-surface">ราคาเริ่มต้น (บาท)</label>
            <input
              id="service-price"
              v-model.number="form.startingPrice"
              type="number"
              min="100"
              max="1000000"
              step="100"
              class="w-full rounded border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 font-body text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary sm:max-w-xs"
            >
            <p class="font-body text-label-sm text-on-surface-variant">
              ระบบจะสร้างแพ็กเกจเริ่มต้น / มาตรฐาน / พรีเมียมให้อัตโนมัติ
            </p>
          </div>
        </div>

        <div
          v-if="errorMessage"
          role="alert"
          class="rounded-[6px] border border-error/40 bg-error-container px-4 py-2.5 font-body text-body-md text-on-error-container"
        >
          {{ errorMessage }}
        </div>
        <div
          v-if="notice"
          role="status"
          class="rounded-[6px] border border-accent/50 bg-accent-container px-4 py-2.5 font-body text-body-md text-on-accent-container"
        >
          {{ notice }}
        </div>

        <div class="flex flex-wrap items-center justify-end gap-3 border-t border-outline-variant/60 pt-4">
          <button
            type="button"
            :disabled="submitting"
            class="inline-flex items-center justify-center rounded border border-primary bg-surface-container-low px-5 py-2.5 font-label text-label-md text-primary transition-colors hover:bg-primary-container disabled:cursor-not-allowed disabled:opacity-60"
            @click="submit(false)"
          >
            บันทึกแบบร่าง
          </button>
          <button
            type="submit"
            :disabled="submitting"
            class="inline-flex items-center justify-center rounded bg-primary px-6 py-2.5 font-label text-label-md text-on-primary shadow-sm transition-colors hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-60"
          >
            {{ submitting ? 'กำลังบันทึก…' : 'เผยแพร่ผลงาน' }}
          </button>
        </div>
      </form>

      <aside class="flex flex-col gap-5 lg:col-span-4">
        <section class="flex flex-col gap-3 rounded-md border border-outline-variant bg-surface-container-low p-5 shadow-sm">
          <span class="font-label text-label-sm text-on-surface-variant">ตัวอย่างการแสดงผลบนบอร์ด</span>
          <article class="overflow-hidden rounded-md border border-outline-variant bg-surface-container-lowest">
            <img :src="form.coverImage" :alt="form.title || 'ตัวอย่างผลงาน'" class="aspect-[4/3] w-full object-cover">
            <div class="flex flex-col gap-2 p-4">
              <span class="font-label text-label-sm text-primary">{{ categoryLabel }}</span>
              <h3 class="font-title text-title-md text-on-surface">{{ form.title || 'ชื่อผลงานของคุณ' }}</h3>
              <p class="line-clamp-2 font-body text-body-md text-on-surface-variant">
                {{ form.description || 'รายละเอียดผลงานจะแสดงที่นี่' }}
              </p>
              <div class="flex items-center justify-between border-t border-outline-variant/60 pt-2">
                <span class="flex items-center gap-1.5 font-body text-body-md text-on-surface-variant">
                  <UserAvatar :name="user?.displayName ?? 'ครีเอเตอร์'" :src="user?.avatarUrl" size="xs" />
                  {{ user?.displayName ?? 'ครีเอเตอร์' }}
                </span>
                <span class="font-label text-label-sm tabular-nums text-primary">เริ่มต้น ฿{{ priceLabel }}</span>
              </div>
            </div>
          </article>
        </section>

        <section class="flex flex-col gap-2.5 rounded-md border border-outline-variant bg-surface-container-low p-5">
          <h3 class="font-title text-title-md text-on-surface">คำแนะนำก่อนเผยแพร่</h3>
          <ul class="flex flex-col gap-2 font-body text-body-md text-on-surface-variant">
            <li class="flex items-center gap-2">
              <span class="material-symbols-outlined text-title-md text-success" aria-hidden="true">check_circle</span>
              <span>ชื่อผลงานและรายละเอียดชัดเจน</span>
            </li>
            <li class="flex items-center gap-2">
              <span class="material-symbols-outlined text-title-md text-success" aria-hidden="true">check_circle</span>
              <span>ระบุแท็กสไตล์งานอย่างน้อย 1 แท็ก</span>
            </li>
            <li class="flex items-center gap-2">
              <span class="material-symbols-outlined text-title-md text-success" aria-hidden="true">check_circle</span>
              <span>ตั้งราคาเริ่มต้นและแพ็กเกจบริการ</span>
            </li>
          </ul>
        </section>
      </aside>
    </div>
  </div>
</template>
