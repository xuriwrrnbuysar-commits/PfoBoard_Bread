<script setup lang="ts">
definePageMeta({
  layout: 'auth',
  middleware: 'guest',
})

useHead({ title: 'สมัครสมาชิก — PfoBoard' })

const auth = useAuth()
const route = useRoute()

const roleOptions = [
  { value: 'creator' as const, label: 'ครีเอเตอร์', icon: 'palette' },
  { value: 'client' as const, label: 'ผู้ว่าจ้าง', icon: 'work' },
]

const form = reactive({
  role: route.query.role === 'client' ? ('client' as const) : ('creator' as const),
  username: '',
  email: '',
  password: '',
})

const showPassword = ref(false)
const submitting = ref(false)
const trialLoading = ref(false)
const errorMessage = ref('')

function validate(): string | null {
  if (!/^[a-zA-Z0-9_]{3,20}$/.test(form.username.trim())) {
    return 'ชื่อผู้ใช้ต้องเป็นภาษาอังกฤษหรือตัวเลข 3–20 ตัวอักษร (ใช้ _ ได้)'
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())) {
    return 'กรุณากรอกอีเมลให้ถูกต้อง'
  }
  if (form.password.length < 8) {
    return 'รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร'
  }
  return null
}

async function onSubmit() {
  errorMessage.value = ''

  const validationError = validate()
  if (validationError) {
    errorMessage.value = validationError
    return
  }

  submitting.value = true
  try {
    await auth.register({
      username: form.username.trim(),
      email: form.email.trim(),
      password: form.password,
      role: form.role,
    })
    await navigateTo('/')
  } catch (error) {
    errorMessage.value = getApiErrorMessage(error, 'สมัครสมาชิกไม่สำเร็จ กรุณาลองใหม่อีกครั้ง')
  } finally {
    submitting.value = false
  }
}

async function loginAsTrial() {
  errorMessage.value = ''
  trialLoading.value = true

  try {
    await auth.login({
      identifier: 'demo@pfoboard.th',
      password: 'demo1234',
      remember: true,
    })
    await navigateTo('/')
  } catch (error) {
    errorMessage.value = getApiErrorMessage(error, 'เข้าสู่ระบบด้วยบัญชีทดลองไม่สำเร็จ กรุณาลองใหม่อีกครั้ง')
  } finally {
    trialLoading.value = false
  }
}
</script>

