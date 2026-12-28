<script setup lang="ts">
import type {
  NotificationItem,
  NotificationsResponse,
  TransactionItem,
} from '#shared/types/notification'

definePageMeta({ middleware: 'auth' })

useHead({ title: 'การแจ้งเตือนและประวัติการชำระเงิน — PfoBoard' })

const route = useRoute()

const { data, error, refresh } = await useFetch<NotificationsResponse>('/api/me/notifications')

if (error.value || !data.value) {
  throw createError({
    statusCode: error.value?.statusCode ?? 500,
    statusMessage: 'โหลดการแจ้งเตือนไม่สำเร็จ',
    fatal: true,
  })
}

const activeTab = ref<'notifications' | 'transactions'>(
  route.query.tab === 'transactions' ? 'transactions' : 'notifications',
)

const notifications = computed(() => data.value?.notifications ?? [])
const transactions = computed(() => data.value?.transactions ?? [])
const unreadCount = computed(() => data.value?.unreadCount ?? 0)

const priceFormatter = new Intl.NumberFormat('th-TH')

const transactionStatusMeta: Record<
  TransactionItem['status'],
  { label: string; className: string }
> = {
  success: { label: 'สำเร็จ', className: 'bg-success-container text-on-success-container' },
  pending: { label: 'รอดำเนินการ', className: 'bg-accent-container text-on-accent-container' },
  refunded: { label: 'คืนเงินแล้ว', className: 'bg-surface-container text-on-surface-variant' },
}

