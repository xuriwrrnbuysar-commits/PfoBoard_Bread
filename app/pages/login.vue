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
  remember: true,
})

const showPassword = ref(false)
const submitting = ref(false)
const trialLoading = ref<'creator' | 'client' | ''>('')
const errorMessage = ref('')
const infoMessage = ref('')

const trialAccounts = {
  creator: { identifier: 'demo@pfoboard.th', password: 'demo1234' },
  client: { identifier: 'client@pfoboard.th', password: 'client1234' },
} as const

function safeRedirect(value: unknown): string {
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//')) return '/'
  return value
}

async function onSubmit() {
  errorMessage.value = ''
  infoMessage.value = ''

  if (!form.identifier.trim() || !form.password) {
    errorMessage.value = 'กรุณากรอกอีเมล/ชื่อผู้ใช้ และรหัสผ่านให้ครบถ้วน'
    return
  }

  submitting.value = true
  try {
    await auth.login({
      identifier: form.identifier.trim(),
      password: form.password,
      remember: form.remember,
    })
    await navigateTo(
      route.query.redirect
        ? safeRedirect(route.query.redirect)
        : auth.user.value?.role === 'admin'
          ? '/admin'
          : '/',
    )
  } catch (error) {
    errorMessage.value = getApiErrorMessage(error, 'เข้าสู่ระบบไม่สำเร็จ กรุณาลองใหม่อีกครั้ง')
  } finally {
    submitting.value = false
  }
}

async function loginAsTrial(role: 'creator' | 'client') {
  errorMessage.value = ''
  infoMessage.value = ''
  trialLoading.value = role

  try {
    await auth.login({
      ...trialAccounts[role],
      remember: true,
    })
    await navigateTo(safeRedirect(route.query.redirect))
  } catch (error) {
    errorMessage.value = getApiErrorMessage(error, 'เข้าสู่ระบบด้วยบัญชีทดลองไม่สำเร็จ กรุณาลองใหม่อีกครั้ง')
  } finally {
    trialLoading.value = ''
  }
}

function showResetNotice() {
  errorMessage.value = ''
  infoMessage.value = 'ระบบรีเซ็ตรหัสผ่านจะเปิดให้ใช้เร็ว ๆ นี้'
}
</script>

