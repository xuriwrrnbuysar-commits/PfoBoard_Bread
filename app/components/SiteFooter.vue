<template>
  <footer id="about" class="border-t border-outline-variant bg-surface-container-low">
    <div class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div class="flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-center">
        <div class="flex flex-col gap-1.5">
          <span class="font-headline text-headline-sm text-on-surface">PfoBoard</span>
          <p class="max-w-md font-body text-body-md text-on-surface-variant">
            พื้นที่แสดงผลงานและรับงานของครีเอเตอร์ไทย · จ้างงานอย่างปลอดภัยด้วยระบบคุ้มครองเงินกลาง
          </p>
        </div>

        <nav aria-label="ลิงก์ส่วนท้าย" class="flex flex-wrap items-center gap-6">
          <NuxtLink to="/about" class="font-label text-label-md text-on-surface-variant transition-colors hover:text-primary">
            เกี่ยวกับเรา
          </NuxtLink>
          <NuxtLink to="/about#help" class="font-label text-label-md text-on-surface-variant transition-colors hover:text-primary">
            ช่วยเหลือ
          </NuxtLink>
          <NuxtLink to="/#discover" class="font-label text-label-md text-on-surface-variant transition-colors hover:text-primary">
            ค้นพบผลงาน
          </NuxtLink>
          <NuxtLink
            :to="user ? '/dashboard' : '/login'"
            class="font-label text-label-md text-on-surface-variant transition-colors hover:text-primary"
          >
            {{ user ? 'แดชบอร์ด' : 'เข้าสู่ระบบ' }}
          </NuxtLink>
        </nav>
      </div>

      <div class="mt-6 flex flex-col gap-2 border-t border-outline-variant/60 pt-5 sm:flex-row sm:items-center sm:justify-between">
        <p class="font-body text-label-sm text-on-surface-variant">
          © {{ year }} PfoBoard · พื้นที่สร้างสรรค์ของครีเอเตอร์ไทย
        </p>
        <p class="font-body text-label-sm text-on-surface-variant">
          ข้อกำหนดการใช้งาน · ความเป็นส่วนตัว ·
          <NuxtLink to="/about#help" class="transition-colors hover:text-primary">ช่วยเหลือ</NuxtLink>
        </p>
      </div>
    </div>
  </footer>
</template>

<script setup lang="ts">
const { user } = useAuth()
const year = new Date().getFullYear()
</script>
