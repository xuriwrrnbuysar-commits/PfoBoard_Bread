<script setup lang="ts">
import type { AdminReportItem, AdminReportsResponse } from '#shared/types/admin'

definePageMeta({
  layout: 'admin',
  middleware: ['auth', 'admin'],
})

useHead({ title: 'จัดการรายงานปัญหาและบันทึกประวัติ — PfoBoard Admin' })

const { data, error, refresh } = await useFetch<AdminReportsResponse>('/api/admin/reports')

if (error.value || !data.value) {
  throw createError({
    statusCode: error.value?.statusCode ?? 500,
    statusMessage: 'โหลดข้อมูลรายงานและบันทึกประวัติไม่สำเร็จ',
    fatal: true,
  })
}

const reports = computed(() => data.value?.reports ?? [])
const logs = computed(() => data.value?.logs ?? [])

const activeReports = computed(() =>
  reports.value.filter((item) => item.status === 'pending' || item.status === 'reviewing'),
)
const closedReports = computed(() =>
  reports.value.filter((item) => item.status === 'resolved' || item.status === 'dismissed'),
)

const typeLabels: Record<string, string> = {
  user: 'บัญชีผู้ใช้',
  portfolio: 'ผลงาน',
  service: 'แพ็กเกจบริการ',
  message: 'ข้อความ',
}

const statusLabels: Record<string, string> = {
  pending: 'รอตรวจสอบ',
  reviewing: 'กำลังตรวจสอบ',
  resolved: 'ดำเนินการแล้ว',
  dismissed: 'ยกคำร้อง',
}

function actionLabel(report: AdminReportItem): string {
  if (report.targetType === 'portfolio') return 'ซ่อนผลงาน'
  if (report.targetType === 'service') return 'ซ่อนแพ็กเกจ'
  return 'ยืนยันและปิดรายงาน'
}

const notice = ref('')
const actionError = ref('')
const processingId = ref('')

async function handleReport(report: AdminReportItem, action: 'hide' | 'dismiss') {
  if (processingId.value) return
  notice.value = ''
  actionError.value = ''
  processingId.value = `${report.id}-${action}`

  try {
    await $fetch(`/api/admin/reports/${report.id}`, {
      method: 'PATCH',
      body: { action },
    })
    notice.value =
      action === 'dismiss'
        ? `ยกคำร้อง #${report.code} แล้ว`
        : `ปิดรายงาน #${report.code} และบันทึกการดำเนินการแล้ว`
    await refresh()
  } catch (err) {
    actionError.value = getApiErrorMessage(err, 'ดำเนินการกับรายงานไม่สำเร็จ')
  } finally {
    processingId.value = ''
  }
}

