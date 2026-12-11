<script setup lang="ts">
definePageMeta({
  layout: 'auth',
  middleware: 'guest',
})

useHead({ title: 'เข้าสู่ระบบ — PfoBoard' })

const auth = useAuth()
const route = useRoute()

const form = reactive({
  identifier: '',
  password: '',
})

const submitting = ref(false)
const errorMessage = ref('')
const infoMessage = ref('')

function safeRedirect(value: unknown): string {
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//')) return '/'
  return value
}

async function onSubmit() {
  errorMessage.value = ''
  infoMessage.value = ''

  if (!form.identifier.trim() || !form.password) {
    errorMessage.value = 'กรุณากรอกอีเมลและรหัสผ่านให้ครบถ้วน'
    return
  }

  submitting.value = true
  try {
    await auth.login({
      identifier: form.identifier.trim(),
      password: form.password,
      remember: true,
    })
    await navigateTo(safeRedirect(route.query.redirect))
  } catch (error) {
    errorMessage.value = getApiErrorMessage(error, 'เข้าสู่ระบบไม่สำเร็จ กรุณาลองใหม่อีกครั้ง')
  } finally {
    submitting.value = false
  }
}

function showResetNotice() {
  errorMessage.value = ''
  infoMessage.value = 'ระบบรีเซ็ตรหัสผ่านจะเปิดให้ใช้ในเฟสถัดไป'
}

function showGoogleNotice() {
  errorMessage.value = ''
  infoMessage.value = 'การเข้าสู่ระบบด้วย Google จะเปิดให้ใช้เร็วๆ นี้'
}
</script>

<template>
  <div class="w-full max-w-md space-y-6 rounded-md border border-outline-variant bg-surface-container-lowest p-8">
    <div class="space-y-2 text-center">
      <span
        class="mx-auto flex h-12 w-12 items-center justify-center rounded-[6px] bg-primary font-headline text-headline-sm text-on-primary"
        aria-hidden="true"
      >
        P
      </span>
      <h1 class="font-headline text-headline-lg text-on-surface">ยินดีต้อนรับกลับมา</h1>
      <p class="font-body text-body-md text-on-surface-variant">
        เข้าสู่ระบบเพื่อจัดการงานจ้าง แชท และพอร์ตโฟลิโอของคุณ
      </p>
    </div>

    <div
      v-if="errorMessage"
      role="alert"
      class="flex items-start gap-2 rounded-[6px] border border-error/30 bg-error-container px-3 py-2.5 text-on-error-container"
    >
      <span class="material-symbols-outlined mt-0.5 text-title-md" aria-hidden="true">error</span>
      <p class="font-body text-body-md">{{ errorMessage }}</p>
    </div>

    <div
      v-if="infoMessage"
      role="status"
      class="flex items-start gap-2 rounded-[6px] border border-accent/50 bg-accent-container px-3 py-2.5 text-on-accent-container"
    >
      <span class="material-symbols-outlined mt-0.5 text-title-md" aria-hidden="true">info</span>
      <p class="font-body text-body-md">{{ infoMessage }}</p>
    </div>

    <form class="space-y-4" novalidate @submit.prevent="onSubmit">
      <div class="space-y-1.5">
        <label for="login-email" class="font-label text-label-md text-on-surface">อีเมล</label>
        <input
          id="login-email"
          v-model="form.identifier"
          name="email"
          type="text"
          autocomplete="username"
          autocapitalize="none"
          spellcheck="false"
          required
          placeholder="name@example.com"
          class="w-full rounded-[6px] border border-outline-variant bg-surface-container-low px-3.5 py-2.5 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
        >
      </div>

      <div class="space-y-1.5">
        <div class="flex items-center justify-between">
          <label for="login-password" class="font-label text-label-md text-on-surface">รหัสผ่าน</label>
          <button
            type="button"
            class="font-label text-label-sm text-primary hover:underline"
            @click="showResetNotice"
          >
            ลืมรหัสผ่าน?
          </button>
        </div>
        <input
          id="login-password"
          v-model="form.password"
          name="password"
          type="password"
          autocomplete="current-password"
          required
          placeholder="••••••••"
          class="w-full rounded-[6px] border border-outline-variant bg-surface-container-low px-3.5 py-2.5 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
        >
      </div>

      <button
        type="submit"
        :disabled="submitting"
        class="inline-flex w-full items-center justify-center gap-2 rounded-[6px] bg-primary px-4 py-3 font-label text-label-md text-on-primary transition-colors duration-state-change hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-70"
      >
        <span
          v-if="submitting"
          class="h-4 w-4 animate-spin rounded-full border-2 border-on-primary/40 border-t-on-primary"
          aria-hidden="true"
        />
        <span>{{ submitting ? 'กำลังเข้าสู่ระบบ…' : 'เข้าสู่ระบบ' }}</span>
      </button>
    </form>

    <div class="relative flex items-center justify-center">
      <div class="w-full border-t border-outline-variant" />
      <span class="shrink-0 bg-surface-container-lowest px-3 font-body text-label-sm text-on-surface-variant">
        หรือเข้าสู่ระบบด้วย
      </span>
      <div class="w-full border-t border-outline-variant" />
    </div>

    <button
      type="button"
      class="flex w-full items-center justify-center gap-2 rounded-[6px] border border-outline-variant bg-surface-container-low px-3 py-2.5 font-label text-label-md text-on-surface transition-colors hover:border-primary"
      @click="showGoogleNotice"
    >
      <svg class="h-[18px] w-[18px]" viewBox="0 0 24 24" aria-hidden="true">
        <path fill="#4285F4" d="M23.5 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.46a5.52 5.52 0 0 1-2.4 3.62v3h3.87c2.27-2.09 3.57-5.17 3.57-8.86Z" />
        <path fill="#34A853" d="M12 24c3.24 0 5.96-1.07 7.95-2.91l-3.87-3c-1.08.72-2.45 1.15-4.08 1.15-3.13 0-5.78-2.11-6.73-4.96H1.28v3.09A12 12 0 0 0 12 24Z" />
        <path fill="#FBBC05" d="M5.27 14.28A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.37-2.28V6.63H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.37l3.99-3.09Z" />
        <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.43-3.43A11.97 11.97 0 0 0 12 0 12 12 0 0 0 1.28 6.63l3.99 3.09C6.22 6.87 8.87 4.75 12 4.75Z" />
      </svg>
      Google
    </button>

    <p class="text-center font-body text-body-md text-on-surface-variant">
      ยังไม่มีบัญชี?
      <NuxtLink to="/register" class="font-label text-primary hover:underline">
        สมัครสมาชิกฟรี
      </NuxtLink>
    </p>
  </div>
</template>