function timeAgo(value: string): string {
  const diff = Date.now() - new Date(value).getTime()
  const minutes = Math.floor(diff / 60000)

  if (minutes < 1) return 'เมื่อสักครู่'
  if (minutes < 60) return `${minutes} นาทีที่แล้ว`

  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} ชั่วโมงที่แล้ว`

  const days = Math.floor(hours / 24)
  if (days === 1) return 'เมื่อวานนี้'
  if (days < 7) return `${days} วันที่แล้ว`

  return new Intl.DateTimeFormat('th-TH', { dateStyle: 'medium' }).format(new Date(value))
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat('th-TH', { dateStyle: 'medium' }).format(new Date(value))
}

const busyAll = ref(false)

async function markAllRead() {
  if (!unreadCount.value) return
  busyAll.value = true
  try {
    await $fetch('/api/me/notifications', { method: 'PATCH', body: {} })
    await refresh()
  } finally {
    busyAll.value = false
  }
}

async function openNotification(item: NotificationItem) {
  if (!item.isRead) {
    try {
      await $fetch('/api/me/notifications', { method: 'PATCH', body: { id: item.id } })
      await refresh()
    } catch {
      // ไม่บล็อกการนำทางหากอัปเดตสถานะไม่สำเร็จ
    }
  }

  if (item.link) {
    await navigateTo(item.link)
  }
}
</script>

<template>
  <div class="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
    <NuxtLink
      to="/dashboard"
      class="inline-flex items-center gap-1.5 self-start font-label text-label-md text-on-surface-variant transition-colors hover:text-primary"
    >
      <span class="material-symbols-outlined text-title-md" aria-hidden="true">arrow_back</span>
      <span>กลับไปแดชบอร์ด</span>
    </NuxtLink>

    <header class="flex flex-wrap items-center justify-between gap-3">
      <h1 class="font-headline text-headline-lg text-on-surface">
        การแจ้งเตือนและประวัติการชำระเงิน
      </h1>
      <button
        v-if="activeTab === 'notifications' && unreadCount"
        type="button"
        :disabled="busyAll"
        class="rounded border border-outline-variant bg-surface-container-low px-4 py-2 font-label text-label-md text-on-surface-variant transition-colors hover:border-primary hover:text-primary disabled:opacity-60"
        @click="markAllRead"
      >
        อ่านทั้งหมด
      </button>
    </header>

    <!-- Tabs -->
    <div class="flex items-center gap-3 border-b border-outline-variant pb-3" role="tablist">
      <button
        type="button"
        role="tab"
        :aria-selected="activeTab === 'notifications'"
        class="rounded-full px-4 py-1.5 font-label text-label-md transition-colors"
        :class="
          activeTab === 'notifications'
            ? 'bg-primary text-on-primary'
            : 'border border-outline-variant bg-surface-container-low text-on-surface hover:border-primary'
        "
        @click="activeTab = 'notifications'"
      >
        การแจ้งเตือน ({{ notifications.length }})
      </button>
      <button
        type="button"
        role="tab"
        :aria-selected="activeTab === 'transactions'"
        class="rounded-full px-4 py-1.5 font-label text-label-md transition-colors"
        :class="
          activeTab === 'transactions'
            ? 'bg-primary text-on-primary'
            : 'border border-outline-variant bg-surface-container-low text-on-surface hover:border-primary'
        "
        @click="activeTab = 'transactions'"
      >
        ประวัติการชำระเงิน
      </button>
    </div>

    <!-- Notifications -->
    <section
      v-if="activeTab === 'notifications'"
      class="divide-y divide-outline-variant/60 rounded-sm border border-outline-variant bg-surface-container-low"
    >
      <div v-if="!notifications.length" class="flex flex-col items-center gap-3 px-6 py-14 text-center">
        <span class="material-symbols-outlined text-headline-lg text-on-surface-variant" aria-hidden="true">
          notifications_off
        </span>
        <p class="font-body text-body-md text-on-surface-variant">ยังไม่มีการแจ้งเตือนในขณะนี้</p>
      </div>

      <template v-else>
        <button
          v-for="item in notifications"
          :key="item.id"
          type="button"
          class="flex w-full items-center justify-between gap-4 p-5 text-left transition-colors hover:bg-surface-container"
          @click="openNotification(item)"
        >
          <span class="flex items-center gap-3">
            <span
              class="h-2.5 w-2.5 shrink-0 rounded-full"
              :class="item.isRead ? 'bg-outline' : 'bg-accent'"
              aria-hidden="true"
            />
            <span class="flex flex-col gap-0.5">
              <span
                class="font-body text-body-md"
                :class="item.isRead ? 'text-on-surface-variant' : 'text-on-surface'"
              >
                <strong class="font-label">{{ item.title }}</strong>
                <template v-if="item.body"> — {{ item.body }}</template>
              </span>
            </span>
          </span>
          <span class="shrink-0 font-label text-label-sm text-on-surface-variant">
            {{ timeAgo(item.createdAt) }}
          </span>
        </button>
      </template>
    </section>

    <!-- Transactions -->
    <section
      v-else
      class="overflow-hidden rounded-sm border border-outline-variant bg-surface-container-low"
    >
      <div v-if="!transactions.length" class="flex flex-col items-center gap-3 px-6 py-14 text-center">
        <span class="material-symbols-outlined text-headline-lg text-on-surface-variant" aria-hidden="true">
          receipt_long
        </span>
        <p class="font-body text-body-md text-on-surface-variant">ยังไม่มีประวัติการชำระเงิน</p>
      </div>

      <div v-else class="overflow-x-auto p-6">
        <table class="w-full border-collapse text-left">
          <thead>
            <tr class="border-b border-outline-variant font-label text-label-sm text-on-surface-variant">
              <th class="pb-3 pr-4">รหัสธุรกรรม</th>
              <th class="pb-3 pr-4">รายการ</th>
              <th class="pb-3 pr-4">วันที่</th>
              <th class="pb-3 pr-4 text-right">ยอดเงิน</th>
              <th class="pb-3 text-right">สถานะ</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-outline-variant/60 font-body text-body-md">
            <tr v-for="item in transactions" :key="item.id">
              <td class="whitespace-nowrap py-3.5 pr-4 font-mono text-mono-sm text-on-surface-variant">
                {{ item.code }}
              </td>
              <td class="py-3.5 pr-4 text-on-surface">
                {{ item.label }}
                <span v-if="item.orderCode" class="block font-mono text-label-sm text-on-surface-variant">
                  #{{ item.orderCode }}
                </span>
              </td>
              <td class="whitespace-nowrap py-3.5 pr-4 tabular-nums text-on-surface-variant">
                {{ formatDate(item.createdAt) }}
              </td>
              <td class="whitespace-nowrap py-3.5 pr-4 text-right tabular-nums text-on-surface">
                ฿{{ priceFormatter.format(item.amount) }}
              </td>
              <td class="whitespace-nowrap py-3.5 text-right">
                <span
                  class="rounded-full px-2.5 py-0.5 font-label text-label-sm"
                  :class="transactionStatusMeta[item.status].className"
                >
                  {{ transactionStatusMeta[item.status].label }}
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>