function formatDateTime(value: string): string {
  return new Intl.DateTimeFormat('th-TH', {
    day: 'numeric',
    month: 'short',
    year: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date(value))
}
</script>

<template>
  <main id="logs" class="flex flex-1 flex-col gap-8 p-6 lg:p-8">
    <header class="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 class="font-headline text-headline-lg text-on-surface">
          จัดการรายงานปัญหาและบันทึกประวัติ
        </h1>
        <p class="font-body text-body-md text-on-surface-variant">
          ตรวจสอบคำร้องเรียน รีวิว และบันทึกประวัติการดำเนินการของผู้ดูแลระบบ
        </p>
      </div>
    </header>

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

    <!-- Reported issues -->
    <section class="flex flex-col gap-4 rounded-sm border border-outline-variant bg-surface-container-low p-6">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h2 class="font-headline text-headline-sm text-on-surface">รายการแจ้งรายงานรอตรวจสอบ</h2>
        <span class="font-body text-body-md text-on-surface-variant">
          รอตรวจสอบ {{ activeReports.length }} รายการ
        </span>
      </div>

      <div
        v-if="!activeReports.length"
        class="flex flex-col items-center gap-2 rounded border border-dashed border-outline-variant px-4 py-10 text-center"
      >
        <span class="material-symbols-outlined text-headline-lg text-success" aria-hidden="true">
          task_alt
        </span>
        <p class="font-body text-body-md text-on-surface-variant">
          ไม่มีรายการแจ้งรายงานที่ค้างอยู่ ระบบเรียบร้อยดี
        </p>
      </div>

      <div v-else class="overflow-x-auto">
        <table class="w-full border-collapse text-left">
          <thead>
            <tr class="border-b border-outline-variant font-label text-label-md text-on-surface-variant">
              <th class="py-2.5 pr-4">รหัส</th>
              <th class="py-2.5 px-4">เป้าหมายที่ถูกรายงาน</th>
              <th class="py-2.5 px-4">เหตุผล</th>
              <th class="py-2.5 pl-4 text-right">การดำเนินการ</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-outline-variant/60 font-body text-body-md text-on-surface">
            <tr v-for="report in activeReports" :key="report.id">
              <td class="py-3 pr-4 align-top font-mono text-mono-sm text-on-surface-variant">
                #{{ report.code }}
              </td>
              <td class="py-3 px-4 align-top">
                <div class="flex flex-col">
                  <span>{{ typeLabels[report.targetType] }}: {{ report.targetLabel }}</span>
                  <span class="font-body text-label-sm text-on-surface-variant">
                    แจ้งโดย {{ report.reporterName }}
                    <template v-if="report.reporterUsername">(@{{ report.reporterUsername }})</template>
                  </span>
                </div>
              </td>
              <td class="py-3 px-4 align-top">
                <div class="flex flex-col">
                  <span class="font-label text-label-md">{{ report.reason }}</span>
                  <span v-if="report.detail" class="font-body text-label-sm text-on-surface-variant">
                    {{ report.detail }}
                  </span>
                </div>
              </td>
              <td class="py-3 pl-4 align-top text-right">
                <div class="inline-flex flex-wrap items-center justify-end gap-x-1.5 gap-y-1">
                  <button
                    type="button"
                    :disabled="Boolean(processingId)"
                    class="font-label text-label-md text-primary hover:text-secondary disabled:opacity-60"
                    @click="handleReport(report, 'hide')"
                  >
                    {{ processingId === `${report.id}-hide` ? 'กำลังดำเนินการ…' : actionLabel(report) }}
                  </button>
                  <span class="text-outline" aria-hidden="true">|</span>
                  <button
                    type="button"
                    :disabled="Boolean(processingId)"
                    class="font-label text-label-md text-on-surface-variant hover:text-on-surface disabled:opacity-60"
                    @click="handleReport(report, 'dismiss')"
                  >
                    {{ processingId === `${report.id}-dismiss` ? 'กำลังดำเนินการ…' : 'ยกคำร้อง' }}
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-if="closedReports.length" class="mt-2 flex flex-col gap-3 border-t border-outline-variant/60 pt-4">
        <h3 class="font-label text-label-md text-on-surface-variant">รายงานที่ดำเนินการแล้ว</h3>
        <div class="overflow-x-auto">
          <table class="w-full border-collapse text-left">
            <thead>
              <tr class="border-b border-outline-variant/70 font-label text-label-sm text-on-surface-variant">
                <th class="py-2 pr-4">รหัส</th>
                <th class="py-2 px-4">เป้าหมาย</th>
                <th class="py-2 px-4">เหตุผล</th>
                <th class="py-2 pl-4 text-right">ผลการดำเนินการ</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-outline-variant/50 font-body text-body-md text-on-surface-variant">
              <tr v-for="report in closedReports" :key="report.id">
                <td class="py-2.5 pr-4 font-mono text-mono-sm">#{{ report.code }}</td>
                <td class="py-2.5 px-4">
                  {{ typeLabels[report.targetType] }}: {{ report.targetLabel }}
                </td>
                <td class="py-2.5 px-4">{{ report.reason }}</td>
                <td class="py-2.5 pl-4 text-right">
                  <span
                    class="rounded-full px-2.5 py-0.5 font-label text-label-sm"
                    :class="
                      report.status === 'resolved'
                        ? 'bg-success-container text-on-success-container'
                        : 'bg-surface-container text-on-surface-variant'
                    "
                  >
                    {{ statusLabels[report.status] }}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </section>

    <!-- Audit log -->
    <section class="flex flex-col gap-4 rounded-sm border border-outline-variant bg-surface-container-low p-6">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h2 class="font-headline text-headline-sm text-on-surface">บันทึกประวัติการจัดการระบบ</h2>
        <span class="font-body text-body-md text-on-surface-variant">
          {{ logs.length }} รายการล่าสุด
        </span>
      </div>

      <div
        v-if="!logs.length"
        class="rounded border border-dashed border-outline-variant px-4 py-8 text-center"
      >
        <p class="font-body text-body-md text-on-surface-variant">ยังไม่มีบันทึกการดำเนินการของผู้ดูแลระบบ</p>
      </div>

      <div v-else class="overflow-x-auto">
        <table class="w-full border-collapse text-left">
          <thead>
            <tr class="border-b border-outline-variant font-label text-label-md text-on-surface-variant">
              <th class="py-2.5 pr-4">เวลา</th>
              <th class="py-2.5 px-4">ผู้ดูแลระบบ</th>
              <th class="py-2.5 px-4">การกระทำ</th>
              <th class="py-2.5 pl-4">รายละเอียด</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-outline-variant/60 font-body text-body-md text-on-surface">
            <tr v-for="log in logs" :key="log.id">
              <td class="whitespace-nowrap py-3 pr-4 font-mono text-mono-sm tabular-nums text-on-surface-variant">
                {{ formatDateTime(log.createdAt) }}
              </td>
              <td class="py-3 px-4">
                <div class="flex flex-col">
                  <span class="font-label text-label-md">{{ log.adminName }}</span>
                  <span v-if="log.adminUsername" class="font-body text-label-sm text-on-surface-variant">
                    @{{ log.adminUsername }}
                  </span>
                </div>
              </td>
              <td class="py-3 px-4 font-label text-label-md">{{ log.action }}</td>
              <td class="py-3 pl-4 text-on-surface-variant">{{ log.detail }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </main>
</template>
