<script setup lang="ts">
import type { ForgotPasswordResponse } from '#shared/types/auth'

definePageMeta({
  layout: 'auth',
  middleware: 'guest',
})

useHead({ title: 'ลืมรหัสผ่าน — PfoBoard' })

const form = reactive({ email: '' })
const submitting = ref(false)
const sent = ref(false)
const devResetUrl = ref('')
const errorMessage = ref('')

const devResetPath = computed(() => {
  if (!devResetUrl.value) return ''
  try {
    const url = new URL(devResetUrl.value)
    return `${url.pathname}${url.search}`
  } catch {
    return ''
  }
})

function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
}

async function onSubmit() {
  errorMessage.value = ''

  const email = form.email.trim()
  if (!email) {
    errorMessage.value = 'กรุณากรอกอีเมลที่ใช้สมัคร'
    return
  }
  if (!isValidEmail(email)) {
    errorMessage.value = 'รูปแบบอีเมลไม่ถูกต้อง'
    return
  }

  submitting.value = true
  try {
    const result = await $fetch<ForgotPasswordResponse>('/api/auth/forgot-password', {
      method: 'POST',
      body: { email },
    })
    sent.value = true
    devResetUrl.value = result.devResetUrl ?? ''
  } catch (error) {
    errorMessage.value = getApiErrorMessage(
      error,
      'ส่งคำขอรีเซ็ตรหัสผ่านไม่สำเร็จ กรุณาลองใหม่อีกครั้ง',
    )
  } finally {
    submitting.value = false
  }
}

function requestAgain() {
  sent.value = false
  devResetUrl.value = ''
  errorMessage.value = ''
}
</script>

