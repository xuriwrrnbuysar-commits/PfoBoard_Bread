<script setup lang="ts">
definePageMeta({ middleware: 'auth' })

useHead({ title: 'แดชบอร์ด — PfoBoard' })

const { user, logout } = useAuth()
const loggingOut = ref(false)

const roleLabel = computed(() =>
  user.value?.role === 'client' ? 'ผู้ว่าจ้าง' : 'ครีเอเตอร์',
)

const joinedAt = computed(() => {
  if (!user.value) return ''
  return new Intl.DateTimeFormat('th-TH', { dateStyle: 'long' }).format(
    new Date(user.value.createdAt),
  )
})

const nextSteps = [
  {
    icon: 'add_photo_alternate',
    title: 'อัปโหลดผลงานชิ้นแรก',
    description: 'สร้างพอร์ตโฟลิโอที่เล่าเรื่องสไตล์งานของคุณ',
  },
  {
    icon: 'sell',
    title: 'ตั้งแพ็กเกจบริการ',
    description: 'กำหนดขอบเขตงาน ราคา และระยะเวลาส่งมอบ',
  },
  {
    icon: 'handshake',
    title: 'เปิดรับงานและคุยบรีฟ',
    description: 'รับข้อความจากผู้ว่าจ้างพร้อมระบบคุ้มครองเงินกลาง',
  },
]

async function handleLogout() {
  loggingOut.value = true
  try {
    await logout()
    await navigateTo('/login')
  } finally {
    loggingOut.value = false
  }
}
</script>

<template>
  <div v-if="user" class="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
    <section
      class="overflow-hidden rounded-md border border-outline-variant bg-surface-container-low shadow-sm"
    >
      <div class="h-24 bg-linear-to-r from-primary via-secondary to-accent" />
      <div class="flex flex-col gap-5 px-6 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div class="-mt-8 flex items-end gap-4">
          <div class="rounded-full border-4 border-surface-container-low bg-surface">
            <UserAvatar :name="user.displayName" :src="user.avatarUrl" size="xl" />
          </div>
          <div class="pb-1">
            <h1 class="font-headline text-headline-md text-on-surface">{{ user.displayName }}</h1>
            <p class="font-body text-body-md text-on-surface-variant">@{{ user.username }}</p>
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <span class="rounded-full bg-accent px-3 py-1 font-label text-label-sm text-on-accent">
            {{ roleLabel }}
          </span>
          <NuxtLink
            v-if="user.role === 'creator'"
            to="/dashboard/portfolio"
            class="inline-flex items-center gap-1.5 rounded-[6px] border border-outline-variant bg-surface-container-lowest px-3 py-1.5 font-label text-label-md text-on-surface-variant transition-colors hover:border-primary hover:text-primary"
          >
            <span class="material-symbols-outlined text-title-md" aria-hidden="true">dashboard</span>
            จัดการผลงาน
          </NuxtLink>
          <NuxtLink
            v-if="user.role === 'creator'"
            to="/dashboard/portfolio/new"
            class="inline-flex items-center gap-1.5 rounded-[6px] bg-primary px-3 py-1.5 font-label text-label-md text-on-primary transition-colors hover:bg-secondary"
          >
            <span class="material-symbols-outlined text-title-md" aria-hidden="true">add</span>
            เพิ่มผลงานและบริการ
          </NuxtLink>
          <button
            type="button"
            :disabled="loggingOut"
            class="inline-flex items-center gap-1.5 rounded-[6px] border border-outline-variant bg-surface-container-lowest px-3 py-1.5 font-label text-label-md text-on-surface-variant transition-colors hover:border-primary hover:text-primary disabled:opacity-60"
            @click="handleLogout"
          >
            <span class="material-symbols-outlined text-title-md" aria-hidden="true">logout</span>
            ออกจากระบบ
          </button>
        </div>
      </div>

      <dl class="grid grid-cols-1 gap-4 border-t border-outline-variant bg-surface-container-lowest px-6 py-4 sm:grid-cols-2">
        <div>
          <dt class="font-label text-label-sm text-on-surface-variant">อีเมล</dt>
          <dd class="font-body text-body-md text-on-surface">{{ user.email }}</dd>
        </div>
        <div>
          <dt class="font-label text-label-sm text-on-surface-variant">สมาชิกตั้งแต่</dt>
          <dd class="font-body text-body-md text-on-surface">{{ joinedAt }}</dd>
        </div>
      </dl>
    </section>

    <section class="mt-8 flex flex-col gap-4">
      <div class="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 class="font-headline text-headline-sm text-on-surface">เริ่มต้นใช้งาน PfoBoard</h2>
          <p class="font-body text-body-md text-on-surface-variant">
            ขั้นตอนถัดไปสำหรับการเปิดพื้นที่แสดงผลงานและรับงาน
          </p>
        </div>
        <span class="rounded-full bg-surface-container px-3 py-1 font-label text-label-sm text-on-surface-variant">
          เร็ว ๆ นี้
        </span>
      </div>

      <div class="grid grid-cols-1 gap-4 md:grid-cols-3">
        <article
          v-for="step in nextSteps"
          :key="step.title"
          class="flex flex-col gap-2 rounded-sm border border-dashed border-outline bg-surface-container-low p-5"
        >
          <span class="material-symbols-outlined text-headline-sm text-primary" aria-hidden="true">{{ step.icon }}</span>
          <h3 class="font-title text-title-md text-on-surface">{{ step.title }}</h3>
          <p class="font-body text-body-md text-on-surface-variant">{{ step.description }}</p>
          <span class="mt-1 inline-flex w-fit rounded-full bg-surface-container px-2.5 py-0.5 font-label text-label-sm text-on-surface-variant">
            เร็ว ๆ นี้
          </span>
        </article>
      </div>
    </section>

    <section class="mt-8 flex flex-col items-start justify-between gap-4 rounded-sm border border-outline-variant bg-surface-container-low p-5 sm:flex-row sm:items-center">
      <div class="flex items-center gap-3">
        <span class="material-symbols-outlined text-headline-sm text-primary" aria-hidden="true">verified_user</span>
        <div>
          <h2 class="font-headline text-headline-sm text-on-surface">บัญชีของคุณได้รับการปกป้องอย่างปลอดภัย</h2>
          <p class="font-body text-body-md text-on-surface-variant">
            ข้อมูลส่วนตัวและรหัสผ่านถูกเก็บอย่างปลอดภัย และคุณสามารถออกจากระบบได้ทุกอุปกรณ์เมื่อต้องการ
          </p>
        </div>
      </div>
    </section>
  </div>
</template>
