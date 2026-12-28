<script setup lang="ts">
import type { AdminOverviewResponse, AdminUserItem } from '#shared/types/admin'
import type { UserRole } from '#shared/types/auth'

definePageMeta({
  layout: 'admin',
  middleware: ['auth', 'admin'],
})

useHead({ title: 'ภาพรวมระบบผู้ดูแล — PfoBoard Admin' })

const { data, error, refresh } = await useFetch<AdminOverviewResponse>('/api/admin/overview')

if (error.value || !data.value) {
  throw createError({
    statusCode: error.value?.statusCode ?? 500,
    statusMessage: 'โหลดข้อมูลภาพรวมผู้ดูแลไม่สำเร็จ',
    fatal: true,
  })
}

const overview = computed(() => data.value!)
const stats = computed(() => overview.value.stats)
const monthly = computed(() => overview.value.monthly)
const recentUsers = computed(() => overview.value.recentUsers)

const priceFormatter = new Intl.NumberFormat('th-TH')

const chartMax = computed(() => {
  const values = monthly.value.flatMap((point) => [point.users, point.orders])
  return Math.max(1, ...values)
})

function barHeight(value: number): string {
  return `${Math.max(4, Math.round((value / chartMax.value) * 100))}%`
}

function signedPercent(value: number): string {
  const prefix = value > 0 ? '+' : ''
  return `${prefix}${value}%`
}

const roleLabels: Record<string, string> = {
  creator: 'ครีเอเตอร์',
  client: 'ผู้ว่าจ้าง',
  admin: 'ผู้ดูแลระบบ',
}

const roleOptions: Array<{ value: UserRole; label: string }> = [
  { value: 'creator', label: 'ครีเอเตอร์' },
  { value: 'client', label: 'ผู้ว่าจ้าง' },
  { value: 'admin', label: 'ผู้ดูแลระบบ' },
]

const editingId = ref('')
const editingRole = ref<UserRole>('creator')
const saving = ref(false)
const notice = ref('')
const actionError = ref('')

function startEdit(user: AdminUserItem) {
  editingId.value = user.id
  editingRole.value = user.role
  notice.value = ''
  actionError.value = ''
}

function cancelEdit() {
  editingId.value = ''
}

async function saveRole(user: AdminUserItem) {
  if (saving.value) return
  saving.value = true
  actionError.value = ''
  notice.value = ''

  try {
    await $fetch(`/api/admin/users/${user.id}`, {
      method: 'PATCH',
      body: { role: editingRole.value },
    })
    notice.value = `อัปเดตบทบาทของ ${user.displayName} เป็น ${roleLabels[editingRole.value]} แล้ว`
    editingId.value = ''
    await refresh()
  } catch (err) {
    actionError.value = getApiErrorMessage(err, 'เปลี่ยนบทบาทผู้ใช้ไม่สำเร็จ')
  } finally {
    saving.value = false
  }
}

function joinedDate(value: string): string {
  return new Intl.DateTimeFormat('th-TH', { dateStyle: 'medium' }).format(new Date(value))
}
</script>

