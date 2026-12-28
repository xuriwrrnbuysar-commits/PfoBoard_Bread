<script setup lang="ts">
const route = useRoute()

const links = [
  { href: '/admin', label: 'ภาพรวม', icon: 'dashboard', match: 'overview' },
  { href: '/admin#users', label: 'จัดการผู้ใช้', icon: 'group', match: 'users' },
  { href: '/admin/content', label: 'จัดการหน้าเว็บ', icon: 'web', match: 'content' },
  { href: '/admin/categories', label: 'หมวดหมู่ / ทักษะ', icon: 'category', match: 'categories' },
  { href: '/admin/reports', label: 'รายงาน & บันทึกประวัติ', icon: 'history', match: 'reports' },
] as const

function isActive(match: string): boolean {
  if (match === 'users') return route.path === '/admin' && route.hash === '#users'
  if (match === 'overview') return route.path === '/admin' && route.hash !== '#users'
  if (match === 'content') return route.path === '/admin/content'
  if (match === 'categories') return route.path === '/admin/categories'
  return route.path === '/admin/reports'
}
</script>

<template>
  <div class="flex min-h-screen flex-col bg-surface text-on-surface lg:flex-row">
    <!-- Admin sidebar -->
    <aside
      class="flex w-full shrink-0 flex-col gap-6 border-b border-outline-variant bg-surface-container-low p-6 lg:min-h-screen lg:w-64 lg:border-b-0 lg:border-r"
    >
      <NuxtLink to="/admin" class="flex items-center gap-2.5" aria-label="PfoBoard Admin — ภาพรวม">
        <span
          class="flex h-8 w-8 items-center justify-center rounded bg-primary font-headline text-headline-sm text-on-primary"
          aria-hidden="true"
        >
          P
        </span>
        <span class="font-headline text-headline-sm text-on-surface">PfoBoard Admin</span>
      </NuxtLink>

      <nav aria-label="เมนูผู้ดูแลระบบ" class="flex flex-row gap-1.5 overflow-x-auto lg:flex-col">
        <NuxtLink
          v-for="link in links"
          :key="link.href"
          :to="link.href"
          class="flex shrink-0 items-center gap-2.5 rounded px-3 py-2 font-label text-label-md transition-colors"
          :class="
            isActive(link.match)
              ? 'bg-primary text-on-primary'
              : 'text-on-surface-variant hover:bg-surface-container hover:text-primary'
          "
        >
          <span class="material-symbols-outlined text-title-md" aria-hidden="true">{{ link.icon }}</span>
          <span>{{ link.label }}</span>
        </NuxtLink>
      </nav>

      <div class="mt-auto hidden flex-col gap-1 border-t border-outline-variant/60 pt-4 lg:flex">
        <NuxtLink
          to="/"
          class="flex items-center gap-2 rounded px-3 py-2 font-label text-label-md text-on-surface-variant transition-colors hover:bg-surface-container hover:text-primary"
        >
          <span class="material-symbols-outlined text-title-md" aria-hidden="true">home</span>
          <span>กลับไปหน้าเว็บ</span>
        </NuxtLink>
        <NuxtLink
          to="/dashboard"
          class="flex items-center gap-2 rounded px-3 py-2 font-label text-label-md text-on-surface-variant transition-colors hover:bg-surface-container hover:text-primary"
        >
          <span class="material-symbols-outlined text-title-md" aria-hidden="true">account_circle</span>
          <span>บัญชีของฉัน</span>
        </NuxtLink>
      </div>
    </aside>

    <slot />
  </div>
</template>
