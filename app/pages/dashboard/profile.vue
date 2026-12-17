<script setup lang="ts">
import type { EditableProfileResponse } from '#shared/types/profile'
import {
  IMAGE_UPLOAD_MAX_BYTES,
  IMAGE_UPLOAD_TYPES,
  type UploadResponse,
} from '#shared/types/upload'

definePageMeta({ middleware: 'auth' })

useHead({ title: 'แก้ไขโปรไฟล์ — PfoBoard' })

const { user } = useAuth()
const route = useRoute()

if (!user.value) {
  await navigateTo({ path: '/login', query: { redirect: route.fullPath } })
}

const { data, error } = await useFetch<EditableProfileResponse>('/api/me/profile')

if (error.value || !data.value) {
  throw createError({
    statusCode: error.value?.statusCode ?? 500,
    statusMessage: 'โหลดข้อมูลโปรไฟล์ไม่สำเร็จ',
    fatal: true,
  })
}

const profile = computed(() => data.value!.profile)
const isCreator = computed(() => profile.value.role === 'creator')

const avatarOptions = [
  { value: '', label: 'ตัวอักษรย่อ' },
  { value: '/images/avatar-warm.svg', label: 'โทนน้ำตาล' },
  { value: '/images/avatar-cream.svg', label: 'โทนครีม' },
  { value: '/images/avatar-brass.svg', label: 'โทนทองเหลือง' },
  { value: '/images/avatar-forest.svg', label: 'โทนธรรมชาติ' },
]

const initialSkills = profile.value.specialties
  .split('•')
  .map((item) => item.trim())
  .filter(Boolean)

const form = reactive({
  displayName: profile.value.displayName,
  bio: profile.value.bio ?? '',
  avatarUrl: profile.value.avatarUrl ?? '',
  available: profile.value.available,
  startingPrice: profile.value.startingPrice,
})

const skills = ref<string[]>(initialSkills)
const skillInput = ref('')
const showAvatarPicker = ref(false)
const avatarUploading = ref(false)
const avatarUploadError = ref('')
const saving = ref(false)
const notice = ref('')
const errorMessage = ref('')

async function onPickAvatar(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0] ?? null
  avatarUploadError.value = ''

  if (!file) return

  if (!(IMAGE_UPLOAD_TYPES as readonly string[]).includes(file.type)) {
    avatarUploadError.value = 'รองรับเฉพาะไฟล์รูปภาพ PNG, JPG, WEBP หรือ GIF เท่านั้น'
    input.value = ''
    return
  }

  if (file.size > IMAGE_UPLOAD_MAX_BYTES) {
    avatarUploadError.value = 'ไฟล์รูปภาพต้องมีขนาดไม่เกิน 3 MB'
    input.value = ''
    return
  }

  avatarUploading.value = true
  notice.value = ''
  errorMessage.value = ''

  try {
    const body = new FormData()
    body.append('file', file)
    const result = await $fetch<UploadResponse>('/api/uploads', {
      method: 'POST',
      body,
    })
    form.avatarUrl = result.url
    notice.value = 'อัปโหลดรูปโปรไฟล์เรียบร้อยแล้ว กด “บันทึกโปรไฟล์” เพื่อยืนยันการเปลี่ยนแปลง'
  } catch (error) {
    avatarUploadError.value = getApiErrorMessage(error, 'อัปโหลดรูปโปรไฟล์ไม่สำเร็จ')
  } finally {
    avatarUploading.value = false
    input.value = ''
  }
}

const previewName = computed(() => form.displayName.trim() || profile.value.displayName)
const priceLabel = computed(() =>
  new Intl.NumberFormat('th-TH').format(Math.max(0, Number(form.startingPrice) || 0)),
)

function addSkill() {
  const value = skillInput.value.trim().replace(/^[-•,]+/, '').trim()
  if (!value) return
  if (skills.value.length >= 8) {
    errorMessage.value = 'เพิ่มทักษะได้สูงสุด 8 รายการ'
    return
  }
  if (skills.value.some((item) => item.toLowerCase() === value.toLowerCase())) {
    skillInput.value = ''
    return
  }
  skills.value = [...skills.value, value]
  skillInput.value = ''
  errorMessage.value = ''
}

function removeSkill(skill: string) {
  skills.value = skills.value.filter((item) => item !== skill)
}

function onSkillKeydown(event: KeyboardEvent) {
  if (event.key === 'Enter' || event.key === ',') {
    event.preventDefault()
    addSkill()
  }
}

function validate(): string | null {
  if (form.displayName.trim().length < 2) return 'กรุณากรอกชื่อที่แสดงอย่างน้อย 2 ตัวอักษร'
  if (form.bio.length > 500) return 'แนะนำตัวต้องไม่เกิน 500 ตัวอักษร'
  if (!Number.isFinite(form.startingPrice) || form.startingPrice < 0) {
    return 'ราคาเริ่มต้นต้องไม่ติดลบ'
  }
  return null
}

