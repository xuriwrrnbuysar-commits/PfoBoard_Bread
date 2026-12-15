<script setup lang="ts">
import type { WorkspaceResponse, WorkspaceStage } from '#shared/types/workspace'

definePageMeta({ middleware: 'auth' })

const route = useRoute()
const orderId = computed(() => String(route.params.id ?? ''))

const { data, error, refresh } = await useFetch<WorkspaceResponse>(
  () => `/api/orders/${orderId.value}/workspace`,
)

if (error.value || !data.value) {
  throw createError({
    statusCode: error.value?.statusCode ?? 404,
    statusMessage: 'ไม่พบพื้นที่ทำงานของคำสั่งจ้างนี้',
    fatal: true,
  })
}

const order = computed(() => data.value!.order)
const stages = computed(() => data.value!.stages)

useHead(() => ({
  title: `พื้นที่ทำงาน ${order.value.code} — PfoBoard`,
}))

const priceFormatter = new Intl.NumberFormat('th-TH')

const statusMeta = computed(() => {
  const map: Record<string, { label: string; className: string }> = {
    new: { label: 'รอตอบรับ', className: 'bg-accent-container text-on-accent-container' },
    accepted: { label: 'ตอบรับแล้ว', className: 'bg-accent text-on-accent' },
    in_progress: { label: 'กำลังดำเนินการ', className: 'bg-accent text-on-accent' },
    completed: { label: 'เสร็จสิ้น', className: 'bg-success-container text-on-success-container' },
    declined: { label: 'ปฏิเสธ', className: 'bg-error-container text-on-error-container' },
  }
  return map[order.value.status] ?? map.new!
})

const progressPercent = computed(() => {
  const total = Math.max(1, order.value.totalStages)
  if (order.value.status === 'completed') return 100
  const done = Math.max(0, order.value.stage - 1)
  return Math.round((done / total) * 100)
})

const activeStage = computed<WorkspaceStage | null>(
  () => stages.value.find((item) => item.status === 'active') ?? null,
)

const canInteract = computed(() => order.value.status === 'in_progress' && activeStage.value)

