<script setup lang="ts">
import { categories } from '~/data/discovery'

withDefaults(defineProps<{ minimal?: boolean }>(), { minimal: false })

const { user, logout } = useAuth()
const route = useRoute()

const searchTerm = ref('')
const loggingOut = ref(false)

watch(
  () => route.query.q,
  (value) => {
    searchTerm.value = typeof value === 'string' ? value : ''
  },
  { immediate: true },
)

const activeCategory = computed(() =>
  typeof route.query.category === 'string' ? route.query.category : 'all',
)

const authAction = computed(() =>
  route.path === '/login'
    ? { to: '/register', label: 'สมัครสมาชิก' }
    : { to: '/login', label: 'เข้าสู่ระบบ' },
)

function categoryLink(id: string) {
  const query: Record<string, string> = {}
  if (id !== 'all') query.category = id
  if (searchTerm.value.trim()) query.q = searchTerm.value.trim()
  return { path: '/', query }
}

async function submitSearch() {
  const query: Record<string, string> = {}
  if (searchTerm.value.trim()) query.q = searchTerm.value.trim()
  if (activeCategory.value !== 'all') query.category = activeCategory.value
  await navigateTo({ path: '/', query })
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
  <header class="sticky top-0 z-30 border-b border-outline-variant bg-surface-container-lowest">
    <div class="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
      <div class="flex items-center gap-6">
        <AppLogo />

        <form
          v-if="!minimal"
          role="search"
          class="hidden w-80 items-center gap-2 rounded-[6px] border border-outline-variant bg-surface-container-low px-3 py-1.5 md:flex lg:w-96"
          @submit.prevent="submitSearch"
        >
          <span class="material-symbols-outlined text-title-md text-on-surface-variant" aria-hidden="true">
            search
          </span>
          <input
            v-model="searchTerm"
            type="search"
            aria-label="ค้นหาบริการ"
            placeholder="ค้นหาบริการ เช่น ออกแบบโลโก้, ทำเว็บไซต์ Nuxt..."
            class="w-full border-0 bg-transparent p-0 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-0"
          >
        </form>
      </div>

      <nav aria-label="เมนูหลัก" class="flex items-center gap-3 sm:gap-5">
        <template v-if="minimal">
          <NuxtLink
            to="/#how-it-works"
            class="hidden font-label text-label-md text-on-surface-variant transition-colors duration-state-change hover:text-primary sm:inline-flex"
          >
            วิธีจ้างงาน
          </NuxtLink>
          <NuxtLink
            :to="authAction.to"
            class="rounded-[6px] bg-primary px-4 py-2 font-label text-label-md text-on-primary transition-colors duration-state-change hover:bg-secondary"
          >
            {{ authAction.label }}
          </NuxtLink>
        </template>

        <template v-else>
          <NuxtLink
            to="/#categories"
            class="hidden font-label text-label-md text-on-surface-variant transition-colors duration-state-change hover:text-primary lg:inline-flex"
          >
            หมวดหมู่บริการ
          </NuxtLink>
          <NuxtLink
            to="/#how-it-works"
            class="hidden font-label text-label-md text-on-surface-variant transition-colors duration-state-change hover:text-primary sm:inline-flex"
          >
            วิธีจ้างงาน
          </NuxtLink>
          <NuxtLink
            to="/register?role=creator"
            class="hidden font-label text-label-md text-primary transition-colors duration-state-change hover:underline sm:inline-flex"
          >
            สมัครเป็นฟรีแลนซ์
          </NuxtLink>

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
          <NuxtLink
            v-else
            to="/login"
            class="rounded-[6px] bg-primary px-4 py-2 font-label text-label-md text-on-primary transition-colors duration-state-change hover:bg-secondary"
          >
            เข้าสู่ระบบ
          </NuxtLink>
        </template>
      </nav>
    </div>

    <div v-if="!minimal" class="hidden border-t border-outline-variant bg-surface-container-lowest md:block">
      <div class="mx-auto flex h-11 max-w-7xl items-center gap-6 overflow-x-auto px-6">
        <NuxtLink
          v-for="category in categories"
          :key="category.id"
          :to="categoryLink(category.id)"
          class="shrink-0 py-2.5 transition-colors duration-state-change hover:text-primary"
          :class="
            activeCategory === category.id
              ? 'border-b-2 border-primary font-label text-label-md text-primary'
              : 'font-body text-body-md text-on-surface-variant'
          "
        >
          {{ category.label }}
        </NuxtLink>
      </div>
    </div>
  </header>
</template>
