<template>
  <footer id="about" class="bg-on-surface text-surface-container-lowest">
    <div
      class="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-8 sm:flex-row sm:px-6"
    >
      <div class="flex items-center gap-2">
        <span class="font-headline text-headline-sm">PfoBoard</span>
        <span class="font-body text-body-md text-surface-container-high">
          · ตลาดฟรีแลนซ์คุณภาพสำหรับครีเอเตอร์ไทย
        </span>
      </div>

      <nav aria-label="ลิงก์ส่วนท้าย" class="flex items-center gap-6 font-body text-body-md text-surface-container-high">
        <NuxtLink to="/#about" class="transition-colors hover:text-surface-container-lowest">
          เงื่อนไขการใช้งาน
        </NuxtLink>
        <NuxtLink to="/#about" class="transition-colors hover:text-surface-container-lowest">
          นโยบายความเป็นส่วนตัว
        </NuxtLink>
        <NuxtLink to="/#about" class="transition-colors hover:text-surface-container-lowest">
          ศูนย์ช่วยเหลือ
        </NuxtLink>
      </nav>
    </div>
  </footer>
</template>