<template>
  <AuthShell height-class="min-h-[540px]">
    <template #showcase>
      <img
        src="/images/showcase-register.svg"
        alt="ผลงานออกแบบแบรนด์และบรรจุภัณฑ์ของครีเอเตอร์บน PfoBoard"
        class="absolute inset-0 h-full w-full object-cover"
      >
      <div class="absolute inset-0 bg-linear-to-t from-on-surface/95 via-on-surface/75 to-on-surface/35" />
      <div class="relative z-10 flex flex-col gap-3">
        <h2 class="font-headline text-headline-sm text-surface-container-lowest">เริ่มต้นสร้างตัวตนบน PfoBoard</h2>
        <ul class="space-y-2 font-body text-body-md text-surface-container-lowest/90">
          <li class="flex items-center gap-2">
            <span class="material-symbols-outlined shrink-0 text-title-md text-surface-container-lowest" aria-hidden="true">check_circle</span>
            <span>อัปโหลดผลงานและตั้งแพ็กเกจบริการได้ทันที</span>
          </li>
          <li class="flex items-center gap-2">
            <span class="material-symbols-outlined shrink-0 text-title-md text-surface-container-lowest" aria-hidden="true">check_circle</span>
            <span>รับงานปลอดภัยด้วยระบบคุ้มครองเงินกลาง</span>
          </li>
          <li class="flex items-center gap-2">
            <span class="material-symbols-outlined shrink-0 text-title-md text-surface-container-lowest" aria-hidden="true">check_circle</span>
            <span>เชื่อมต่อกับผู้ว่าจ้างและสตูดิโอกว่า 1,200+ แห่ง</span>
          </li>
        </ul>
      </div>
    </template>

    <header class="flex flex-col gap-1">
      <h1 class="font-headline text-headline-md text-on-surface">สมัครสมาชิก</h1>
      <p class="font-body text-body-md text-on-surface-variant">
        สมัครฟรีใน 1 นาที เพื่อเริ่มแสดงผลงานหรือว่าจ้างครีเอเตอร์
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
      <fieldset class="flex flex-col gap-2">
        <legend class="font-label text-label-md text-on-surface">เลือกบทบาทของคุณ</legend>
        <div class="grid grid-cols-2 gap-3">
          <label
            v-for="option in roleOptions"
            :key="option.value"
            class="flex cursor-pointer items-center gap-2.5 rounded-[6px] p-3 transition-colors duration-state-change"
            :class="
              form.role === option.value
                ? 'border-2 border-primary bg-primary-container text-on-primary-container'
                : 'border border-outline-variant bg-surface-container-lowest text-on-surface hover:border-primary'
            "
          >
            <input
              v-model="form.role"
              type="radio"
              name="role"
              :value="option.value"
              class="sr-only"
            >
            <span
              class="material-symbols-outlined text-title-md"
              :class="form.role === option.value ? 'text-primary' : 'text-on-surface-variant'"
              aria-hidden="true"
            >
              {{ option.icon }}
            </span>
            <span class="font-label text-label-md">{{ option.label }}</span>
            <span
              v-if="form.role === option.value"
              class="material-symbols-outlined ml-auto text-label-md text-primary"
              aria-hidden="true"
            >
              check_circle
            </span>
          </label>
        </div>
      </fieldset>

      <div class="flex flex-col gap-1.5">
        <label for="register-username" class="font-label text-label-md text-on-surface">ชื่อผู้ใช้</label>
        <div
          class="flex items-center overflow-hidden rounded-[6px] border border-outline-variant bg-surface-container-lowest focus-within:border-primary focus-within:ring-1 focus-within:ring-primary"
        >
          <span class="flex items-center pl-3 text-on-surface-variant" aria-hidden="true">
            <span class="material-symbols-outlined text-title-md">person</span>
          </span>
          <input
            id="register-username"
            v-model="form.username"
            name="username"
            type="text"
            autocomplete="username"
            autocapitalize="none"
            spellcheck="false"
            required
            maxlength="20"
            placeholder="เช่น pimchanok_design"
            class="w-full border-0 bg-transparent px-3 py-2.5 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-0"
          >
        </div>
      </div>

      <div class="flex flex-col gap-1.5">
        <label for="register-email" class="font-label text-label-md text-on-surface">อีเมล</label>
        <div
          class="flex items-center overflow-hidden rounded-[6px] border border-outline-variant bg-surface-container-lowest focus-within:border-primary focus-within:ring-1 focus-within:ring-primary"
        >
          <span class="flex items-center pl-3 text-on-surface-variant" aria-hidden="true">
            <span class="material-symbols-outlined text-title-md">mail</span>
          </span>
          <input
            id="register-email"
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

      <div class="flex flex-col gap-1.5">
        <label for="register-password" class="font-label text-label-md text-on-surface">รหัสผ่าน</label>
        <div
          class="flex items-center overflow-hidden rounded-[6px] border border-outline-variant bg-surface-container-lowest focus-within:border-primary focus-within:ring-1 focus-within:ring-primary"
        >
          <span class="flex items-center pl-3 text-on-surface-variant" aria-hidden="true">
            <span class="material-symbols-outlined text-title-md">lock</span>
          </span>
          <input
            id="register-password"
            v-model="form.password"
            name="password"
            :type="showPassword ? 'text' : 'password'"
            autocomplete="new-password"
            required
            minlength="8"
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

      <button
        type="submit"
        :disabled="submitting"
        class="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-[6px] bg-primary px-5 py-2.5 font-label text-label-md text-on-primary shadow-sm transition-colors duration-state-change ease-state-change hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface-container-low disabled:cursor-not-allowed disabled:opacity-70"
      >
        <span
          v-if="submitting"
          class="h-4 w-4 animate-spin rounded-full border-2 border-on-primary/40 border-t-on-primary"
          aria-hidden="true"
        />
        <span>{{ submitting ? 'กำลังสร้างบัญชี…' : 'สมัครสมาชิก' }}</span>
      </button>
    </form>

    <div class="rounded-sm border border-dashed border-outline bg-surface-container-low p-4">
      <div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p class="font-label text-label-md text-on-surface">ยังไม่พร้อมสมัคร?</p>
          <p class="font-body text-label-sm text-on-surface-variant">
            เข้าไปทดลองใช้งานในมุมมองครีเอเตอร์ก่อนได้ทันที
          </p>
        </div>
        <button
          type="button"
          :disabled="trialLoading"
          class="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-[6px] border border-primary bg-surface-container-lowest px-4 py-2 font-label text-label-sm text-primary transition-colors hover:bg-primary-container disabled:cursor-not-allowed disabled:opacity-60"
          @click="loginAsTrial"
        >
          <span class="material-symbols-outlined text-title-md" aria-hidden="true">play_circle</span>
          {{ trialLoading ? 'กำลังเข้าใช้งาน…' : 'ทดลองใช้งาน' }}
        </button>
      </div>
    </div>

    <footer class="border-t border-outline-variant/60 pt-4 text-center">
      <p class="font-body text-body-md text-on-surface-variant">
        มีบัญชีอยู่แล้ว?
        <NuxtLink to="/login" class="font-label text-label-md text-primary transition-colors hover:text-secondary">
          เข้าสู่ระบบ
        </NuxtLink>
      </p>
    </footer>
  </AuthShell>
</template>