const stageBadge: Record<WorkspaceStage['status'], { label: string; className: string }> = {
  completed: { label: 'เสร็จสิ้น', className: 'bg-success-container text-on-success-container' },
  active: { label: 'กำลังทำ', className: 'bg-accent text-on-accent' },
  pending: { label: 'รอตรวจ', className: 'bg-surface-container text-on-surface' },
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat('th-TH', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

const uploadingStage = ref(0)
const uploadError = ref('')
const uploadNotice = ref('')

async function uploadFile(stage: number, event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return

  uploadError.value = ''
  uploadNotice.value = ''
  uploadingStage.value = stage

  try {
    const form = new FormData()
    form.append('stage', String(stage))
    form.append('file', file)
    await $fetch(`/api/orders/${orderId.value}/workspace/files`, {
      method: 'POST',
      body: form,
    })
    uploadNotice.value = `อัปโหลด “${file.name}” แล้ว`
    await refresh()
  } catch (error) {
    uploadError.value = getApiErrorMessage(error, 'อัปโหลดไฟล์ไม่สำเร็จ')
  } finally {
    uploadingStage.value = 0
    input.value = ''
  }
}

const commentInputs = reactive<Record<number, string>>({})
const commentBusy = ref(0)
const commentError = ref<Record<number, string>>({})

async function sendComment(stage: number) {
  const body = (commentInputs[stage] ?? '').trim()
  if (!body) return

  commentBusy.value = stage
  commentError.value = { ...commentError.value, [stage]: '' }

  try {
    await $fetch(`/api/orders/${orderId.value}/workspace/comments`, {
      method: 'POST',
      body: { stage, body },
    })
    commentInputs[stage] = ''
    await refresh()
  } catch (error) {
    commentError.value = {
      ...commentError.value,
      [stage]: getApiErrorMessage(error, 'ส่งความคิดเห็นไม่สำเร็จ'),
    }
  } finally {
    commentBusy.value = 0
  }
}

const approving = ref(false)
const approveError = ref('')
const approveNotice = ref('')

async function approveStage() {
  if (!activeStage.value) return

  const isFinal = order.value.stage >= order.value.totalStages
  const message = isFinal
    ? 'ยืนยันว่างานเสร็จสมบูรณ์และพร้อมปิดคำสั่งจ้างนี้หรือไม่'
    : `ยืนยันรับขั้นตอนที่ ${order.value.stage} และเริ่มขั้นตอนถัดไปหรือไม่`

  if (!window.confirm(message)) return

  approving.value = true
  approveError.value = ''
  approveNotice.value = ''

  try {
    const result = await $fetch<{ completed: boolean }>(
      `/api/orders/${orderId.value}/workspace/approve`,
      { method: 'POST', body: { stage: order.value.stage } },
    )
    approveNotice.value = result.completed
      ? 'ปิดงานเรียบร้อยแล้ว ขอบคุณที่ใช้งาน PfoBoard'
      : 'อนุมัติขั้นตอนนี้แล้ว เริ่มขั้นตอนถัดไปเรียบร้อย'
    await refresh()
  } catch (error) {
    approveError.value = getApiErrorMessage(error, 'ยืนยันขั้นตอนไม่สำเร็จ')
  } finally {
    approving.value = false
  }
}
</script>

<template>
  <div class="mx-auto flex max-w-7xl flex-col gap-8 px-4 py-8 sm:px-6 lg:px-8">
    <NuxtLink
      :to="`/dashboard/orders/${order.id}`"
      class="inline-flex items-center gap-1.5 self-start font-label text-label-md text-on-surface-variant transition-colors hover:text-primary"
    >
      <span class="material-symbols-outlined text-title-md" aria-hidden="true">arrow_back</span>
      <span>กลับไปคำสั่งจ้าง</span>
    </NuxtLink>

    <!-- Header & progress -->
    <section class="flex flex-col gap-4 rounded-md border border-outline-variant bg-surface-container-low p-6">
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div class="flex flex-col gap-1">
          <h1 class="font-headline text-headline-lg text-on-surface">พื้นที่ทำงานโปรเจกต์</h1>
          <p class="font-mono text-mono-sm tabular-nums text-on-surface-variant">
            คำสั่งจ้าง #{{ order.code }} • ความคืบหน้า
            {{ Math.min(order.status === 'completed' ? order.totalStages : order.stage, order.totalStages) }}
            / {{ order.totalStages }} ขั้นตอน
          </p>
          <p class="font-body text-body-md text-on-surface-variant">{{ order.title }}</p>
        </div>
        <span
          class="rounded-full px-3 py-1 font-label text-label-sm"
          :class="statusMeta.className"
        >
          {{ statusMeta.label }}
        </span>
      </div>

      <div class="h-2.5 w-full overflow-hidden rounded-full bg-surface-container">
        <div
          class="h-full rounded-full bg-primary transition-all"
          :style="{ width: `${progressPercent}%` }"
        />
      </div>
    </section>

    <div class="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
      <!-- Milestones -->
      <div class="flex flex-col gap-5 lg:col-span-8">
        <article
          v-for="stage in stages"
          :key="stage.number"
          class="flex flex-col gap-4 rounded-sm border bg-surface-container-low p-6"
          :class="stage.status === 'active' ? 'border-2 border-primary' : 'border-outline-variant'"
        >
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h2 class="font-headline text-headline-sm text-on-surface">{{ stage.title }}</h2>
            <span
              class="rounded-full px-2.5 py-0.5 font-label text-label-sm"
              :class="stageBadge[stage.status].className"
            >
              {{ stageBadge[stage.status].label }}
            </span>
          </div>

          <p class="font-body text-body-md text-on-surface-variant">{{ stage.detail }}</p>

          <div class="flex flex-wrap items-center gap-x-4 gap-y-1 font-body text-label-sm text-on-surface-variant">
            <span class="inline-flex items-center gap-1">
              <span class="material-symbols-outlined text-title-md" aria-hidden="true">payments</span>
              ฿{{ priceFormatter.format(stage.amount) }}
            </span>
            <span class="inline-flex items-center gap-1">
              <span class="material-symbols-outlined text-title-md" aria-hidden="true">schedule</span>
              {{ stage.durationDays }} วัน
            </span>
          </div>

          <!-- Files -->
          <div v-if="stage.files.length" class="flex flex-col gap-2 border-t border-outline-variant/60 pt-3">
            <span class="font-label text-label-sm text-on-surface-variant">ไฟล์ในขั้นตอนนี้</span>
            <a
              v-for="file in stage.files"
              :key="file.id"
              :href="file.downloadUrl"
              :download="file.fileName"
              class="flex items-center justify-between gap-3 rounded border border-outline-variant/60 bg-surface-container-lowest px-3 py-2 transition-colors hover:border-primary"
            >
              <span class="flex min-w-0 items-center gap-2 text-primary">
                <span class="material-symbols-outlined text-title-md" aria-hidden="true">attach_file</span>
                <span class="truncate font-label text-label-sm">{{ file.fileName }}</span>
              </span>
              <span class="shrink-0 font-body text-label-sm tabular-nums text-on-surface-variant">
                {{ formatSize(file.sizeBytes) }}
              </span>
            </a>
          </div>

          <!-- Comments -->
          <div v-if="stage.comments.length" class="flex flex-col gap-2 border-t border-outline-variant/60 pt-3">
            <span class="font-label text-label-sm text-on-surface-variant">ความคิดเห็น</span>
            <div
              v-for="comment in stage.comments"
              :key="comment.id"
              class="flex flex-col gap-0.5 rounded bg-surface-container px-3 py-2"
            >
              <div class="flex items-center justify-between gap-2">
                <span class="font-label text-label-sm text-on-surface">
                  {{ comment.authorName }}
                  <span class="font-body text-on-surface-variant">
                    ({{ comment.authorRole === 'creator' ? 'ครีเอเตอร์' : 'ผู้ว่าจ้าง' }})
                  </span>
                </span>
                <span class="font-body text-label-sm text-on-surface-variant">
                  {{ formatDate(comment.createdAt) }}
                </span>
              </div>
              <p class="font-body text-body-md text-on-surface">{{ comment.body }}</p>
            </div>
          </div>

          <!-- Active interactions -->
          <template v-if="stage.status === 'active' && canInteract">
            <div class="flex flex-col gap-2 border-t border-outline-variant/60 pt-3">
              <div class="flex flex-wrap items-center justify-between gap-3 rounded border border-dashed border-outline bg-surface-container-lowest p-4">
                <span class="flex items-center gap-3 text-on-surface-variant">
                  <span class="material-symbols-outlined text-headline-sm" aria-hidden="true">upload_file</span>
                  <span class="font-body text-body-md">
                    อัปโหลดไฟล์งานสำหรับตรวจสอบในขั้นตอนนี้ (ไม่เกิน 5 MB)
                  </span>
                </span>
                <label
                  class="inline-flex shrink-0 cursor-pointer items-center justify-center rounded border border-primary bg-surface-container-low px-5 py-2.5 font-label text-label-md text-primary transition-colors hover:bg-primary-container"
                  :class="uploadingStage === stage.number ? 'pointer-events-none opacity-60' : ''"
                >
                  {{ uploadingStage === stage.number ? 'กำลังอัปโหลด…' : 'อัปโหลดไฟล์' }}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif,application/pdf,application/zip"
                    class="hidden"
                    :disabled="uploadingStage === stage.number"
                    @change="uploadFile(stage.number, $event)"
                  >
                </label>
              </div>
              <p v-if="uploadError" role="alert" class="font-body text-label-md text-error">{{ uploadError }}</p>
              <p v-if="uploadNotice" role="status" class="font-body text-label-md text-success">{{ uploadNotice }}</p>
            </div>

            <div class="flex flex-col gap-2 border-t border-outline-variant/60 pt-2">
              <label :for="`comment-${stage.number}`" class="font-label text-label-md text-on-surface">
                ความคิดเห็น / แจ้งแก้ไขงาน
              </label>
              <div class="flex flex-col gap-3 sm:flex-row sm:items-center">
                <input
                  :id="`comment-${stage.number}`"
                  v-model="commentInputs[stage.number]"
                  type="text"
                  maxlength="1000"
                  placeholder="พิมพ์ความคิดเห็นหรือจุดที่ต้องการปรับแก้..."
                  class="flex-1 rounded border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-1 focus:ring-primary"
                  @keyup.enter="sendComment(stage.number)"
                >
                <button
                  type="button"
                  :disabled="commentBusy === stage.number || !(commentInputs[stage.number] ?? '').trim()"
                  class="inline-flex shrink-0 items-center justify-center rounded bg-primary px-5 py-2.5 font-label text-label-md text-on-primary transition-colors hover:bg-secondary disabled:opacity-60"
                  @click="sendComment(stage.number)"
                >
                  {{ commentBusy === stage.number ? 'กำลังส่ง…' : 'ส่งความคิดเห็น' }}
                </button>
              </div>
              <p v-if="commentError[stage.number]" class="font-body text-label-md text-error">
                {{ commentError[stage.number] }}
              </p>
            </div>
          </template>
        </article>
      </div>

      <!-- Summary -->
      <aside class="flex flex-col gap-6 lg:col-span-4">
        <section class="flex flex-col gap-4 rounded-sm border border-outline-variant bg-surface-container-low p-6">
          <h2 class="font-headline text-headline-sm text-on-surface">สรุปคำสั่งจ้าง</h2>

          <div class="flex flex-col gap-2 border-b border-outline-variant/60 pb-4 font-body text-body-md">
            <div class="flex justify-between gap-3">
              <span class="text-on-surface-variant">ยอดรวมโปรเจกต์</span>
              <span class="tabular-nums text-on-surface">฿{{ priceFormatter.format(order.budget) }}</span>
            </div>
            <div class="flex justify-between gap-3">
              <span class="text-on-surface-variant">กำหนดส่งมอบ</span>
              <span class="tabular-nums text-on-surface">{{ order.durationDays }} วัน</span>
            </div>
            <div class="flex justify-between gap-3">
              <span class="text-on-surface-variant">ครีเอเตอร์</span>
              <span class="text-right text-on-surface">{{ order.creatorName }}</span>
            </div>
            <div class="flex justify-between gap-3">
              <span class="text-on-surface-variant">ผู้ว่าจ้าง</span>
              <span class="text-right text-on-surface">{{ order.clientName || order.clientProject }}</span>
            </div>
          </div>

          <template v-if="order.status === 'in_progress' && order.viewerRole === 'client'">
            <NuxtLink
              :to="`/dashboard/orders/${order.id}/checkout`"
              class="inline-flex w-full items-center justify-center gap-2 rounded bg-primary px-5 py-2.5 font-label text-label-md text-on-primary transition-colors hover:bg-secondary"
            >
              <span class="material-symbols-outlined text-title-md" aria-hidden="true">payments</span>
              <span>ชำระเงินมัดจำงวดที่ {{ order.stage }}</span>
            </NuxtLink>
            <p class="font-body text-label-md text-on-surface-variant">
              ตรวจผลงานในขั้นตอนที่กำลังทำ แล้วกดยืนยันเพื่อเริ่มขั้นตอนถัดไป
            </p>
            <button
              type="button"
              :disabled="approving"
              class="inline-flex w-full items-center justify-center rounded bg-primary px-5 py-2.5 font-label text-label-md text-on-primary transition-colors hover:bg-secondary disabled:opacity-60"
              @click="approveStage"
            >
              {{
                approving
                  ? 'กำลังยืนยัน…'
                  : order.stage >= order.totalStages
                    ? 'ยืนยันรับงาน (เสร็จสิ้นงาน)'
                    : `อนุมัติขั้นตอนที่ ${order.stage}`
              }}
            </button>
            <p v-if="approveError" role="alert" class="font-body text-label-md text-error">{{ approveError }}</p>
            <p v-if="approveNotice" role="status" class="font-body text-label-md text-success">{{ approveNotice }}</p>
          </template>

          <p
            v-else-if="order.status === 'completed'"
            class="rounded bg-success-container px-3 py-2 text-center font-label text-label-md text-on-success-container"
          >
            งานนี้เสร็จสมบูรณ์แล้ว
          </p>

          <NuxtLink
            :to="`/dashboard/orders/${order.id}`"
            class="inline-flex w-full items-center justify-center gap-2 rounded border border-primary bg-surface-container-low px-5 py-2.5 font-label text-label-md text-primary transition-colors hover:bg-primary-container"
          >
            <span class="material-symbols-outlined text-title-md" aria-hidden="true">description</span>
            <span>ดูรายละเอียดคำสั่งจ้าง</span>
          </NuxtLink>

          <NuxtLink
            :to="`/dashboard/messages?order=${order.id}`"
            class="inline-flex w-full items-center justify-center gap-2 rounded border border-outline-variant bg-surface-container-low px-5 py-2.5 font-label text-label-md text-on-surface-variant transition-colors hover:border-primary hover:text-primary"
          >
            <span class="material-symbols-outlined text-title-md" aria-hidden="true">chat</span>
            <span>เปิดห้องแชท</span>
          </NuxtLink>
        </section>
      </aside>
    </div>
  </div>
</template>
