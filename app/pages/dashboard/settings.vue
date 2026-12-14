<script setup lang="ts">
import type { AccountSettingsResponse } from '#shared/types/settings'

definePageMeta({ middleware: 'auth' })

useHead({ title: 'ตั้งค่าบัญชี — PfoBoard' })

const { user, logout } = useAuth()

const { data, error, refresh } = await useFetch<AccountSettingsResponse>('/api/me/settings')

if (error.value || !data.value) {
  throw createError({
    statusCode: error.value?.statusCode ?? 500,
    statusMessage: 'โหลดการตั้งค่าบัญชีไม่สำเร็จ',
    fatal: true,
  })
}

const prefs = reactive({
  notifyMessages: data.value.settings.notifyMessages,
  notifyUpdates: data.value.settings.notifyUpdates,
  notifyNews: data.value.settings.notifyNews,
})

const notice = ref('')
const errorMessage = ref('')

const savingPrefs = ref(false)
const emailOpen = ref(false)
const emailForm = reactive({ email: data.value.settings.email, password: '' })
const savingEmail = ref(false)

const passwordOpen = ref(false)
const passwordForm = reactive({ currentPassword: '', newPassword: '', confirmPassword: '' })
const savingPassword = ref(false)

const deleteOpen = ref(false)
const deleteForm = reactive({ password: '', confirmation: '' })
const deleting = ref(false)

const accountEmail = computed(() => data.value?.settings.email ?? user.value?.email ?? '')

function clearMessages() {
  notice.value = ''
  errorMessage.value = ''
}

function validatePassword(): string | null {
  if (!passwordForm.currentPassword) return 'กรุณากรอกรหัสผ่านปัจจุบัน'
  if (passwordForm.newPassword.length < 8) return 'รหัสผ่านใหม่ต้องมีอย่างน้อย 8 ตัวอักษร'
  if (passwordForm.newPassword !== passwordForm.confirmPassword) {
    return 'รหัสผ่านใหม่และยืนยันรหัสผ่านไม่ตรงกัน'
  }
  return null
}

async function savePrefs() {
  clearMessages()
  savingPrefs.value = true
  try {
    await $fetch('/api/me/settings', {
      method: 'PATCH',
      body: {
        notifyMessages: prefs.notifyMessages,
        notifyUpdates: prefs.notifyUpdates,
        notifyNews: prefs.notifyNews,
      },
    })
    notice.value = 'บันทึกการตั้งค่าการแจ้งเตือนแล้ว'
  } catch (error) {
    errorMessage.value = getApiErrorMessage(error, 'บันทึกการตั้งค่าไม่สำเร็จ')
  } finally {
    savingPrefs.value = false
  }
}

async function changeEmail() {
  clearMessages()
  savingEmail.value = true
  try {
    const result = await $fetch<{ email: string }>('/api/me/email', {
      method: 'POST',
      body: { email: emailForm.email.trim(), password: emailForm.password },
    })

    if (user.value) user.value = { ...user.value, email: result.email }
    emailForm.password = ''
    emailOpen.value = false
    await refresh()
    notice.value = 'เปลี่ยนอีเมลเรียบร้อยแล้ว'
  } catch (error) {
    errorMessage.value = getApiErrorMessage(error, 'เปลี่ยนอีเมลไม่สำเร็จ')
  } finally {
    savingEmail.value = false
  }
}

async function changePassword() {
  clearMessages()
  const validationError = validatePassword()
  if (validationError) {
    errorMessage.value = validationError
    return
  }

  savingPassword.value = true
  try {
    await $fetch('/api/me/password', {
      method: 'POST',
      body: {
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      },
    })
    passwordForm.currentPassword = ''
    passwordForm.newPassword = ''
    passwordForm.confirmPassword = ''
    passwordOpen.value = false
    notice.value = 'เปลี่ยนรหัสผ่านเรียบร้อยแล้ว'
  } catch (error) {
    errorMessage.value = getApiErrorMessage(error, 'เปลี่ยนรหัสผ่านไม่สำเร็จ')
  } finally {
    savingPassword.value = false
  }
}