<template>
  <AuthShell>
    <template #showcase>
      <img
        src="/images/showcase-login.svg"
        alt="บรรยากาศสตูดิโอสร้างสรรค์ของครีเอเตอร์ PfoBoard"
        class="absolute inset-0 h-full w-full object-cover"
      >
      <div class="absolute inset-0 bg-linear-to-t from-on-surface/95 via-on-surface/70 to-on-surface/30" />
      <div class="relative z-10 flex flex-col gap-3">
        <p class="font-body text-body-md text-surface-container-lowest">
          “ลูกค้าเห็นสไตล์งานจริงของเราตั้งแต่หน้าแรก ทำให้คุยบรีฟและปิดดีลได้ไวขึ้นมาก”
        </p>
        <div class="flex items-center gap-2.5 pt-1">
          <UserAvatar name="พิมพ์ชนก สตูดิโอ" size="sm" />
          <div class="flex flex-col">
            <span class="font-label text-label-md text-surface-container-lowest">พิมพ์ชนก สตูดิโอ</span>
            <span class="font-label text-label-sm text-surface-container-lowest/80">นักออกแบบแบรนด์และบรรจุภัณฑ์</span>
          </div>
        </div>
      </div>
    </template>

    <header class="flex flex-col gap-1">
      <h1 class="font-headline text-headline-md text-on-surface">เข้าสู่ระบบ</h1>
      <p class="font-body text-body-md text-on-surface-variant">ยินดีต้อนรับกลับมาที่ชุมชนครีเอเตอร์ PfoBoard</p>
    </header>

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

    <form class="flex flex-col gap-4" novalidate @submit.prevent="onSubmit">
      <div class="flex flex-col gap-1.5">
        <label for="login-email" class="font-label text-label-md text-on-surface">อีเมลหรือชื่อผู้ใช้</label>
        <div
          class="flex items-center overflow-hidden rounded-[6px] border border-outline-variant bg-surface-container-lowest focus-within:border-primary focus-within:ring-1 focus-within:ring-primary"
        >
          <span class="flex items-center pl-3 text-on-surface-variant" aria-hidden="true">
            <span class="material-symbols-outlined text-title-md">mail</span>
          </span>
          <input
            id="login-email"
            v-model="form.identifier"
            name="email"
            type="text"
            autocomplete="username"
            autocapitalize="none"
            spellcheck="false"
            required
            placeholder="pimchanok@studio.th"
            class="w-full border-0 bg-transparent px-3 py-2.5 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-0"
          >
        </div>
      </div>

      <div class="flex flex-col gap-1.5">
        <div class="flex items-center justify-between">
          <label for="login-password" class="font-label text-label-md text-on-surface">รหัสผ่าน</label>
          <button
            type="button"
            class="font-label text-label-sm text-primary transition-colors hover:text-secondary"
            @click="showResetNotice"
          >
            ลืมรหัสผ่าน?
          </button>
        </div>
        <div
          class="flex items-center overflow-hidden rounded-[6px] border border-outline-variant bg-surface-container-lowest focus-within:border-primary focus-within:ring-1 focus-within:ring-primary"
        >
          <span class="flex items-center pl-3 text-on-surface-variant" aria-hidden="true">
            <span class="material-symbols-outlined text-title-md">lock</span>
          </span>
          <input
            id="login-password"
            v-model="form.password"
            name="password"
            :type="showPassword ? 'text' : 'password'"
            autocomplete="current-password"
            required
            placeholder="กรอกรหัสผ่านของคุณ"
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

      <label class="flex items-center gap-2 font-body text-body-md text-on-surface-variant">
        <input
          v-model="form.remember"
          type="checkbox"
          class="h-4 w-4 rounded-sm border-outline accent-primary focus:ring-primary"
        >
        <span>จดจำการเข้าสู่ระบบบนอุปกรณ์นี้</span>
      </label>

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
        <span>{{ submitting ? 'กำลังเข้าสู่ระบบ…' : 'เข้าสู่ระบบ' }}</span>
      </button>
    </form>

    <div class="rounded-sm border border-dashed border-outline bg-surface-container-low p-4">
      <div class="flex items-start gap-2">
        <span class="material-symbols-outlined mt-0.5 text-title-md text-primary" aria-hidden="true">play_circle</span>
        <div class="flex min-w-0 flex-1 flex-col gap-2">
          <div>
            <p class="font-label text-label-md text-on-surface">ทดลองใช้งานก่อนสมัคร</p>
            <p class="font-body text-label-sm text-on-surface-variant">
              เข้าไปดูหน้าจัดการงานในมุมมองครีเอเตอร์หรือผู้ว่าจ้างได้ทันที
            </p>
          </div>
          <div class="flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              :disabled="Boolean(trialLoading)"
              class="inline-flex flex-1 items-center justify-center gap-1.5 rounded-[6px] border border-primary bg-surface-container-lowest px-3 py-2 font-label text-label-sm text-primary transition-colors hover:bg-primary-container disabled:cursor-not-allowed disabled:opacity-60"
              @click="loginAsTrial('creator')"
            >
              <span class="material-symbols-outlined text-title-md" aria-hidden="true">palette</span>
              {{ trialLoading === 'creator' ? 'กำลังเข้าใช้งาน…' : 'ทดลองเป็นครีเอเตอร์' }}
            </button>
            <button
              type="button"
              :disabled="Boolean(trialLoading)"
              class="inline-flex flex-1 items-center justify-center gap-1.5 rounded-[6px] border border-primary bg-surface-container-lowest px-3 py-2 font-label text-label-sm text-primary transition-colors hover:bg-primary-container disabled:cursor-not-allowed disabled:opacity-60"
              @click="loginAsTrial('client')"
            >
              <span class="material-symbols-outlined text-title-md" aria-hidden="true">work</span>
              {{ trialLoading === 'client' ? 'กำลังเข้าใช้งาน…' : 'ทดลองเป็นผู้ว่าจ้าง' }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <footer class="border-t border-outline-variant/60 pt-4 text-center">
      <p class="font-body text-body-md text-on-surface-variant">
        ยังไม่มีบัญชี?
        <NuxtLink to="/register" class="font-label text-label-md text-primary transition-colors hover:text-secondary">
          สมัครสมาชิกฟรีใน 1 นาที
        </NuxtLink>
      </p>
    </footer>
  </AuthShell>
</template>
