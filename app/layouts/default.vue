<script setup lang="ts">
const { user } = useAuth()
const route = useRoute()

const showVerifyBanner = computed(
  () => Boolean(user.value) && !user.value?.emailVerified && route.path !== '/dashboard/settings',
)
</script>

<template>
  <div class="flex min-h-screen flex-col bg-surface">
    <SiteHeader />
    <div
      v-if="showVerifyBanner"
      class="border-b border-accent/50 bg-accent-container/70"
    >
      <div
        class="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2.5 sm:px-6 lg:px-8"
      >
        <p class="flex items-start gap-2 font-body text-body-md text-on-accent-container">
          <span class="material-symbols-outlined mt-0.5 text-title-md" aria-hidden="true">
            mark_email_unread
          </span>
          <span>อีเมลของคุณยังไม่ได้รับการยืนยัน กรุณายืนยันเพื่อความปลอดภัยของบัญชี</span>
        </p>
        <NuxtLink
          to="/dashboard/settings"
          class="inline-flex shrink-0 items-center gap-1 rounded-[6px] border border-primary bg-surface-container-lowest px-4 py-1.5 font-label text-label-md text-primary transition-colors hover:bg-primary-container"
        >
          <span>ไปยืนยันอีเมล</span>
          <span class="material-symbols-outlined text-title-md" aria-hidden="true">arrow_forward</span>
        </NuxtLink>
      </div>
    </div>
    <main class="flex-1">
      <slot />
    </main>
    <SiteFooter />
  </div>
</template>
