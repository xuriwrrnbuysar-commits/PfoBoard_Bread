<script setup lang="ts">
import type { DashboardResponse, JobRequest } from '#shared/types/dashboard'

definePageMeta({ middleware: 'auth' })

useHead({ title: 'แดชบอร์ด — PfoBoard' })

const { user, logout } = useAuth()
const loggingOut = ref(false)
const busyId = ref('')
const notice = ref('')
const errorMessage = ref('')

const { data, refresh } = await useFetch<DashboardResponse>('/api/me/dashboard')

const roleLabel = computed(() => {
  if (user.value?.role === 'client') return 'ผู้ว่าจ้าง'
  if (user.value?.role === 'admin') return 'ผู้ดูแลระบบ'
  return 'ครีเอเตอร์'
})

const isCreator = computed(() => user.value?.role === 'creator')

const joinedAt = computed(() => {
  if (!user.value) return ''
  return new Intl.DateTimeFormat('th-TH', { dateStyle: 'long' }).format(
    new Date(user.value.createdAt),
  )
})

const summary = computed(
  () =>
    data.value?.summary ?? {
      newRequests: 0,
      inProgress: 0,
      publishedPortfolios: 0,
      portfolioViews: 0,
      completedJobs: 0,
      totalBudget: 0,
    },
)

const requests = computed(() => data.value?.requests ?? [])
const priceFormatter = new Intl.NumberFormat('th-TH')

const statusMeta: Record<JobRequest['status'], { label: string; className: string }> = {
  new: { label: 'คำขอใหม่', className: 'bg-accent text-on-accent' },
  accepted: { label: 'ตอบรับแล้ว', className: 'bg-primary-container text-on-primary-container' },
  in_progress: { label: 'กำลังทำ', className: 'bg-primary-container text-on-primary-container' },
  declined: { label: 'ปฏิเสธแล้ว', className: 'bg-surface-container text-on-surface' },
  completed: { label: 'เสร็จสิ้น', className: 'bg-success-container text-on-success-container' },
}

function clientStatusLabel(status: JobRequest['status']): string {
  if (status === 'new') return 'รอครีเอเตอร์ตอบรับ'
  if (status === 'declined') return 'ไม่ได้รับงาน'
  if (status === 'completed') return 'เสร็จสิ้น'
  return 'กำลังดำเนินการ'
}

async function handleLogout() {
  loggingOut.value = true
  try {
    await logout()
    await navigateTo('/login')
  } finally {
    loggingOut.value = false
  }
}

async function respond(item: JobRequest, action: 'accept' | 'decline') {
  busyId.value = item.id
  notice.value = ''
  errorMessage.value = ''

  try {
    await $fetch(`/api/job-requests/${item.id}`, {
      method: 'PATCH',
      body: { action },
    })
    await refresh()
    notice.value =
      action === 'accept'
        ? `ตอบรับงาน “${item.title}” แล้ว — เริ่มคุยรายละเอียดกับลูกค้าได้เลย`
        : `ปฏิเสธคำขอ “${item.title}” แล้ว`
  } catch (error) {
    errorMessage.value = getApiErrorMessage(error, 'ดำเนินการไม่สำเร็จ กรุณาลองใหม่อีกครั้ง')
  } finally {
    busyId.value = ''
  }
}
</script>

