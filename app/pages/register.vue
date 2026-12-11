<script setup lang="ts">
definePageMeta({
  layout: 'auth',
  middleware: 'guest',
})

useHead({ title: 'สมัครสมาชิก — PfoBoard' })

const auth = useAuth()
const route = useRoute()

const roleOptions = [
  { value: 'client' as const, label: 'ผู้ว่าจ้าง', icon: 'person_search' },
  { value: 'creator' as const, label: 'ฟรีแลนซ์', icon: 'brush' },
]

const form = reactive({
  role: route.query.role === 'creator' ? ('creator' as const) : ('client' as const),
  username: '',
  email: '',
  password: '',
  acceptTerms: true,
})

const submitting = ref(false)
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
  if (!form.acceptTerms) {
    return 'กรุณายอมรับเงื่อนไขการใช้งานและนโยบายคุ้มครองข้อมูลส่วนบุคคล (PDPA)'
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
      acceptTerms: form.acceptTerms,
    })
    await navigateTo('/')
  } catch (error) {
    errorMessage.value = getApiErrorMessage(error, 'สมัครสมาชิกไม่สำเร็จ กรุณาลองใหม่อีกครั้ง')
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div class="w-full max-w-lg space-y-6 rounded-md border border-outline-variant bg-surface-container-lowest p-8">
    <div class="space-y-1.5 text-center">
      <h1 class="font-headline text-headline-lg text-on-surface">สร้างบัญชี PfoBoard</h1>
      <p class="font-body text-body-md text-on-surface-variant">
        เลือกบทบาทเริ่มต้นเพื่อใช้งานตลาดฟรีแลนซ์คุณภาพ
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

    <div class="grid grid-cols-2 gap-3">
      <label
        v-for="option in roleOptions"
        :key="option.value"
        class="cursor-pointer space-y-1 rounded-md border p-4 transition-colors duration-state-change"
        :class="
          form.role === option.value
            ? 'border-2 border-primary bg-primary-container/40'
            : 'border-outline-variant bg-surface-container-low hover:border-primary'
        "
      >
        <div class="flex items-center justify-between">
          <span class="material-symbols-outlined text-primary" aria-hidden="true">{{ option.icon }}</span>
          <input
            v-model="form.role"
            type="radio"
            name="role"
            :value="option.value"
            class="text-primary focus:ring-primary"
          >
        </div>
        <p class="font-title text-title-md text-on-surface">{{ option.label }}</p>
      </label>
    </div>

    <form class="space-y-4" novalidate @submit.prevent="onSubmit">
      <div class="space-y-1.5">
        <label for="reg-username" class="font-label text-label-md text-on-surface">ชื่อผู้ใช้</label>
        <input
          id="reg-username"
          v-model="form.username"
          name="username"
          type="text"
          autocomplete="username"
          autocapitalize="none"
          spellcheck="false"
          required
          maxlength="20"
          placeholder="เช่น pimchanok_design"
          class="w-full rounded-[6px] border border-outline-variant bg-surface-container-low px-3.5 py-2.5 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
        >
      </div>

      <div class="space-y-1.5">
        <label for="reg-email" class="font-label text-label-md text-on-surface">อีเมล</label>
        <input
          id="reg-email"
          v-model="form.email"
          name="email"
          type="email"
          autocomplete="email"
          autocapitalize="none"
          spellcheck="false"
          required
          placeholder="name@example.com"
          class="w-full rounded-[6px] border border-outline-variant bg-surface-container-low px-3.5 py-2.5 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
        >
      </div>

      <div class="space-y-1.5">
        <label for="reg-password" class="font-label text-label-md text-on-surface">
          รหัสผ่าน (อย่างน้อย 8 ตัวอักษร)
        </label>
        <input
          id="reg-password"
          v-model="form.password"
          name="password"
          type="password"
          autocomplete="new-password"
          required
          minlength="8"
          placeholder="••••••••"
          class="w-full rounded-[6px] border border-outline-variant bg-surface-container-low px-3.5 py-2.5 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
        >
      </div>

      <label class="flex cursor-pointer items-start gap-2.5 pt-1">
        <input
          v-model="form.acceptTerms"
          type="checkbox"
          class="mt-0.5 rounded-sm border-outline text-primary focus:ring-primary"
        >
        <span class="font-body text-label-sm text-on-surface-variant">
          ยอมรับเงื่อนไขการใช้งานและนโยบายคุ้มครองข้อมูลส่วนบุคคล (PDPA) ของ PfoBoard
        </span>
      </label>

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
        <span>{{ submitting ? 'กำลังสร้างบัญชี…' : 'สมัครสมาชิกเลย' }}</span>
      </button>
    </form>

    <p class="text-center font-body text-body-md text-on-surface-variant">
      มีบัญชีอยู่แล้ว?
      <NuxtLink to="/login" class="font-label text-primary hover:underline">
        เข้าสู่ระบบ
      </NuxtLink>
    </p>
  </div>
</template>