<template>
  <AuthShell>
    <template #showcase>
      <img
        src="/images/showcase-login.svg"
        alt="บรรยากาศการทำงานของครีเอเตอร์บน PfoBoard"
        class="absolute inset-0 h-full w-full object-cover"
      >
      <div class="absolute inset-0 bg-linear-to-t from-on-surface/95 via-on-surface/75 to-on-surface/35" />
      <div class="relative z-10 flex flex-col gap-3">
        <h2 class="font-headline text-headline-sm text-surface-container-lowest">
          ตั้งรหัสผ่านใหม่ได้อย่างปลอดภัย
        </h2>
        <ul class="space-y-2 font-body text-body-md text-surface-container-lowest/90">
          <li class="flex items-center gap-2">
            <span class="material-symbols-outlined shrink-0 text-title-md" aria-hidden="true">timer</span>
            <span>ลิงก์รีเซ็ตใช้ได้ภายใน 30 นาที</span>
          </li>
          <li class="flex items-center gap-2">
            <span class="material-symbols-outlined shrink-0 text-title-md" aria-hidden="true">link_off</span>
            <span>ใช้ลิงก์ได้เพียงครั้งเดียว</span>
          </li>
          <li class="flex items-center gap-2">
            <span class="material-symbols-outlined shrink-0 text-title-md" aria-hidden="true">devices</span>
            <span>ออกจากระบบทุกอุปกรณ์เมื่อเปลี่ยนรหัสผ่านสำเร็จ</span>
          </li>
        </ul>
      </div>
    </template>

    <header class="flex flex-col gap-1">
      <h1 class="font-headline text-headline-md text-on-surface">ลืมรหัสผ่าน</h1>
      <p class="font-body text-body-md text-on-surface-variant">
        กรอกอีเมลที่ใช้สมัคร ระบบจะส่งลิงก์สำหรับตั้งรหัสผ่านใหม่ให้คุณ
      </p>
    </header>

    <div
      v-if="errorMessage"
      role="alert"
      class="flex items-start gap-2 rounded-[6px] border border-error/30 bg-error-container px-3 py-2.5 text-on-error-container"
    >
      <span class="material-symbols-outlined mt-0.5 text-title-md" aria-hidden="true">error</span>
      <p class="font-body text-body-md">{{ errorMessage }}</p>
    </div>

    <section
      v-if="sent"
      class="flex flex-col gap-4 rounded-[6px] border border-outline-variant bg-surface-container-lowest p-5"
    >
      <div class="flex items-start gap-3">
        <span class="material-symbols-outlined text-headline-md text-primary" aria-hidden="true">mark_email_read</span>
        <div class="flex flex-col gap-1">
          <h2 class="font-headline text-headline-sm text-on-surface">ตรวจสอบอีเมลของคุณ</h2>
          <p class="font-body text-body-md text-on-surface-variant">
            หากอีเมลนี้มีบัญชีอยู่ ระบบได้ส่งลิงก์สำหรับตั้งรหัสผ่านใหม่ให้แล้ว
            กรุณาตรวจสอบกล่องจดหมายและโฟลเดอร์สแปม ลิงก์จะใช้ได้ภายใน 30 นาที
          </p>
        </div>
      </div>

      <div
        v-if="devResetPath"
        class="flex flex-col gap-2 rounded border border-dashed border-accent bg-accent-container/60 p-3.5"
      >
        <p class="font-label text-label-md text-on-accent-container">
          โหมดทดลอง: ยังไม่ได้ตั้งค่าอีเมลจริง
        </p>
        <p class="font-body text-label-sm text-on-accent-container/90">
          กดปุ่มด้านล่างเพื่อไปยังหน้าตั้งรหัสผ่านใหม่ได้ทันที
        </p>
        <NuxtLink
          :to="devResetPath"
          class="inline-flex items-center justify-center gap-2 self-start rounded-[6px] bg-primary px-4 py-2 font-label text-label-md text-on-primary transition-colors hover:bg-secondary"
        >
          <span class="material-symbols-outlined text-title-md" aria-hidden="true">key</span>
          <span>ตั้งรหัสผ่านใหม่ (โหมดทดลอง)</span>
        </NuxtLink>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <button
          type="button"
          class="rounded-[6px] border border-primary bg-surface-container-low px-4 py-2 font-label text-label-md text-primary transition-colors hover:bg-primary-container"
          @click="requestAgain"
        >
          ส่งลิงก์อีกครั้ง
        </button>
        <NuxtLink
          to="/login"
          class="rounded px-3 py-2 font-label text-label-md text-on-surface-variant transition-colors hover:text-primary"
        >
          กลับไปหน้าเข้าสู่ระบบ
        </NuxtLink>
      </div>
    </section>

    <form v-else class="flex flex-col gap-4" novalidate @submit.prevent="onSubmit">
      <div class="flex flex-col gap-1.5">
        <label for="forgot-email" class="font-label text-label-md text-on-surface">อีเมลที่ใช้สมัคร</label>
        <div
          class="flex items-center overflow-hidden rounded-[6px] border border-outline-variant bg-surface-container-lowest focus-within:border-primary focus-within:ring-1 focus-within:ring-primary"
        >
          <span class="flex items-center pl-3 text-on-surface-variant" aria-hidden="true">
            <span class="material-symbols-outlined text-title-md">mail</span>
          </span>
          <input
            id="forgot-email"
            v-model="form.email"
            name="email"
            type="email"
            autocomplete="email"
            autocapitalize="none"
            spellcheck="false"
            required
            placeholder="pimchanok@studio.th"
            class="w-full border-0 bg-transparent px-3 py-2.5 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-0"
          >
        </div>
      </div>

      <button
        type="submit"
        :disabled="submitting"
        class="mt-1 inline-flex w-full items-center justify-center gap-2 rounded-[6px] bg-primary px-5 py-2.5 font-label text-label-md text-on-primary shadow-sm transition-colors duration-state-change ease-state-change hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface-container-low disabled:cursor-not-allowed disabled:opacity-70"
      >
        <span
          v-if="submitting"
          class="h-4 w-4 animate-spin rounded-full border-2 border-on-primary/40 border-t-on-primary"
          aria-hidden="true"
        />
        <span>{{ submitting ? 'กำลังส่งลิงก์…' : 'ส่งลิงก์ตั้งรหัสผ่านใหม่' }}</span>
      </button>
    </form>

    <footer class="border-t border-outline-variant/60 pt-4 text-center">
      <p class="font-body text-body-md text-on-surface-variant">
        นึกออกแล้ว?
        <NuxtLink to="/login" class="font-label text-label-md text-primary transition-colors hover:text-secondary">
          กลับไปหน้าเข้าสู่ระบบ
        </NuxtLink>
      </p>
    </footer>
  </AuthShell>
</template>
