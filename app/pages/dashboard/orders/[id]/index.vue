<script setup lang="ts">
import type { OrderDetail, OrderDetailResponse } from '#shared/types/order'

definePageMeta({ middleware: 'auth' })

const route = useRoute()
const orderId = computed(() => String(route.params.id ?? ''))

const { data, error, refresh } = await useFetch<OrderDetailResponse>(
  () => `/api/orders/${orderId.value}`,
)

if (error.value || !data.value) {
  const statusCode = error.value?.statusCode ?? 404
  throw createError({
    statusCode,
    statusMessage:
      statusCode === 404 ? 'ไม่พบคำสั่งจ้างนี้ หรือคุณไม่มีสิทธิ์เข้าถึง' : 'โหลดคำสั่งจ้างไม่สำเร็จ',
    fatal: true,
  })
}

const order = computed(() => data.value!.order)
const priceFormatter = new Intl.NumberFormat('th-TH')

const createdAtLabel = computed(() =>
  new Intl.DateTimeFormat('th-TH', { dateStyle: 'long' }).format(new Date(order.value.createdAt)),
)

const statusMeta: Record<
  OrderDetail['status'],
  { label: string; className: string }
> = {
  new: { label: 'รอครีเอเตอร์ตอบรับ', className: 'bg-accent-container text-on-accent-container' },
  accepted: {
    label: 'ตอบรับแล้ว',
    className: 'bg-primary-container text-on-primary-container',
  },
  in_progress: {
    label: 'กำลังดำเนินการ',
    className: 'bg-primary-container text-on-primary-container',
  },
  declined: { label: 'ปฏิเสธแล้ว', className: 'bg-surface-container text-on-surface' },
  completed: {
    label: 'ส่งมอบครบสมบูรณ์',
    className: 'bg-success-container text-on-success-container',
  },
}

const steps = [
  { title: 'ยืนยันคำสั่งจ้าง', detail: 'ครีเอเตอร์ตอบรับและเริ่มงาน' },
  { title: 'ครีเอเตอร์ดำเนินการ', detail: 'ส่งงานเป็นงวดตามกำหนด' },
  { title: 'ตรวจรับและแก้ไขงาน', detail: 'ผู้ว่าจ้างตรวจงานแต่ละงวด' },
  { title: 'ส่งมอบครบสมบูรณ์', detail: 'ปิดงานและรับไฟล์ต้นฉบับ' },
]

const activeStep = computed(() => {
  if (order.value.status === 'new') return 1
  if (order.value.status === 'in_progress' || order.value.status === 'accepted') return 2
  if (order.value.status === 'completed') return 4
  return 0
})

const stageStatus = computed(() =>
  order.value.stages.map((item) => {
    if (order.value.status === 'completed') return 'done'
    if (item.position < order.value.stage) return 'done'
    if (item.position === order.value.stage) return 'current'
    return 'upcoming'
  }),
)

const busy = ref(false)
const errorMessage = ref('')

async function respond(action: 'accept' | 'decline') {
  errorMessage.value = ''
  busy.value = true
  try {
    await $fetch(`/api/job-requests/${order.value.id}`, {
      method: 'PATCH',
      body: { action },
    })
    await refresh()
  } catch (error) {
    errorMessage.value = getApiErrorMessage(error, 'อัปเดตสถานะไม่สำเร็จ')
  } finally {
    busy.value = false
  }
}

useHead(() => ({ title: `คำสั่งจ้าง ${order.value.code} — PfoBoard` }))
</script>