async function save() {
  notice.value = ''
  errorMessage.value = ''

  const validationError = validate()
  if (validationError) {
    errorMessage.value = validationError
    return
  }

  saving.value = true
  try {
    await $fetch('/api/me/profile', {
      method: 'PATCH',
      body: {
        displayName: form.displayName.trim(),
        bio: form.bio.trim(),
        avatarUrl: form.avatarUrl,
        specialties: skills.value.join(' • '),
        available: form.available,
        startingPrice: Number(form.startingPrice),
      },
    })

    if (user.value) {
      user.value = {
        ...user.value,
        displayName: form.displayName.trim(),
        bio: form.bio.trim() || null,
        avatarUrl: form.avatarUrl || null,
      }
    }

    notice.value = 'บันทึกโปรไฟล์เรียบร้อยแล้ว'
    await refreshNuxtData()
  } catch (error) {
    errorMessage.value = getApiErrorMessage(error, 'บันทึกโปรไฟล์ไม่สำเร็จ กรุณาลองใหม่อีกครั้ง')
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
    <header class="flex flex-col gap-1">
      <h1 class="font-headline text-headline-lg text-on-surface">ตั้งค่าและแก้ไขโปรไฟล์</h1>
      <p class="font-body text-body-md text-on-surface-variant">
        อัปเดตข้อมูลส่วนตัว ทักษะ และสถานะความพร้อมรับงานของคุณ
      </p>
    </header>

    <form
      class="flex flex-col gap-6 rounded-md border border-outline-variant bg-surface-container-low p-6 shadow-sm sm:p-8"
      @submit.prevent="save"
    >
      <!-- Avatar & Availability -->
      <div class="flex flex-col justify-between gap-5 border-b border-outline-variant/60 pb-6 sm:flex-row sm:items-center">
        <div class="flex flex-col gap-3">
          <div class="flex items-center gap-4">
            <UserAvatar :name="previewName" :src="form.avatarUrl || null" size="xl" />
            <button
              type="button"
              class="inline-flex items-center justify-center rounded border border-primary bg-surface-container-low px-4 py-2 font-label text-label-md text-primary transition-colors hover:bg-primary-container"
              @click="showAvatarPicker = !showAvatarPicker"
            >
              เปลี่ยนรูปโปรไฟล์
            </button>
            <label
              class="inline-flex cursor-pointer items-center gap-1.5 rounded border border-outline-variant bg-surface-container-lowest px-4 py-2 font-label text-label-md text-on-surface transition-colors hover:border-primary hover:text-primary"
              :class="avatarUploading ? 'cursor-wait opacity-60' : ''"
            >
              <span class="material-symbols-outlined text-title-md" aria-hidden="true">upload</span>
              <span>{{ avatarUploading ? 'กำลังอัปโหลด…' : 'อัปโหลดรูปใหม่' }}</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                class="sr-only"
                :disabled="avatarUploading"
                @change="onPickAvatar"
              >
            </label>
          </div>
          <p v-if="avatarUploadError" role="alert" class="font-body text-label-md text-error">
            {{ avatarUploadError }}
          </p>
          <p
            v-if="form.avatarUrl.startsWith('/api/uploads/')"
            class="font-body text-label-sm text-on-surface-variant"
          >
            กำลังใช้รูปโปรไฟล์ที่อัปโหลด — กด “บันทึกโปรไฟล์” เพื่อยืนยัน
          </p>
          <div v-if="showAvatarPicker" class="flex flex-wrap gap-2">
            <button
              v-for="option in avatarOptions"
              :key="option.value"
              type="button"
              class="flex flex-col items-center gap-1 rounded border p-2 transition-colors"
              :class="
                form.avatarUrl === option.value
                  ? 'border-2 border-primary bg-primary-container'
                  : 'border-outline-variant bg-surface-container-lowest hover:border-primary'
              "
              @click="form.avatarUrl = option.value"
            >
              <UserAvatar :name="previewName" :src="option.value || null" size="md" />
              <span class="font-label text-label-sm text-on-surface-variant">{{ option.label }}</span>
            </button>
          </div>
        </div>

        <div v-if="isCreator" class="flex items-center gap-3">
          <label for="availability" class="font-label text-label-md text-on-surface">สถานะรับงาน:</label>
          <select
            id="availability"
            v-model="form.available"
            class="rounded border border-outline-variant bg-surface-container-lowest px-3 py-2 font-body text-body-md text-on-surface focus:border-primary focus:ring-primary"
          >
            <option :value="true">พร้อมรับงาน</option>
            <option :value="false">คิวเต็มชั่วคราว</option>
          </select>
        </div>
      </div>

      <!-- Name & Specialty -->
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div class="flex flex-col gap-1.5">
          <label for="profile-name" class="font-label text-label-md text-on-surface">ชื่อที่แสดง</label>
          <input
            id="profile-name"
            v-model="form.displayName"
            type="text"
            maxlength="60"
            class="w-full rounded border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 font-body text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
          >
        </div>

        <div class="flex flex-col gap-1.5">
          <span class="font-label text-label-md text-on-surface">บัญชีผู้ใช้</span>
          <div class="rounded border border-outline-variant/60 bg-surface-container px-3.5 py-2.5 font-body text-body-md text-on-surface-variant">
            @{{ profile.username }} · {{ profile.email }}
          </div>
        </div>
      </div>

      <!-- Bio -->
      <div class="flex flex-col gap-1.5">
        <label for="profile-bio" class="font-label text-label-md text-on-surface">แนะนำตัว</label>
        <textarea
          id="profile-bio"
          v-model="form.bio"
          rows="4"
          maxlength="500"
          placeholder="เล่าประสบการณ์ สไตล์งาน และสิ่งที่คุณถนัด"
          class="w-full rounded border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-1 focus:ring-primary"
        />
        <span class="self-end font-body text-label-sm tabular-nums text-on-surface-variant">
          {{ form.bio.length }} / 500
        </span>
      </div>

      <!-- Skills (creator only) -->
      <div v-if="isCreator" class="flex flex-col gap-2">
        <span class="font-label text-label-md text-on-surface">ทักษะและความถนัด</span>
        <div class="flex flex-wrap items-center gap-2">
          <span
            v-for="skill in skills"
            :key="skill"
            class="inline-flex items-center gap-1.5 rounded bg-surface-container px-3 py-1 font-label text-label-sm text-on-surface"
          >
            {{ skill }}
            <button
              type="button"
              class="text-on-surface-variant hover:text-error"
              :aria-label="`ลบทักษะ ${skill}`"
              @click="removeSkill(skill)"
            >
              ×
            </button>
          </span>
          <button
            v-if="!skills.length"
            type="button"
            class="rounded border border-dashed border-outline px-3 py-1 font-label text-label-sm text-primary"
            @click="skillInput = ''"
          >
            + เพิ่มทักษะ
          </button>
        </div>
        <div class="flex gap-2">
          <input
            v-model="skillInput"
            type="text"
            maxlength="40"
            placeholder="พิมพ์ทักษะแล้วกด Enter เช่น ออกแบบโลโก้"
            class="w-full rounded border border-outline-variant bg-surface-container-lowest px-3.5 py-2 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-1 focus:ring-primary"
            @keydown="onSkillKeydown"
          >
          <button
            type="button"
            class="shrink-0 rounded border border-primary bg-surface-container-low px-4 py-2 font-label text-label-md text-primary transition-colors hover:bg-primary-container"
            @click="addSkill"
          >
            เพิ่ม
          </button>
        </div>
      </div>

      <!-- Starting price (creator only) -->
      <div v-if="isCreator" class="flex flex-col gap-1.5">
        <label for="starting-price" class="font-label text-label-md text-on-surface">ราคาเริ่มต้น (บาท)</label>
        <input
          id="starting-price"
          v-model.number="form.startingPrice"
          type="number"
          min="0"
          max="1000000"
          step="100"
          class="w-full rounded border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 font-body text-body-md tabular-nums text-on-surface focus:border-primary focus:ring-1 focus:ring-primary sm:max-w-xs"
        >
        <p class="font-body text-label-sm text-on-surface-variant">
          แสดงบนโปรไฟล์ครีเอเตอร์เป็น “เริ่มต้น ฿{{ priceLabel }}”
        </p>
      </div>

      <div
        v-if="notice"
        role="status"
        class="rounded-[6px] border border-accent/50 bg-accent-container px-4 py-2.5 font-body text-body-md text-on-accent-container"
      >
        {{ notice }}
      </div>
      <div
        v-if="errorMessage"
        role="alert"
        class="rounded-[6px] border border-error/40 bg-error-container px-4 py-2.5 font-body text-body-md text-on-error-container"
      >
        {{ errorMessage }}
      </div>

      <div class="flex items-center justify-end gap-3 border-t border-outline-variant/60 pt-4">
        <NuxtLink
          to="/dashboard"
          class="inline-flex items-center justify-center rounded border border-primary bg-surface-container-low px-5 py-2.5 font-label text-label-md text-primary transition-colors hover:bg-primary-container"
        >
          ยกเลิก
        </NuxtLink>
        <button
          type="submit"
          :disabled="saving"
          class="inline-flex items-center justify-center rounded bg-primary px-5 py-2.5 font-label text-label-md text-on-primary transition-colors hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-60"
        >
          {{ saving ? 'กำลังบันทึก…' : 'บันทึกโปรไฟล์' }}
        </button>
      </div>
    </form>
  </div>
</template>
