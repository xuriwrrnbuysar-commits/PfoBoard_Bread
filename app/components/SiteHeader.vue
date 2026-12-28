<script setup lang="ts">
const { user, logout } = useAuth()
const route = useRoute()

const searchTerm = ref('')
const mobileSearchOpen = ref(false)
const loggingOut = ref(false)

watch(
  () => route.query.q,
  (value) => {
    searchTerm.value = typeof value === 'string' ? value : ''
  },
  { immediate: true },
)

async function submitSearch() {
  mobileSearchOpen.value = false
  await navigateTo({
    path: '/search',
    query: searchTerm.value.trim() ? { q: searchTerm.value.trim() } : {},
  })
}

async function handleLogout() {
  loggingOut.value = true
  try {
    await logout()
    if (route.path !== '/') await navigateTo('/')
  } finally {
    loggingOut.value = false
  }
}
</script>

<template>
  <header class="sticky top-0 z-30 border-b border-outline-variant bg-surface-container-low">
    <div class="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
      <div class="flex items-center gap-8">
        <AppLogo compact />

        <nav aria-label="เมนูหลัก" class="hidden items-center gap-6 md:flex">
          <NuxtLink
            to="/#discover"
            class="border-b-2 py-1 font-label text-label-md transition-colors duration-state-change"
            :class="route.path === '/' ? 'border-secondary text-secondary' : 'border-transparent text-on-surface-variant hover:text-primary'"
          >
            ค้นพบผลงาน
          </NuxtLink>
          <NuxtLink
            to="/#categories"
            class="py-1 font-label text-label-md text-on-surface-variant transition-colors duration-state-change hover:text-primary"
          >
            หมวดหมู่
          </NuxtLink>
          <NuxtLink
            to="/#rising-creators"
            class="py-1 font-label text-label-md text-on-surface-variant transition-colors duration-state-change hover:text-primary"
          >
            ครีเอเตอร์มาแรง
          </NuxtLink>
          <NuxtLink
            to="/about"
            class="py-1 font-label text-label-md transition-colors duration-state-change"
            :class="route.path === '/about' ? 'text-primary' : 'text-on-surface-variant hover:text-primary'"
          >
            เกี่ยวกับเรา
          </NuxtLink>
        </nav>
      </div>

      <div class="flex items-center gap-2 sm:gap-3">
        <form
          role="search"
          class="hidden w-60 items-center overflow-hidden rounded-[6px] border border-outline-variant bg-surface-container-lowest lg:flex"
          @submit.prevent="submitSearch"
        >
          <span class="flex items-center pl-3 text-on-surface-variant" aria-hidden="true">
            <span class="material-symbols-outlined text-title-md">search</span>
          </span>
          <input
            v-model="searchTerm"
            type="search"
            aria-label="ค้นหาผลงานหรือครีเอเตอร์"
            placeholder="ค้นหาผลงาน / ครีเอเตอร์"
            class="w-full border-0 bg-transparent px-2.5 py-1.5 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-0"
          >
        </form>

        <button
          type="button"
          class="flex h-9 w-9 items-center justify-center rounded-[6px] text-on-surface-variant transition-colors hover:bg-surface-container hover:text-primary lg:hidden"
          :aria-expanded="mobileSearchOpen"
          aria-controls="mobile-search"
          aria-label="เปิดค้นหา"
          @click="mobileSearchOpen = !mobileSearchOpen"
        >
          <span class="material-symbols-outlined text-title-md">search</span>
        </button>

        <template v-if="user">
          <NuxtLink
            to="/dashboard"
            class="flex items-center gap-2 rounded-[6px] px-1 py-1 transition-colors hover:bg-surface-container"
          >
            <UserAvatar :name="user.displayName" :src="user.avatarUrl" size="sm" />
            <span class="hidden max-w-[10rem] truncate font-label text-label-md text-on-surface sm:block">
              {{ user.displayName }}
            </span>
          </NuxtLink>
          <button
            type="button"
            class="flex h-9 w-9 items-center justify-center rounded-[6px] text-on-surface-variant transition-colors hover:bg-surface-container hover:text-primary disabled:opacity-50"
            :disabled="loggingOut"
            aria-label="ออกจากระบบ"
            title="ออกจากระบบ"
            @click="handleLogout"
          >
            <span class="material-symbols-outlined text-title-md">logout</span>
          </button>
        </template>

        <template v-else>
          <NuxtLink
            to="/login"
            class="hidden items-center justify-center rounded-[6px] border border-primary bg-surface-container-low px-5 py-2.5 font-label text-label-md text-primary transition-colors duration-state-change hover:bg-primary-container sm:inline-flex"
          >
            เข้าสู่ระบบ
          </NuxtLink>
          <NuxtLink
            to="/register"
            class="inline-flex items-center justify-center rounded-[6px] bg-primary px-5 py-2.5 font-label text-label-md text-on-primary shadow-sm transition-colors duration-state-change hover:bg-secondary"
          >
            สมัครสมาชิก
          </NuxtLink>
        </template>
      </div>
    </div>

    <div v-if="mobileSearchOpen" id="mobile-search" class="border-t border-outline-variant px-4 pb-3 pt-2 sm:px-6 lg:hidden">
      <form
        role="search"
        class="flex items-center overflow-hidden rounded-[6px] border border-outline-variant bg-surface-container-lowest"
        @submit.prevent="submitSearch"
      >
        <span class="flex items-center pl-3 text-on-surface-variant" aria-hidden="true">
          <span class="material-symbols-outlined text-title-md">search</span>
        </span>
        <input
          v-model="searchTerm"
          type="search"
          aria-label="ค้นหาผลงานหรือครีเอเตอร์"
          placeholder="ค้นหาผลงาน / ครีเอเตอร์"
          class="w-full border-0 bg-transparent px-2.5 py-2 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-0"
        >
      </form>
    </div>
  </header>
</template>