async function deleteAccount() {
  clearMessages()

  if (deleteForm.confirmation.trim() !== 'ลบบัญชี') {
    errorMessage.value = 'กรุณาพิมพ์ “ลบบัญชี” เพื่อยืนยัน'
    return
  }

  deleting.value = true
  try {
    await $fetch('/api/me/account', {
      method: 'DELETE',
      body: {
        password: deleteForm.password,
        confirmation: deleteForm.confirmation.trim(),
      },
    })
    await logout()
    await navigateTo('/')
  } catch (error) {
    errorMessage.value = getApiErrorMessage(error, 'ลบบัญชีไม่สำเร็จ')
    deleting.value = false
  }
}
</script>

<template>
  <div class="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
    <header class="flex flex-col gap-1">
      <h1 class="font-headline text-headline-lg text-on-surface">ตั้งค่าบัญชี</h1>
      <p class="font-body text-body-md text-on-surface-variant">
        จัดการความปลอดภัย การแจ้งเตือน และข้อมูลบัญชีของคุณ
      </p>
    </header>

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

    <!-- Account & Security -->
    <section class="flex flex-col gap-5 rounded-md border border-outline-variant bg-surface-container-low p-6 shadow-sm">
      <h2 class="font-headline text-headline-sm text-on-surface">บัญชีและความปลอดภัย</h2>

      <div class="flex flex-col justify-between gap-3 border-b border-outline-variant/60 pb-4 sm:flex-row sm:items-center">
        <div class="flex flex-col gap-0.5">
          <span class="font-label text-label-md text-on-surface">อีเมลหลัก</span>
          <span class="font-body text-body-md text-on-surface-variant">{{ accountEmail }}</span>
        </div>
        <button
          type="button"
          class="self-start rounded border border-primary bg-surface-container-low px-5 py-2.5 font-label text-label-md text-primary transition-colors hover:bg-primary-container sm:self-center"
          @click="emailOpen = !emailOpen; clearMessages()"
        >
          เปลี่ยนอีเมล
        </button>
      </div>

      <form
        v-if="emailOpen"
        class="flex flex-col gap-3 rounded border border-outline-variant/60 bg-surface-container-lowest p-4"
        @submit.prevent="changeEmail"
      >
        <div class="flex flex-col gap-1.5">
          <label for="new-email" class="font-label text-label-md text-on-surface">อีเมลใหม่</label>
          <input
            id="new-email"
            v-model="emailForm.email"
            type="email"
            required
            class="w-full rounded border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 font-body text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
          >
        </div>
        <div class="flex flex-col gap-1.5">
          <label for="email-password" class="font-label text-label-md text-on-surface">รหัสผ่านปัจจุบัน</label>
          <input
            id="email-password"
            v-model="emailForm.password"
            type="password"
            required
            autocomplete="current-password"
            class="w-full rounded border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 font-body text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
          >
        </div>
        <div class="flex items-center justify-end gap-2">
          <button type="button" class="rounded px-4 py-2 font-label text-label-md text-on-surface-variant hover:text-primary" @click="emailOpen = false">
            ยกเลิก
          </button>
          <button
            type="submit"
            :disabled="savingEmail"
            class="rounded bg-primary px-5 py-2.5 font-label text-label-md text-on-primary transition-colors hover:bg-secondary disabled:opacity-60"
          >
            {{ savingEmail ? 'กำลังบันทึก…' : 'บันทึกอีเมล' }}
          </button>
        </div>
      </form>

      <div class="flex flex-col justify-between gap-3 border-b border-outline-variant/60 pb-4 sm:flex-row sm:items-center">
        <div class="flex flex-col gap-0.5">
          <span class="font-label text-label-md text-on-surface">รหัสผ่าน</span>
          <span class="font-body text-body-md text-on-surface-variant">
            เปลี่ยนรหัสผ่านเป็นประจำเพื่อความปลอดภัย
          </span>
        </div>
        <button
          type="button"
          class="self-start rounded border border-primary bg-surface-container-low px-5 py-2.5 font-label text-label-md text-primary transition-colors hover:bg-primary-container sm:self-center"
          @click="passwordOpen = !passwordOpen; clearMessages()"
        >
          เปลี่ยนรหัสผ่าน
        </button>
      </div>

      <form
        v-if="passwordOpen"
        class="flex flex-col gap-3 rounded border border-outline-variant/60 bg-surface-container-lowest p-4"
        @submit.prevent="changePassword"
      >
        <div class="flex flex-col gap-1.5">
          <label for="current-password" class="font-label text-label-md text-on-surface">รหัสผ่านปัจจุบัน</label>
          <input
            id="current-password"
            v-model="passwordForm.currentPassword"
            type="password"
            required
            autocomplete="current-password"
            class="w-full rounded border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 font-body text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
          >
        </div>
        <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div class="flex flex-col gap-1.5">
            <label for="new-password" class="font-label text-label-md text-on-surface">รหัสผ่านใหม่</label>
            <input
              id="new-password"
              v-model="passwordForm.newPassword"
              type="password"
              required
              minlength="8"
              autocomplete="new-password"
              class="w-full rounded border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 font-body text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
            >
          </div>
          <div class="flex flex-col gap-1.5">
            <label for="confirm-password" class="font-label text-label-md text-on-surface">ยืนยันรหัสผ่านใหม่</label>
            <input
              id="confirm-password"
              v-model="passwordForm.confirmPassword"
              type="password"
              required
              minlength="8"
              autocomplete="new-password"
              class="w-full rounded border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 font-body text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
            >
          </div>
        </div>
        <p class="font-body text-label-sm text-on-surface-variant">อย่างน้อย 8 ตัวอักษร</p>
        <div class="flex items-center justify-end gap-2">
          <button type="button" class="rounded px-4 py-2 font-label text-label-md text-on-surface-variant hover:text-primary" @click="passwordOpen = false">
            ยกเลิก
          </button>
          <button
            type="submit"
            :disabled="savingPassword"
            class="rounded bg-primary px-5 py-2.5 font-label text-label-md text-on-primary transition-colors hover:bg-secondary disabled:opacity-60"
          >
            {{ savingPassword ? 'กำลังบันทึก…' : 'บันทึกรหัสผ่าน' }}
          </button>
        </div>
      </form>
    </section>

    <!-- Notifications -->
    <section class="flex flex-col gap-4 rounded-md border border-outline-variant bg-surface-container-low p-6 shadow-sm">
      <h2 class="font-headline text-headline-sm text-on-surface">การแจ้งเตือน</h2>

      <label class="flex cursor-pointer items-center justify-between gap-4 border-b border-outline-variant/60 pb-3">
        <span class="flex flex-col gap-0.5">
          <span class="font-label text-label-md text-on-surface">ข้อความและใบเสนอราคาใหม่</span>
          <span class="font-body text-body-md text-on-surface-variant">แจ้งเตือนเมื่อมีผู้ติดต่อจ้างงานหรือตอบแชท</span>
        </span>
        <input v-model="prefs.notifyMessages" type="checkbox" class="h-5 w-5 rounded border-outline text-primary focus:ring-primary">
      </label>

      <label class="flex cursor-pointer items-center justify-between gap-4 border-b border-outline-variant/60 pb-3">
        <span class="flex flex-col gap-0.5">
          <span class="font-label text-label-md text-on-surface">อัปเดตสถานะงวดงานและการโอนเงิน</span>
          <span class="font-body text-body-md text-on-surface-variant">ส่งสรุปความคืบหน้าและใบเสร็จทางอีเมล</span>
        </span>
        <input v-model="prefs.notifyUpdates" type="checkbox" class="h-5 w-5 rounded border-outline text-primary focus:ring-primary">
      </label>

      <label class="flex cursor-pointer items-center justify-between gap-4">
        <span class="flex flex-col gap-0.5">
          <span class="font-label text-label-md text-on-surface">ข่าวสารและผลงานแนะนำรายสัปดาห์</span>
          <span class="font-body text-body-md text-on-surface-variant">รวมครีเอเตอร์มาแรง และเทรนด์งานออกแบบ</span>
        </span>
        <input v-model="prefs.notifyNews" type="checkbox" class="h-5 w-5 rounded border-outline text-primary focus:ring-primary">
      </label>

      <div class="flex justify-end border-t border-outline-variant/60 pt-3">
        <button
          type="button"
          :disabled="savingPrefs"
          class="rounded bg-primary px-5 py-2.5 font-label text-label-md text-on-primary transition-colors hover:bg-secondary disabled:opacity-60"
          @click="savePrefs"
        >
          {{ savingPrefs ? 'กำลังบันทึก…' : 'บันทึกการตั้งค่า' }}
        </button>
      </div>
    </section>

    <!-- Payment status -->
    <section class="flex flex-col gap-3 rounded-md border border-outline-variant bg-surface-container-low p-6">
      <h2 class="font-headline text-headline-sm text-on-surface">การชำระเงินและบัญชีรับเงิน</h2>
      <div class="flex items-center gap-3">
        <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded bg-surface-container text-primary">
          <span class="material-symbols-outlined text-headline-sm" aria-hidden="true">account_balance</span>
        </div>
        <p class="font-body text-body-md text-on-surface-variant">
          ยังไม่มีบัญชีรับเงิน — ระบบจะให้เพิ่มบัญชีเมื่อมีงานที่ส่งมอบสำเร็จ
        </p>
      </div>
    </section>

    <!-- Danger zone -->
    <section class="flex flex-col gap-4 rounded-md border border-error/40 bg-surface-container-low p-6">
      <div class="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div class="flex flex-col gap-0.5">
          <h2 class="font-headline text-headline-sm text-error">ปิดการใช้งานบัญชี</h2>
          <p class="font-body text-body-md text-on-surface-variant">
            ลบบัญชีและข้อมูลทั้งหมดอย่างถาวร ไม่สามารถกู้คืนได้
          </p>
        </div>
        <button
          type="button"
          class="shrink-0 self-start rounded border border-error px-5 py-2.5 font-label text-label-md text-error transition-colors hover:bg-error-container sm:self-center"
          @click="deleteOpen = !deleteOpen; clearMessages()"
        >
          ลบบัญชี
        </button>
      </div>

      <form
        v-if="deleteOpen"
        class="flex flex-col gap-3 rounded border border-error/30 bg-error-container/40 p-4"
        @submit.prevent="deleteAccount"
      >
        <div class="flex flex-col gap-1.5">
          <label for="delete-password" class="font-label text-label-md text-on-surface">รหัสผ่านปัจจุบัน</label>
          <input
            id="delete-password"
            v-model="deleteForm.password"
            type="password"
            required
            autocomplete="current-password"
            class="w-full rounded border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 font-body text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
          >
        </div>
        <div class="flex flex-col gap-1.5">
          <label for="delete-confirm" class="font-label text-label-md text-on-surface">
            พิมพ์ “ลบบัญชี” เพื่อยืนยัน
          </label>
          <input
            id="delete-confirm"
            v-model="deleteForm.confirmation"
            type="text"
            required
            class="w-full rounded border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 font-body text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
          >
        </div>
        <div class="flex items-center justify-end gap-2">
          <button type="button" class="rounded px-4 py-2 font-label text-label-md text-on-surface-variant hover:text-primary" @click="deleteOpen = false">
            ยกเลิก
          </button>
          <button
            type="submit"
            :disabled="deleting"
            class="rounded bg-error px-5 py-2.5 font-label text-label-md text-on-error transition-colors hover:opacity-90 disabled:opacity-60"
          >
            {{ deleting ? 'กำลังลบบัญชี…' : 'ยืนยันลบบัญชี' }}
          </button>
        </div>
      </form>
    </section>
  </div>
</template>
