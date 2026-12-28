<script setup lang="ts">
import type { VerifyEmailResponse } from '#shared/types/auth'

definePageMeta({
  layout: 'auth',
})

useHead({ title: 'ยืนยันอีเมล — PfoBoard' })

const route = useRoute()
const auth = useAuth()
const token = computed(() => (typeof route.query.token === 'string' ? route.query.token.trim() : ''))

const status = ref<'loading' | 'success' | 'error'>('loading')
const errorMessage = ref('')
const verifiedEmail = ref('')

onMounted(async () => {
  if (!token.value || token.value.length < 20) {
    status.value = 'error'
    errorMessage.value = 'ลิงก์ยืนยันอีเมลไม่ถูกต้องหรือไม่ครบถ้วน กรุณาขอลิงก์ใหม่อีกครั้ง'
    return
  }

  try {
    const result = await $fetch<VerifyEmailResponse>('/api/auth/verify-email', {
      method: 'POST',
      body: { token: token.value },
    })
    verifiedEmail.value = result.email
    status.value = 'success'
    if (auth.user.value) {
      await auth.fetchSession(true)
    }
  } catch (error) {
    status.value = 'error'
    errorMessage.value = getApiErrorMessage(
      error,
      'ยืนยันอีเมลไม่สำเร็จ กรุณาขอลิงก์ใหม่อีกครั้ง',
    )
  }
})

const settingsLink = computed(() => (auth.user.value ? '/dashboard/settings' : '/login'))
const homeLink = computed(() => (auth.user.value ? '/dashboard' : '/'))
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
          บัญชีที่ยืนยันแล้วใช้งานได้อย่างมั่นใจ
        </h2>
        <ul class="space-y-2 font-body text-body-md text-surface-container-lowest/90">
          <li class="flex items-center gap-2">
            <span class="material-symbols-outlined shrink-0 text-title-md" aria-hidden="true">verified_user</span>
            <span>ยืนยันตัวตนสำหรับการรับแจ้งเตือนสำคัญ</span>
          </li>
          <li class="flex items-center gap-2">
            <span class="material-symbols-outlined shrink-0 text-title-md" aria-hidden="true">lock_reset</span>
            <span>กู้คืนรหัสผ่านได้อย่างปลอดภัยเมื่อจำเป็น</span>
          </li>
          <li class="flex items-center gap-2">
            <span class="material-symbols-outlined shrink-0 text-title-md" aria-hidden="true">mail</span>
            <span>รับข่าวสารและอัปเดตงานผ่านอีเมลของคุณ</span>
          </li>
        </ul>
      </div>
    </template>

    <!-- Loading -->
    <section
      v-if="status === 'loading'"
      class="flex flex-col items-center gap-4 rounded-[6px] border border-outline-variant bg-surface-container-lowest p-6 text-center"
    >
      <span
        class="h-8 w-8 animate-spin rounded-full border-4 border-primary/25 border-t-primary"
        aria-hidden="true"
      />
      <div class="flex flex-col gap-1">
        <h1 class="font-headline text-headline-md text-on-surface">กำลังยืนยันอีเมล…</h1>
        <p class="font-body text-body-md text-on-surface-variant">
          กรุณารอสักครู่ ระบบกำลังตรวจสอบลิงก์ยืนยันอีเมลของคุณ
        </p>
      </div>
    </section>

    <!-- Success -->
    <section
      v-else-if="status === 'success'"
      class="flex flex-col items-center gap-4 rounded-[6px] border border-outline-variant bg-surface-container-lowest p-6 text-center"
    >
      <span class="material-symbols-outlined text-headline-lg text-success" aria-hidden="true">
        check_circle
      </span>
      <div class="flex flex-col gap-1">
        <h1 class="font-headline text-headline-md text-on-surface">ยืนยันอีเมลเรียบร้อยแล้ว</h1>
        <p class="font-body text-body-md text-on-surface-variant">
          อีเมล <span class="font-label text-on-surface">{{ verifiedEmail || 'ของคุณ' }}</span>
          ได้รับการยืนยันแล้ว คุณสามารถใช้งานทุกฟีเจอร์บน PfoBoard ได้ตามปกติ
        </p>
      </div>
      <div class="flex flex-wrap items-center justify-center gap-2">
        <NuxtLink
          :to="homeLink"
          class="inline-flex items-center justify-center gap-2 rounded-[6px] bg-primary px-5 py-2.5 font-label text-label-md text-on-primary shadow-sm transition-colors hover:bg-secondary"
        >
          <span class="material-symbols-outlined text-title-md" aria-hidden="true">
            {{ auth.user.value ? 'dashboard' : 'home' }}
          </span>
          <span>{{ auth.user.value ? 'ไปที่แดชบอร์ด' : 'กลับหน้าแรก' }}</span>
        </NuxtLink>
        <NuxtLink
          v-if="!auth.user.value"
          to="/login"
          class="rounded px-3 py-2 font-label text-label-md text-on-surface-variant transition-colors hover:text-primary"
        >
          เข้าสู่ระบบ
        </NuxtLink>
      </div>
    </section>

    <!-- Error -->
    <section
      v-else
      class="flex flex-col gap-4 rounded-[6px] border border-error/30 bg-error-container/60 p-5 text-on-error-container"
    >
      <div class="flex items-start gap-3">
        <span class="material-symbols-outlined text-headline-md" aria-hidden="true">link_off</span>
        <div class="flex flex-col gap-1">
          <h1 class="font-headline text-headline-sm text-on-surface">ยืนยันอีเมลไม่สำเร็จ</h1>
          <p class="font-body text-body-md text-on-surface-variant">{{ errorMessage }}</p>
        </div>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <NuxtLink
          :to="settingsLink"
          class="inline-flex items-center justify-center gap-2 rounded-[6px] bg-primary px-5 py-2.5 font-label text-label-md text-on-primary transition-colors hover:bg-secondary"
        >
          {{ auth.user.value ? 'ไปขอลิงก์ใหม่ที่ตั้งค่าบัญชี' : 'เข้าสู่ระบบเพื่อขอลิงก์ใหม่' }}
        </NuxtLink>
        <NuxtLink
          to="/"
          class="rounded px-3 py-2 font-label text-label-md text-on-surface-variant transition-colors hover:text-primary"
        >
          กลับหน้าแรก
        </NuxtLink>
      </div>
    </section>
  </AuthShell>
</template>