<template>
  <div class="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
    <NuxtLink
      to="/dashboard"
      class="inline-flex items-center gap-1.5 self-start font-label text-label-md text-on-surface-variant transition-colors hover:text-primary"
    >
      <span class="material-symbols-outlined text-title-md" aria-hidden="true">arrow_back</span>
      <span>กลับไปแดชบอร์ด</span>
    </NuxtLink>

    <!-- Title -->
    <div class="flex flex-wrap items-center justify-between gap-4">
      <div class="flex flex-col gap-1">
        <h1 class="font-headline text-headline-lg text-on-surface">ใบเสนอราคาและคำสั่งจ้าง</h1>
        <p class="font-mono text-mono-sm tabular-nums text-on-surface-variant">
          รหัสคำสั่งจ้าง #{{ order.code }} · ออกเมื่อ {{ createdAtLabel }}
        </p>
      </div>
      <div class="flex flex-wrap items-center gap-3">
        <span
          class="rounded-full px-3.5 py-1.5 font-label text-label-sm"
          :class="statusMeta[order.status].className"
        >
          {{ statusMeta[order.status].label }}
        </span>
        <NuxtLink
          v-if="order.status === 'in_progress' || order.status === 'completed'"
          :to="`/dashboard/orders/${order.id}/workspace`"
          class="inline-flex items-center gap-1.5 rounded bg-primary px-4 py-2 font-label text-label-md text-on-primary transition-colors hover:bg-secondary"
        >
          <span class="material-symbols-outlined text-title-md" aria-hidden="true">space_dashboard</span>
          <span>เปิดพื้นที่ทำงาน</span>
        </NuxtLink>
        <NuxtLink
          v-if="order.status === 'in_progress' && order.viewerRole === 'client'"
          :to="`/dashboard/orders/${order.id}/checkout`"
          class="inline-flex items-center gap-1.5 rounded border border-primary bg-surface-container-low px-4 py-2 font-label text-label-md text-primary transition-colors hover:bg-primary-container"
        >
          <span class="material-symbols-outlined text-title-md" aria-hidden="true">payments</span>
          <span>ชำระเงินมัดจำ</span>
        </NuxtLink>
      </div>
    </div>

    <!-- Stepper -->
    <section class="rounded-md border border-outline-variant bg-surface-container-low p-5">
      <div class="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div v-for="(step, index) in steps" :key="step.title" class="flex items-start gap-3">
          <span
            class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-label text-label-md tabular-nums"
            :class="
              index + 1 <= activeStep
                ? 'bg-primary text-on-primary'
                : 'bg-surface-container text-on-surface-variant'
            "
          >
            {{ index + 1 }}
          </span>
          <span class="flex flex-col gap-0.5">
            <span
              class="font-label text-label-md"
              :class="index + 1 <= activeStep ? 'text-primary' : 'text-on-surface-variant'"
            >
              {{ step.title }}
            </span>
            <span class="font-body text-label-sm text-on-surface-variant">{{ step.detail }}</span>
          </span>
        </div>
      </div>
    </section>

    <div
      v-if="errorMessage"
      role="alert"
      class="rounded-[6px] border border-error/40 bg-error-container px-4 py-2.5 font-body text-body-md text-on-error-container"
    >
      {{ errorMessage }}
    </div>

    <div class="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
      <!-- Left -->
      <div class="flex flex-col gap-6 lg:col-span-8">
        <section class="overflow-hidden rounded-md border border-outline-variant bg-surface-container-low shadow-sm">
          <header class="flex flex-wrap items-center justify-between gap-2 border-b border-outline-variant px-6 py-4">
            <div>
              <h2 class="font-headline text-headline-sm text-on-surface">รายละเอียดใบเสนอราคา</h2>
              <p class="font-body text-body-md text-on-surface-variant">
                {{ order.title }}<template v-if="order.package"> · {{ order.package.name }}</template>
              </p>
            </div>
            <span class="font-body text-label-sm tabular-nums text-on-surface-variant">
              {{ order.durationDays }} วันทำการ
            </span>
          </header>

          <div class="overflow-x-auto p-6">
            <table class="w-full border-collapse text-left">
              <thead>
                <tr class="border-b border-outline-variant font-label text-label-sm text-on-surface-variant">
                  <th class="pb-3 pr-4">งวดงานและสิ่งที่ส่งมอบ</th>
                  <th class="pb-3 pr-4">ระยะเวลา</th>
                  <th class="pb-3 text-right">ราคา</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-outline-variant/60 font-body text-body-md">
                <tr v-for="(stage, index) in order.stages" :key="stage.position">
                  <td class="py-4 pr-4">
                    <div class="font-label text-label-md text-on-surface">{{ stage.title }}</div>
                    <div class="text-on-surface-variant">{{ stage.detail }}</div>
                  </td>
                  <td class="whitespace-nowrap py-4 pr-4 tabular-nums text-on-surface-variant">
                    {{ stage.durationDays }} วัน
                  </td>
                  <td class="whitespace-nowrap py-4 text-right tabular-nums text-on-surface">
                    ฿{{ priceFormatter.format(stage.amount) }}
                  </td>
                </tr>
              </tbody>
              <tfoot>
                <tr class="border-t-2 border-outline-variant font-headline text-headline-sm">
                  <td class="pt-4 text-on-surface">ยอดรวมทั้งหมด</td>
                  <td class="pt-4 font-body text-body-md tabular-nums text-on-surface-variant">
                    {{ order.durationDays }} วันทำการ
                  </td>
                  <td class="pt-4 text-right tabular-nums text-primary">
                    ฿{{ priceFormatter.format(order.budget) }}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </section>

        <section class="flex flex-col gap-4 rounded-md border border-outline-variant bg-surface-container-low p-5">
          <div class="flex flex-col gap-1">
            <h2 class="font-title text-title-md text-on-surface">รายละเอียดบรีฟจากผู้ว่าจ้าง</h2>
            <p class="font-body text-body-md text-on-surface-variant">
              {{ order.brief || 'ไม่ได้ระบุรายละเอียดเพิ่มเติม' }}
            </p>
          </div>
          <div
            v-if="order.usageNote"
            class="flex items-start gap-2 border-t border-outline-variant/60 pt-3"
          >
            <span class="material-symbols-outlined mt-0.5 shrink-0 text-title-md text-primary" aria-hidden="true">
              sticky_note_2
            </span>
            <div class="flex flex-col gap-0.5">
              <span class="font-label text-label-sm text-on-surface-variant">การนำไปใช้งาน</span>
              <span class="font-body text-body-md text-on-surface">{{ order.usageNote }}</span>
            </div>
          </div>
        </section>

        <section class="flex flex-col gap-3 rounded-md border border-outline-variant bg-surface-container-low p-5">
          <div class="flex items-center justify-between gap-3">
            <h2 class="font-title text-title-md text-on-surface">ความคืบหน้างวดงาน</h2>
            <span class="font-body text-label-sm tabular-nums text-on-surface-variant">
              งวดที่ {{ Math.min(order.stage + 1, order.totalStages) }} / {{ order.totalStages }}
            </span>
          </div>
          <div class="flex flex-col gap-2.5">
            <div
              v-for="(stage, index) in order.stages"
              :key="stage.position"
              class="flex items-center gap-3 rounded border border-outline-variant/60 bg-surface-container-lowest px-4 py-3"
            >
              <span
                class="material-symbols-outlined text-title-md"
                :class="
                  stageStatus[index] === 'done'
                    ? 'text-success'
                    : stageStatus[index] === 'current'
                      ? 'text-primary'
                      : 'text-on-surface-variant'
                "
                aria-hidden="true"
              >
                {{
                  stageStatus[index] === 'done'
                    ? 'check_circle'
                    : stageStatus[index] === 'current'
                      ? 'pending'
                      : 'radio_button_unchecked'
                }}
              </span>
              <span class="flex flex-1 flex-col">
                <span class="font-label text-label-md text-on-surface">{{ stage.title }}</span>
                <span class="font-body text-label-sm text-on-surface-variant">
                  {{
                    stageStatus[index] === 'done'
                      ? 'ส่งมอบแล้ว'
                      : stageStatus[index] === 'current'
                        ? 'กำลังดำเนินการ'
                        : 'รอดำเนินการ'
                  }}
                </span>
              </span>
              <span class="font-body text-body-md tabular-nums text-on-surface-variant">
                ฿{{ priceFormatter.format(stage.amount) }}
              </span>
            </div>
          </div>
        </section>
      </div>

      <!-- Right -->
      <aside class="flex flex-col gap-5 lg:col-span-4">
        <section class="flex flex-col gap-5 rounded-md border border-outline-variant bg-surface-container-low p-6 shadow-sm">
          <div class="flex items-center gap-3 border-b border-outline-variant/60 pb-4">
            <UserAvatar :name="order.creator.name" :src="order.creator.avatarUrl" size="md" />
            <div class="flex flex-col">
              <h2 class="font-title text-title-md text-on-surface">{{ order.creator.name }}</h2>
              <p class="font-body text-body-md text-on-surface-variant">
                {{ order.creator.specialties }} · ★ {{ order.creator.rating.toFixed(1) }}
              </p>
            </div>
          </div>

          <div v-if="order.service" class="flex items-center gap-3 rounded bg-surface-container p-3">
            <img
              v-if="order.service.coverImage"
              :src="order.service.coverImage"
              :alt="order.service.title"
              class="h-10 w-14 shrink-0 rounded-sm object-cover"
            >
            <div class="flex flex-col">
              <span class="font-label text-label-sm text-on-surface-variant">บริการที่จ้าง</span>
              <span class="font-label text-label-md text-on-surface">{{ order.service.title }}</span>
            </div>
          </div>

          <dl class="flex flex-col gap-2 border-t border-outline-variant/60 pt-4 font-body text-body-md">
            <div class="flex items-center justify-between gap-3">
              <dt class="text-on-surface-variant">ผู้ว่าจ้าง</dt>
              <dd class="text-right text-on-surface">{{ order.clientName }}</dd>
            </div>
            <div class="flex items-center justify-between gap-3">
              <dt class="text-on-surface-variant">โปรเจกต์</dt>
              <dd class="text-right text-on-surface">{{ order.clientProject }}</dd>
            </div>
            <div v-if="order.package" class="flex items-center justify-between gap-3">
              <dt class="text-on-surface-variant">จำนวนครั้งแก้ไข</dt>
              <dd class="text-right text-on-surface">{{ order.package.revisions }} ครั้ง</dd>
            </div>
          </dl>

          <div class="flex flex-col gap-2.5 border-t border-outline-variant/60 pt-4">
            <template v-if="order.viewerRole === 'creator' && order.status === 'new'">
              <button
                type="button"
                :disabled="busy"
                class="inline-flex w-full items-center justify-center rounded bg-primary px-5 py-2.5 font-label text-label-md text-on-primary shadow-sm transition-colors hover:bg-secondary disabled:opacity-60"
                @click="respond('accept')"
              >
                {{ busy ? 'กำลังดำเนินการ…' : 'ตอบรับคำขอจ้างงาน' }}
              </button>
              <button
                type="button"
                :disabled="busy"
                class="inline-flex w-full items-center justify-center rounded border border-primary bg-surface-container-low px-5 py-2.5 font-label text-label-md text-primary transition-colors hover:bg-primary-container disabled:opacity-60"
                @click="respond('decline')"
              >
                ปฏิเสธคำขอ
              </button>
            </template>

            <template v-if="order.viewerRole === 'client' && order.status === 'completed'">
              <NuxtLink
                v-if="!order.reviewed"
                :to="`/dashboard/orders/${order.id}/review`"
                class="inline-flex w-full items-center justify-center gap-2 rounded bg-primary px-5 py-2.5 font-label text-label-md text-on-primary shadow-sm transition-colors hover:bg-secondary"
              >
                <span class="material-symbols-outlined text-title-md" aria-hidden="true">star</span>
                <span>ให้คะแนนและเขียนรีวิว</span>
              </NuxtLink>
              <span
                v-else
                class="inline-flex w-full items-center justify-center gap-2 rounded bg-success-container px-5 py-2.5 font-label text-label-md text-on-success-container"
              >
                <span class="material-symbols-outlined text-title-md" aria-hidden="true">verified</span>
                <span>คุณให้คะแนนงานนี้แล้ว</span>
              </span>
            </template>

            <NuxtLink
              :to="`/creators/${order.creator.username}`"
              class="inline-flex w-full items-center justify-center gap-2 rounded border border-primary bg-surface-container-low px-5 py-2.5 font-label text-label-md text-primary transition-colors hover:bg-primary-container"
            >
              <span class="material-symbols-outlined text-title-md" aria-hidden="true">person</span>
              <span>ดูโปรไฟล์ครีเอเตอร์</span>
            </NuxtLink>

            <NuxtLink
              v-if="order.service"
              :to="`/services/${order.service.id}`"
              class="inline-flex w-full items-center justify-center gap-2 rounded border border-outline-variant bg-surface-container-low px-5 py-2.5 font-label text-label-md text-on-surface-variant transition-colors hover:border-primary hover:text-primary"
            >
              <span class="material-symbols-outlined text-title-md" aria-hidden="true">sell</span>
              <span>ดูรายละเอียดบริการ</span>
            </NuxtLink>
          </div>
        </section>

        <section class="flex flex-col gap-2 rounded-md border border-outline-variant bg-surface-container-low p-5">
          <h3 class="font-title text-title-md text-on-surface">หมายเหตุ</h3>
          <p class="font-body text-body-md text-on-surface-variant">
            งบประมาณและงวดงานเป็นข้อตกลงเบื้องต้นระหว่างผู้ว่าจ้างและครีเอเตอร์
            โดยทั้งสองฝ่ายสามารถพูดคุยปรับรายละเอียดก่อนเริ่มงานได้
          </p>
        </section>
      </aside>
    </div>
  </div>
</template>
