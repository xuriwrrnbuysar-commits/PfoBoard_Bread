<script setup lang="ts">
import type { NuxtError } from '#app'

const props = defineProps<{ error: NuxtError }>()

const statusCode = computed(() => props.error?.statusCode ?? 500)
const isNotFound = computed(() => statusCode.value === 404)

const detail = computed(() => {
  const message = props.error?.statusMessage || props.error?.message
  if (!message || message === String(statusCode.value)) {
    return isNotFound.value
      ? 'ลิงก์นี้อาจถูกย้าย ถูกลบ หรือสะกดไม่ถูกต้อง'
      : 'กรุณาลองใหม่อีกครั้ง หรือกลับไปยังหน้าแรก'
  }
  return message
})

useHead({
  title: computed(() => `${statusCode.value} — PfoBoard`),
})

function goHome() {
  clearError({ redirect: '/' })
}

function goSearch() {
  clearError({ redirect: '/search' })
}
</script>

<template>
  <div class="flex min-h-screen flex-col bg-surface text-on-surface">
    <header class="border-b border-outline-variant bg-surface-container-low">
      <div class="mx-auto flex h-16 max-w-7xl items-center px-4 sm:px-6 lg:px-8">
        <NuxtLink to="/" class="flex items-center gap-2.5" aria-label="PfoBoard — หน้าแรก">
          <span
            class="flex h-9 w-9 items-center justify-center rounded-[6px] bg-primary font-headline text-title-md text-on-primary"
            aria-hidden="true"
          >
            P
          </span>
          <span class="font-headline text-headline-sm text-on-surface">PfoBoard</span>
        </NuxtLink>
      </div>
    </header>

    <main class="flex flex-1 items-center justify-center px-4 py-16">
      <div
        class="flex w-full max-w-lg flex-col items-center gap-4 rounded-md border border-outline-variant bg-surface-container-low p-8 text-center shadow-sm sm:p-10"
      >
        <span
          class="flex h-16 w-16 items-center justify-center rounded-full bg-primary-container text-primary"
          aria-hidden="true"
        >
          <span class="material-symbols-outlined text-[32px]">
            {{ isNotFound ? 'search_off' : 'error' }}
          </span>
        </span>

        <p class="font-headline text-headline-lg tabular-nums text-primary">{{ statusCode }}</p>
        <h1 class="font-headline text-headline-sm text-on-surface">
          {{ isNotFound ? 'ไม่พบหน้าที่คุณกำลังมองหา' : 'เกิดข้อผิดพลาดในการโหลดหน้า' }}
        </h1>
        <p class="font-body text-body-md text-on-surface-variant">{{ detail }}</p>

        <div class="mt-2 flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            class="inline-flex items-center justify-center rounded-[6px] bg-primary px-5 py-2.5 font-label text-label-md text-on-primary transition-colors hover:bg-secondary"
            @click="goHome"
          >
            กลับหน้าแรก
          </button>
          <button
            type="button"
            class="inline-flex items-center justify-center rounded-[6px] border border-primary bg-surface-container-low px-5 py-2.5 font-label text-label-md text-primary transition-colors hover:bg-primary-container"
            @click="goSearch"
          >
            ค้นหาผลงาน
          </button>
        </div>
      </div>
    </main>

    <footer class="border-t border-outline-variant bg-surface-container-low">
      <div class="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <span class="font-label text-label-sm text-on-surface-variant">
          PfoBoard · ตลาดฟรีแลนซ์คุณภาพสำหรับครีเอเตอร์ไทย
        </span>
        <NuxtLink to="/" class="font-label text-label-sm text-primary hover:underline">
          กลับสู่หน้าหลัก
        </NuxtLink>
      </div>
    </footer>
  </div>
</template>