<template>
  <main id="overview" class="flex flex-1 flex-col gap-8 p-6 lg:p-8">
    <header class="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 class="font-headline text-headline-lg text-on-surface">ภาพรวมระบบผู้ดูแล</h1>
        <p class="font-body text-body-md text-on-surface-variant">
          สรุปสถิติผู้ใช้งาน คำสั่งจ้าง และรายการรอตรวจสอบ
        </p>
      </div>
      <span class="rounded-full bg-accent px-3 py-1 font-label text-label-sm text-on-accent">
        อัปเดตล่าสุดวันนี้
      </span>
    </header>

    <!-- KPI cards -->
    <section class="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
      <article class="flex flex-col gap-1 rounded-sm border border-outline-variant bg-surface-container-low p-5">
        <span class="font-label text-label-md text-on-surface-variant">ผู้ใช้งานทั้งหมด</span>
        <span class="font-headline text-headline-lg tabular-nums text-on-surface">
          {{ priceFormatter.format(stats.totalUsers) }}
        </span>
        <span
          class="font-label text-label-sm tabular-nums"
          :class="stats.monthlyUserChangePercent >= 0 ? 'text-success' : 'text-error'"
        >
          {{ signedPercent(stats.monthlyUserChangePercent) }} เดือนนี้
        </span>
      </article>

      <article class="flex flex-col gap-1 rounded-sm border border-outline-variant bg-surface-container-low p-5">
        <span class="font-label text-label-md text-on-surface-variant">คำสั่งจ้างที่กำลังทำ</span>
        <span class="font-headline text-headline-lg tabular-nums text-on-surface">
          {{ priceFormatter.format(stats.activeOrders) }}
        </span>
        <span class="font-label text-label-sm text-on-surface-variant">ปกติ</span>
      </article>

      <article class="flex flex-col gap-1 rounded-sm border border-outline-variant bg-surface-container-low p-5">
        <span class="font-label text-label-md text-on-surface-variant">ยอดธุรกรรมเดือนนี้</span>
        <span class="font-headline text-headline-lg tabular-nums text-primary">
          ฿{{ priceFormatter.format(stats.monthlyTransactionTotal) }}
        </span>
        <span
          class="font-label text-label-sm tabular-nums"
          :class="stats.monthlyTransactionChangePercent >= 0 ? 'text-success' : 'text-error'"
        >
          {{ signedPercent(stats.monthlyTransactionChangePercent) }} จากเดือนก่อน
        </span>
      </article>

      <article class="flex flex-col gap-1 rounded-sm border border-outline-variant bg-surface-container-low p-5">
        <span class="font-label text-label-md text-on-surface-variant">รายงานรอตรวจสอบ</span>
        <span class="font-headline text-headline-lg tabular-nums text-secondary">
          {{ priceFormatter.format(stats.pendingReports) }}
        </span>
        <NuxtLink
          to="/admin/reports"
          class="font-label text-label-sm text-on-surface-variant transition-colors hover:text-primary"
        >
          {{ stats.pendingReports > 0 ? 'ต้องดำเนินการ' : 'ไม่มีรายการค้าง' }}
        </NuxtLink>
      </article>
    </section>

    <!-- Monthly overview chart -->
    <section class="flex flex-col gap-5 rounded-md border border-outline-variant bg-surface-container-low p-6 shadow-sm">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h2 class="font-headline text-headline-sm text-on-surface">
          สถิติผู้ใช้ใหม่และคำสั่งจ้างรายเดือน
        </h2>
        <div class="flex items-center gap-4 font-label text-label-sm text-on-surface-variant">
          <span class="flex items-center gap-1.5">
            <span class="h-3 w-3 rounded-sm bg-primary" aria-hidden="true" />
            คำสั่งจ้างใหม่
          </span>
          <span class="flex items-center gap-1.5">
            <span class="h-3 w-3 rounded-sm bg-accent" aria-hidden="true" />
            ผู้ใช้สมัครใหม่
          </span>
        </div>
      </div>

      <div
        class="flex h-48 items-end justify-between gap-3 border-b border-outline-variant/60 px-2 pb-2 pt-4 sm:gap-6"
        role="img"
        aria-label="กราฟแท่งเปรียบเทียบจำนวนคำสั่งจ้างใหม่และผู้ใช้สมัครใหม่ย้อนหลัง 6 เดือน"
      >
        <div
          v-for="point in monthly"
          :key="point.key"
          class="flex h-full flex-1 flex-col items-center justify-end gap-2"
        >
          <div class="flex h-36 w-full items-end justify-center gap-1.5">
            <div
              class="w-4 rounded-t bg-primary sm:w-6"
              :style="{ height: barHeight(point.orders) }"
              :title="`${point.orders} คำสั่งจ้าง`"
              :aria-label="`${point.label}: ${point.orders} คำสั่งจ้าง`"
            />
            <div
              class="w-4 rounded-t bg-accent sm:w-6"
              :style="{ height: barHeight(point.users) }"
              :title="`${point.users} ผู้ใช้`"
              :aria-label="`${point.label}: ${point.users} ผู้ใช้`"
            />
          </div>
          <span class="font-label text-label-sm text-on-surface-variant">{{ point.label }}</span>
        </div>
      </div>
    </section>

    <!-- Manage users table -->
    <section
      id="users"
      class="scroll-mt-6 overflow-hidden rounded-md border border-outline-variant bg-surface-container-low shadow-sm"
    >
      <header class="flex items-center justify-between gap-4 border-b border-outline-variant px-6 py-4">
        <h2 class="font-headline text-headline-sm text-on-surface">จัดการผู้ใช้งานล่าสุด</h2>
        <span class="font-body text-body-md text-on-surface-variant">
          แสดง {{ recentUsers.length }} รายการ
        </span>
      </header>

      <div class="flex flex-col gap-3 px-6 pt-4">
        <p
          v-if="notice"
          role="status"
          class="rounded-[6px] border border-success/40 bg-success-container px-4 py-2.5 font-body text-body-md text-on-success-container"
        >
          {{ notice }}
        </p>
        <p
          v-if="actionError"
          role="alert"
          class="rounded-[6px] border border-error/40 bg-error-container px-4 py-2.5 font-body text-body-md text-on-error-container"
        >
          {{ actionError }}
        </p>
      </div>

      <div class="overflow-x-auto p-6">
        <table class="w-full border-collapse text-left">
          <thead>
            <tr class="border-b border-outline-variant font-label text-label-sm text-on-surface-variant">
              <th class="pb-3 pr-4">ชื่อผู้ใช้</th>
              <th class="pb-3 pr-4">บทบาท</th>
              <th class="pb-3 pr-4">สถานะ</th>
              <th class="pb-3 pr-4">สมัครเมื่อ</th>
              <th class="pb-3 text-right">การจัดการ</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-outline-variant/60 font-body text-body-md">
            <tr v-for="item in recentUsers" :key="item.id">
              <td class="py-3.5 pr-4 text-on-surface">
                <div class="flex items-center gap-3">
                  <img
                    v-if="item.avatarUrl"
                    :src="item.avatarUrl"
                    :alt="item.displayName"
                    class="h-8 w-8 shrink-0 rounded-full border border-outline-variant object-cover"
                  >
                  <span
                    v-else
                    class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-outline-variant bg-surface-container font-title text-title-md text-primary"
                  >
                    {{ item.displayName.slice(0, 1) }}
                  </span>
                  <span class="flex min-w-0 flex-col">
                    <span class="truncate font-body text-body-md text-on-surface">{{ item.displayName }}</span>
                    <span class="truncate font-body text-label-sm text-on-surface-variant">@{{ item.username }}</span>
                  </span>
                </div>
              </td>
              <td class="py-3.5 pr-4 text-on-surface-variant">{{ roleLabels[item.role] }}</td>
              <td class="py-3.5 pr-4">
                <span
                  class="rounded-full px-2.5 py-0.5 font-label text-label-sm"
                  :class="
                    item.needsReview
                      ? 'bg-error-container text-on-error-container'
                      : 'bg-success-container text-on-success-container'
                  "
                >
                  {{ item.needsReview ? 'รอตรวจสอบ' : 'ปกติ' }}
                </span>
              </td>
              <td class="py-3.5 pr-4 font-body text-label-md tabular-nums text-on-surface-variant">
                {{ joinedDate(item.joinedAt) }}
              </td>
              <td class="py-3.5 text-right">
                <div v-if="editingId === item.id" class="flex flex-wrap items-center justify-end gap-2">
                  <select
                    v-model="editingRole"
                    :aria-label="`เลือกบทบาทของ ${item.displayName}`"
                    class="rounded border border-outline-variant bg-surface-container-lowest px-2.5 py-1.5 font-body text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
                  >
                    <option v-for="option in roleOptions" :key="option.value" :value="option.value">
                      {{ option.label }}
                    </option>
                  </select>
                  <button
                    type="button"
                    :disabled="saving"
                    class="font-label text-label-md text-primary hover:text-secondary disabled:opacity-60"
                    @click="saveRole(item)"
                  >
                    {{ saving ? 'กำลังบันทึก…' : 'บันทึก' }}
                  </button>
                  <button
                    type="button"
                    class="font-label text-label-md text-on-surface-variant hover:text-on-surface"
                    @click="cancelEdit"
                  >
                    ยกเลิก
                  </button>
                </div>
                <div v-else class="flex flex-wrap items-center justify-end gap-3">
                  <NuxtLink
                    v-if="item.needsReview"
                    to="/admin/reports"
                    class="font-label text-label-md text-secondary hover:text-primary"
                  >
                    ตรวจสอบ
                  </NuxtLink>
                  <button
                    type="button"
                    class="font-label text-label-md text-primary hover:text-secondary"
                    @click="startEdit(item)"
                  >
                    แก้ไข
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </main>
</template>
