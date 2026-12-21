<script setup lang="ts">
import type { ResetPasswordResponse } from '#shared/types/auth'

definePageMeta({
  layout: 'auth',
  middleware: 'guest',
})

useHead({ title: 'ตั้งรหัสผ่านใหม่ — PfoBoard' })

const route = useRoute()
const token = computed(() => (typeof route.query.token === 'string' ? route.query.token.trim() : ''))
const hasToken = computed(() => token.value.length >= 20)

const form = reactive({
  password: '',
  confirmPassword: '',
})

const showPassword = ref(false)
const submitting = ref(false)
const done = ref(false)
const errorMessage = ref('')

function validate(): string | null {
  if (form.password.length < 8) {
    return 'รหัสผ่านใหม่ต้องมีอย่างน้อย 8 ตัวอักษร'
  }
  if (form.password !== form.confirmPassword) {
    return 'รหัสผ่านยืนยันไม่ตรงกัน'
  }
  return null
}

async function onSubmit() {
  errorMessage.value = ''

  if (!hasToken.value) {
    errorMessage.value = 'ลิงก์รีเซ็ตรหัสผ่านไม่ถูกต้องหรือไม่ครบถ้วน'
    return
  }

  const validationError = validate()
  if (validationError) {
    errorMessage.value = validationError
    return
  }

  submitting.value = true
  try {
    await $fetch<ResetPasswordResponse>('/api/auth/reset-password', {
      method: 'POST',
      body: {
        token: token.value,
        password: form.password,
        confirmPassword: form.confirmPassword,
      },
    })
    done.value = true
  } catch (error) {
    errorMessage.value = getApiErrorMessage(
      error,
      'ตั้งรหัสผ่านใหม่ไม่สำเร็จ กรุณาลองใหม่อีกครั้ง',
    )
  } finally {
    submitting.value = false
  }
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

    <!-- Success -->
    <section
      v-if="done"
      class="flex flex-col items-center gap-4 rounded-[6px] border border-outline-variant bg-surface-container-lowest p-6 text-center"
    >
      <span class="material-symbols-outlined text-headline-lg text-success" aria-hidden="true">
        check_circle
      </span>
      <div class="flex flex-col gap-1">
        <h1 class="font-headline text-headline-md text-on-surface">ตั้งรหัสผ่านใหม่เรียบร้อยแล้ว</h1>
        <p class="font-body text-body-md text-on-surface-variant">
          เพื่อความปลอดภัย ระบบได้ออกจากระบบทุกอุปกรณ์แล้ว
          กรุณาเข้าสู่ระบบอีกครั้งด้วยรหัสผ่านใหม่ของคุณ
        </p>
      </div>
      <NuxtLink
        to="/login"
        class="inline-flex items-center justify-center gap-2 rounded-[6px] bg-primary px-5 py-2.5 font-label text-label-md text-on-primary shadow-sm transition-colors hover:bg-secondary"
      >
        <span class="material-symbols-outlined text-title-md" aria-hidden="true">login</span>
        <span>ไปที่หน้าเข้าสู่ระบบ</span>
      </NuxtLink>
    </section>

    <!-- Invalid link -->
    <section
      v-else-if="!hasToken"
      class="flex flex-col gap-4 rounded-[6px] border border-error/30 bg-error-container/60 p-5 text-on-error-container"
    >
      <div class="flex items-start gap-3">
        <span class="material-symbols-outlined text-headline-md" aria-hidden="true">link_off</span>
        <div class="flex flex-col gap-1">
          <h1 class="font-headline text-headline-sm text-on-surface">ลิงก์ไม่ถูกต้องหรือไม่ครบถ้วน</h1>
          <p class="font-body text-body-md text-on-surface-variant">
            ลิงก์ตั้งรหัสผ่านใหม่อาจถูกตัดขาดหรือเปิดไม่ครบ กรุณาขอลิงก์ใหม่อีกครั้ง
          </p>
        </div>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <NuxtLink
          to="/forgot-password"
          class="inline-flex items-center justify-center gap-2 rounded-[6px] bg-primary px-5 py-2.5 font-label text-label-md text-on-primary transition-colors hover:bg-secondary"
        >
          ขอลิงก์ตั้งรหัสผ่านใหม่
        </NuxtLink>
        <NuxtLink
          to="/login"
          class="rounded px-3 py-2 font-label text-label-md text-on-surface-variant transition-colors hover:text-primary"
        >
          กลับไปหน้าเข้าสู่ระบบ
        </NuxtLink>
      </div>
    </section>

    <template v-else>
      <header class="flex flex-col gap-1">
        <h1 class="font-headline text-headline-md text-on-surface">ตั้งรหัสผ่านใหม่</h1>
        <p class="font-body text-body-md text-on-surface-variant">
          ตั้งรหัสผ่านใหม่ที่มีความยาวอย่างน้อย 8 ตัวอักษร เพื่อใช้เข้าสู่ระบบครั้งถัดไป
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

      <form class="flex flex-col gap-4" novalidate @submit.prevent="onSubmit">
        <div class="flex flex-col gap-1.5">
          <label for="reset-password" class="font-label text-label-md text-on-surface">รหัสผ่านใหม่</label>
          <div
            class="flex items-center overflow-hidden rounded-[6px] border border-outline-variant bg-surface-container-lowest focus-within:border-primary focus-within:ring-1 focus-within:ring-primary"
          >
            <span class="flex items-center pl-3 text-on-surface-variant" aria-hidden="true">
              <span class="material-symbols-outlined text-title-md">lock</span>
            </span>
            <input
              id="reset-password"
              v-model="form.password"
              name="new-password"
              :type="showPassword ? 'text' : 'password'"
              autocomplete="new-password"
              required
              placeholder="อย่างน้อย 8 ตัวอักษร"
              class="w-full border-0 bg-transparent px-3 py-2.5 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-0"
            >
            <button
              type="button"
              class="flex items-center pr-3 text-on-surface-variant transition-colors hover:text-primary"
              :aria-label="showPassword ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'"
              @click="showPassword = !showPassword"
            >
              <span class="material-symbols-outlined text-title-md" aria-hidden="true">
                {{ showPassword ? 'visibility_off' : 'visibility' }}
              </span>
            </button>
          </div>
        </div>

        <div class="flex flex-col gap-1.5">
          <label for="reset-confirm" class="font-label text-label-md text-on-surface">ยืนยันรหัสผ่านใหม่</label>
          <div
            class="flex items-center overflow-hidden rounded-[6px] border border-outline-variant bg-surface-container-lowest focus-within:border-primary focus-within:ring-1 focus-within:ring-primary"
          >
            <span class="flex items-center pl-3 text-on-surface-variant" aria-hidden="true">
              <span class="material-symbols-outlined text-title-md">lock_reset</span>
            </span>
            <input
              id="reset-confirm"
              v-model="form.confirmPassword"
              name="confirm-password"
              :type="showPassword ? 'text' : 'password'"
              autocomplete="new-password"
              required
              placeholder="กรอกรหัสผ่านใหม่อีกครั้ง"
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
          <span>{{ submitting ? 'กำลังบันทึกรหัสผ่านใหม่…' : 'ตั้งรหัสผ่านใหม่' }}</span>
        </button>
      </form>

      <footer class="border-t border-outline-variant/60 pt-4 text-center">
        <p class="font-body text-body-md text-on-surface-variant">
          ลิงก์หมดอายุหรือใช้งานไม่ได้?
          <NuxtLink
            to="/forgot-password"
            class="font-label text-label-md text-primary transition-colors hover:text-secondary"
          >
            ขอลิงก์ใหม่
          </NuxtLink>
        </p>
      </footer>
    </template>
  </AuthShell>
</template>
