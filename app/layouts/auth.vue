<script setup lang="ts">
const year = new Date().getFullYear()
</script>

<template>
  <div class="flex min-h-screen flex-col bg-surface">
    <main class="flex flex-1 flex-col items-center justify-center px-4 py-10 sm:px-6 sm:py-12">
      <AppLogo class="mb-8" />

      <slot />

      <p class="mt-8 text-center font-body text-body-md text-on-surface-variant">
        © {{ year }} PfoBoard · พื้นที่สร้างสรรค์ของครีเอเตอร์ไทย
      </p>
    </main>
  </div>
</template>