<template>
  <div v-if="user" class="mx-auto flex max-w-7xl flex-col gap-8 px-4 py-8 sm:px-6 lg:px-8">
    <!-- Welcome Header & Quick Actions -->
    <section class="flex flex-wrap items-center justify-between gap-4">
      <div class="flex items-center gap-4">
        <UserAvatar :name="user.displayName" :src="user.avatarUrl" size="lg" />
        <div class="flex flex-col gap-1">
          <h1 class="font-headline text-headline-lg text-on-surface">แดชบอร์ดส่วนตัว</h1>
          <p class="font-body text-body-md text-on-surface-variant">
            ภาพรวมคำขอจ้างงาน ผลงาน และความคืบหน้าโปรเจกต์ของคุณ
          </p>
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-3">
        <span class="rounded-full bg-accent px-3 py-1 font-label text-label-sm text-on-accent">
          {{ roleLabel }}
        </span>
        <template v-if="isCreator">
          <NuxtLink
            to="/dashboard/portfolio"
            class="inline-flex items-center justify-center gap-1.5 rounded border border-primary bg-surface-container-low px-4 py-2 font-label text-label-md text-primary transition-colors hover:bg-primary-container"
          >
            <span class="material-symbols-outlined text-title-md" aria-hidden="true">dashboard</span>
            <span>จัดการผลงาน</span>
          </NuxtLink>
          <NuxtLink
            to="/dashboard/portfolio/new"
            class="inline-flex items-center justify-center gap-1.5 rounded bg-primary px-4 py-2 font-label text-label-md text-on-primary transition-colors hover:bg-secondary"
          >
            <span class="material-symbols-outlined text-title-md" aria-hidden="true">add</span>
            <span>สร้างบริการใหม่</span>
          </NuxtLink>
        </template>
        <NuxtLink
          to="/dashboard/collections"
          class="inline-flex items-center gap-1.5 rounded border border-outline-variant bg-surface-container-lowest px-4 py-2 font-label text-label-md text-on-surface-variant transition-colors hover:border-primary hover:text-primary"
        >
          <span class="material-symbols-outlined text-title-md" aria-hidden="true">collections_bookmark</span>
          คอลเลกชัน
        </NuxtLink>
        <NuxtLink
          to="/dashboard/messages"
          class="inline-flex items-center gap-1.5 rounded border border-outline-variant bg-surface-container-lowest px-4 py-2 font-label text-label-md text-on-surface-variant transition-colors hover:border-primary hover:text-primary"
        >
          <span class="material-symbols-outlined text-title-md" aria-hidden="true">chat</span>
          ข้อความ
        </NuxtLink>
        <NuxtLink
          to="/dashboard/report"
          class="inline-flex items-center gap-1.5 rounded border border-outline-variant bg-surface-container-lowest px-4 py-2 font-label text-label-md text-on-surface-variant transition-colors hover:border-primary hover:text-primary"
        >
          <span class="material-symbols-outlined text-title-md" aria-hidden="true">flag</span>
          รายงานและบล็อก
        </NuxtLink>
        <NuxtLink
          to="/dashboard/notifications"
          class="inline-flex items-center gap-1.5 rounded border border-outline-variant bg-surface-container-lowest px-4 py-2 font-label text-label-md text-on-surface-variant transition-colors hover:border-primary hover:text-primary"
        >
          <span class="material-symbols-outlined text-title-md" aria-hidden="true">notifications</span>
          การแจ้งเตือน
        </NuxtLink>
        <NuxtLink
          to="/dashboard/profile"
          class="inline-flex items-center gap-1.5 rounded border border-outline-variant bg-surface-container-lowest px-4 py-2 font-label text-label-md text-on-surface-variant transition-colors hover:border-primary hover:text-primary"
        >
          <span class="material-symbols-outlined text-title-md" aria-hidden="true">manage_accounts</span>
          แก้ไขโปรไฟล์
        </NuxtLink>
        <NuxtLink
          to="/dashboard/settings"
          class="inline-flex items-center gap-1.5 rounded border border-outline-variant bg-surface-container-lowest px-4 py-2 font-label text-label-md text-on-surface-variant transition-colors hover:border-primary hover:text-primary"
        >
          <span class="material-symbols-outlined text-title-md" aria-hidden="true">settings</span>
          ตั้งค่าบัญชี
        </NuxtLink>
        <button
          type="button"
          :disabled="loggingOut"
          class="inline-flex items-center gap-1.5 rounded border border-outline-variant bg-surface-container-lowest px-4 py-2 font-label text-label-md text-on-surface-variant transition-colors hover:border-primary hover:text-primary disabled:opacity-60"
          @click="handleLogout"
        >
          <span class="material-symbols-outlined text-title-md" aria-hidden="true">logout</span>
          ออกจากระบบ
        </button>
      </div>
    </section>

    <!-- Summary Metrics -->
    <section class="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
      <template v-if="isCreator">
        <article class="flex flex-col gap-1 rounded-sm border border-outline-variant bg-surface-container-low p-5">
          <span class="font-label text-label-md text-on-surface-variant">คำขอจ้างงานใหม่</span>
          <span class="font-headline text-headline-lg tabular-nums text-primary">
            {{ summary.newRequests }}
          </span>
        </article>
        <article class="flex flex-col gap-1 rounded-sm border border-outline-variant bg-surface-container-low p-5">
          <span class="font-label text-label-md text-on-surface-variant">งานที่กำลังดำเนินการ</span>
          <span class="font-headline text-headline-lg tabular-nums text-on-surface">
            {{ summary.inProgress }}
          </span>
        </article>
        <article class="flex flex-col gap-1 rounded-sm border border-outline-variant bg-surface-container-low p-5">
          <span class="font-label text-label-md text-on-surface-variant">ผลงานที่เผยแพร่</span>
          <span class="font-headline text-headline-lg tabular-nums text-secondary">
            {{ summary.publishedPortfolios }}
          </span>
        </article>
        <article class="flex flex-col gap-1 rounded-sm border border-outline-variant bg-surface-container-low p-5">
          <span class="font-label text-label-md text-on-surface-variant">ยอดเข้าชมผลงาน</span>
          <span class="font-headline text-headline-lg tabular-nums text-on-surface">
            {{ priceFormatter.format(summary.portfolioViews) }}
          </span>
        </article>
      </template>
      <template v-else>
        <article class="flex flex-col gap-1 rounded-sm border border-outline-variant bg-surface-container-low p-5">
          <span class="font-label text-label-md text-on-surface-variant">คำขอจ้างที่ส่งไป</span>
          <span class="font-headline text-headline-lg tabular-nums text-primary">
            {{ requests.length }}
          </span>
        </article>
        <article class="flex flex-col gap-1 rounded-sm border border-outline-variant bg-surface-container-low p-5">
          <span class="font-label text-label-md text-on-surface-variant">รอครีเอเตอร์ตอบรับ</span>
          <span class="font-headline text-headline-lg tabular-nums text-secondary">
            {{ summary.newRequests }}
          </span>
        </article>
        <article class="flex flex-col gap-1 rounded-sm border border-outline-variant bg-surface-container-low p-5">
          <span class="font-label text-label-md text-on-surface-variant">งานที่กำลังดำเนินการ</span>
          <span class="font-headline text-headline-lg tabular-nums text-on-surface">
            {{ summary.inProgress }}
          </span>
        </article>
        <article class="flex flex-col gap-1 rounded-sm border border-outline-variant bg-surface-container-low p-5">
          <span class="font-label text-label-md text-on-surface-variant">งานที่เสร็จสิ้น</span>
          <span class="font-headline text-headline-lg tabular-nums text-on-surface">
            {{ summary.completedJobs }}
          </span>
        </article>
      </template>
    </section>

    <div
      v-if="notice"
      role="status"
      class="rounded-[6px] border border-accent/50 bg-accent-container px-4 py-2.5 font-body text-body-md text-on-accent-container"
    >
      {{ notice }}
    </div>
    <div
      v-if="errorMessage"
      role="alert"
      class="rounded-[6px] border border-error/40 bg-error-container px-4 py-2.5 font-body text-body-md text-on-error-container"
    >
      {{ errorMessage }}
    </div>

    <!-- Requests & Active Orders -->
    <section class="overflow-hidden rounded-sm border border-outline-variant bg-surface-container-low">
      <header class="flex items-center justify-between border-b border-outline-variant px-6 py-4">
        <h2 class="font-headline text-headline-sm text-on-surface">คำขอจ้างงานและคำสั่งจ้างล่าสุด</h2>
        <NuxtLink
          v-if="isCreator"
          to="/dashboard/portfolio?tab=services"
          class="font-label text-label-md text-primary hover:text-secondary"
        >
          ดูบริการของฉัน
        </NuxtLink>
      </header>

      <div v-if="requests.length" class="divide-y divide-outline-variant/60">
        <div
          v-for="item in requests"
          :key="item.id"
          class="flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-center"
        >
          <div class="flex flex-col gap-1">
            <div class="flex flex-wrap items-center gap-2.5">
              <h3 class="font-title text-title-md text-on-surface">
                <template v-if="item.status === 'new'">คำขอจ้าง: {{ item.title }}</template>
                <template v-else>คำสั่งจ้าง {{ item.code }}: {{ item.title }}</template>
              </h3>
              <span
                class="rounded-full px-2.5 py-0.5 font-label text-label-sm"
                :class="statusMeta[item.status].className"
              >
                {{ isCreator ? statusMeta[item.status].label : clientStatusLabel(item.status) }}
              </span>
            </div>
            <p class="font-body text-body-md tabular-nums text-on-surface-variant">
              <template v-if="item.status === 'new'">
                <template v-if="isCreator">
                  {{ item.clientName }} ({{ item.clientProject }}) • งบประมาณ
                  ฿{{ priceFormatter.format(item.budget) }} • {{ item.durationDays }} วัน
                </template>
                <template v-else>
                  {{ item.clientProject }} • งบประมาณ ฿{{ priceFormatter.format(item.budget) }} •
                  {{ item.durationDays }} วัน
                </template>
              </template>
              <template v-else-if="item.status === 'in_progress'">
                {{ item.clientName }} ({{ item.clientProject }}) • ขั้นตอนที่
                {{ item.stage }} / {{ item.totalStages }}
              </template>
              <template v-else-if="item.status === 'completed'">
                {{ item.clientName }} ({{ item.clientProject }}) • ฿{{ priceFormatter.format(item.budget) }}
              </template>
              <template v-else>
                {{ item.clientName }} ({{ item.clientProject }}) • ปฏิเสธคำขอแล้ว
              </template>
            </p>
          </div>

          <div v-if="isCreator">
            <div v-if="item.status === 'new'" class="flex shrink-0 items-center gap-3">
              <button
                type="button"
                :disabled="busyId === item.id"
                class="inline-flex items-center justify-center rounded border border-primary bg-surface-container-low px-5 py-2.5 font-label text-label-md text-primary transition-colors hover:bg-primary-container disabled:opacity-60"
                @click="respond(item, 'decline')"
              >
                ปฏิเสธ
              </button>
              <button
                type="button"
                :disabled="busyId === item.id"
                class="inline-flex items-center justify-center rounded bg-primary px-5 py-2.5 font-label text-label-md text-on-primary transition-colors hover:bg-secondary disabled:opacity-60"
                @click="respond(item, 'accept')"
              >
                ตอบรับคำขอ
              </button>
            </div>
            <div v-else class="flex shrink-0 items-center gap-3">
              <NuxtLink
                :to="`/dashboard/orders/${item.id}`"
                class="inline-flex items-center justify-center rounded border border-primary bg-surface-container-low px-5 py-2.5 font-label text-label-md text-primary transition-colors hover:bg-primary-container"
              >
                {{ item.status === 'in_progress' ? 'เข้าสู่พื้นที่ทำงาน' : 'ดูรายละเอียด' }}
              </NuxtLink>
            </div>
          </div>
          <div v-else class="flex shrink-0 items-center gap-3">
            <NuxtLink
              :to="`/dashboard/orders/${item.id}`"
              class="inline-flex items-center justify-center rounded border border-primary bg-surface-container-low px-5 py-2.5 font-label text-label-md text-primary transition-colors hover:bg-primary-container"
            >
              ดูคำสั่งจ้าง
            </NuxtLink>
          </div>
        </div>
      </div>

      <div v-else class="flex flex-col items-center gap-3 px-6 py-12 text-center">
        <span class="material-symbols-outlined text-headline-lg text-on-surface-variant" aria-hidden="true">
          mark_email_unread
        </span>
        <p class="font-body text-body-md text-on-surface-variant">
          {{ isCreator ? 'ยังไม่มีคำขอจ้างงานใหม่ในขณะนี้' : 'ยังไม่มีคำสั่งจ้างในบัญชีของคุณ' }}
        </p>
        <NuxtLink
          v-if="isCreator"
          to="/dashboard/portfolio/new"
          class="font-label text-label-md text-primary hover:text-secondary"
        >
          เตรียมผลงานและบริการให้พร้อมรับงาน →
        </NuxtLink>
        <NuxtLink
          v-else
          to="/search"
          class="font-label text-label-md text-primary hover:text-secondary"
        >
          ค้นหาครีเอเตอร์สำหรับงานของคุณ →
        </NuxtLink>
      </div>
    </section>

    <!-- Account Info -->
    <section class="grid grid-cols-1 gap-4 rounded-sm border border-outline-variant bg-surface-container-low p-5 sm:grid-cols-3">
      <div class="flex flex-col gap-0.5">
        <span class="font-label text-label-sm text-on-surface-variant">ชื่อที่แสดง</span>
        <span class="font-body text-body-md text-on-surface">{{ user.displayName }}</span>
      </div>
      <div class="flex flex-col gap-0.5">
        <span class="font-label text-label-sm text-on-surface-variant">อีเมล</span>
        <span class="font-body text-body-md text-on-surface">{{ user.email }}</span>
      </div>
      <div class="flex flex-col gap-0.5">
        <span class="font-label text-label-sm text-on-surface-variant">สมาชิกตั้งแต่</span>
        <span class="font-body text-body-md text-on-surface">{{ joinedAt }}</span>
      </div>
    </section>
  </div>
</template>
