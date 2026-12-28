<script setup lang="ts">
import type { BlocksResponse, ReportTargetType } from '#shared/types/report'

definePageMeta({ middleware: 'auth' })

useHead({ title: 'รายงานปัญหาและจัดการการบล็อก — PfoBoard' })

const route = useRoute()

const { data, error, refresh } = await useFetch<BlocksResponse>('/api/me/blocks')

if (error.value || !data.value) {
  throw createError({
    statusCode: error.value?.statusCode ?? 500,
    statusMessage: 'โหลดรายการบัญชีที่ถูกบล็อกไม่สำเร็จ',
    fatal: true,
  })
}

const blocks = computed(() => data.value?.blocks ?? [])

const targetOptions: Array<{ value: ReportTargetType; label: string }> = [
  { value: 'user', label: 'บัญชีผู้ใช้งาน' },
  { value: 'portfolio', label: 'ผลงานในพอร์ตฟอลิโอ' },
  { value: 'service', label: 'แพ็กเกจบริการ' },
  { value: 'message', label: 'ข้อความในแชท' },
]

const reasonOptions = [
  'ละเมิดลิขสิทธิ์ / แอบอ้างผลงาน',
  'สแปมหรือหลอกลวง',
  'เนื้อหาไม่เหมาะสม',
  'ข้อมูลเท็จหรือทำให้เข้าใจผิด',
]

const targetOptionValues = targetOptions.map((option) => option.value)
const queryType = String(route.query.type ?? '')
const initialTargetType: ReportTargetType = targetOptionValues.includes(
  queryType as ReportTargetType,
)
  ? (queryType as ReportTargetType)
  : 'user'

const form = reactive({
  targetType: initialTargetType,
  targetRef: String(route.query.ref ?? route.query.user ?? ''),
  reason: reasonOptions[0]!,
  detail: '',
})

const submitting = ref(false)
const formError = ref('')
const formNotice = ref('')

async function submitReport() {
  if (submitting.value) return
  formError.value = ''
  formNotice.value = ''

  if (form.detail.trim().length > 1000) {
    formError.value = 'รายละเอียดต้องไม่เกิน 1000 ตัวอักษร'
    return
  }

  submitting.value = true
  try {
    await $fetch('/api/reports', {
      method: 'POST',
      body: {
        targetType: form.targetType,
        targetRef: form.targetRef.trim(),
        reason: form.reason,
        detail: form.detail.trim(),
      },
    })
    formNotice.value = 'ส่งรายงานเรียบร้อยแล้ว ทีมงานจะตรวจสอบและดำเนินการโดยเร็วที่สุด'
    form.targetRef = ''
    form.detail = ''
  } catch (err) {
    formError.value = getApiErrorMessage(err, 'ส่งรายงานไม่สำเร็จ')
  } finally {
    submitting.value = false
  }
}

const blockUsername = ref('')
const blocking = ref(false)
const blockError = ref('')
const blockNotice = ref('')

async function addBlock() {
  if (blocking.value) return
  blockError.value = ''
  blockNotice.value = ''

  const username = blockUsername.value.trim()
  if (!username) {
    blockError.value = 'กรุณากรอกชื่อผู้ใช้งานที่ต้องการบล็อก'
    return
  }

  blocking.value = true
  try {
    const result = await $fetch<{ username: string }>('/api/me/blocks', {
      method: 'POST',
      body: { username },
    })
    blockNotice.value = `บล็อก @${result.username} เรียบร้อยแล้ว`
    blockUsername.value = ''
    await refresh()
  } catch (err) {
    blockError.value = getApiErrorMessage(err, 'บล็อกผู้ใช้งานไม่สำเร็จ')
  } finally {
    blocking.value = false
  }
}

const unblockingId = ref('')
const unblockError = ref('')

async function unblock(id: string, username: string) {
  if (unblockingId.value) return
  unblockError.value = ''
  blockNotice.value = ''
  unblockingId.value = id

  try {
    await $fetch(`/api/me/blocks/${id}`, { method: 'DELETE' })
    blockNotice.value = `ปลดบล็อก @${username} แล้ว`
    await refresh()
  } catch (err) {
    unblockError.value = getApiErrorMessage(err, 'ปลดบล็อกไม่สำเร็จ')
  } finally {
    unblockingId.value = ''
  }
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat('th-TH', { dateStyle: 'medium' }).format(new Date(value))
}
</script>

<template>
  <div class="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
    <NuxtLink
      to="/dashboard"
      class="inline-flex items-center gap-1.5 self-start font-label text-label-md text-on-surface-variant transition-colors hover:text-primary"
    >
      <span class="material-symbols-outlined text-title-md" aria-hidden="true">arrow_back</span>
      <span>กลับไปแดชบอร์ด</span>
    </NuxtLink>

    <header class="flex flex-col gap-1">
      <h1 class="font-headline text-headline-lg text-on-surface">รายงานปัญหาและจัดการการบล็อก</h1>
      <p class="font-body text-body-md text-on-surface-variant">
        แจ้งเนื้อหาที่ไม่เหมาะสมหรือจำกัดการติดต่อจากผู้ใช้งาน
      </p>
    </header>

    <!-- Report form -->
    <form
      class="flex flex-col gap-5 rounded-md border border-outline-variant bg-surface-container-low p-6 shadow-sm"
      @submit.prevent="submitReport"
    >
      <h2 class="font-headline text-headline-sm text-on-surface">ส่งรายงานความไม่เหมาะสม</h2>

      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div class="flex flex-col gap-1.5">
          <label for="report-type" class="font-label text-label-md text-on-surface">
            ประเภทที่ต้องการรายงาน
          </label>
          <select
            id="report-type"
            v-model="form.targetType"
            class="w-full rounded border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 font-body text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
          >
            <option v-for="option in targetOptions" :key="option.value" :value="option.value">
              {{ option.label }}
            </option>
          </select>
        </div>

        <div class="flex flex-col gap-1.5">
          <label for="report-reason" class="font-label text-label-md text-on-surface">
            เหตุผล
          </label>
          <select
            id="report-reason"
            v-model="form.reason"
            class="w-full rounded border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 font-body text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
          >
            <option v-for="reason in reasonOptions" :key="reason" :value="reason">
              {{ reason }}
            </option>
          </select>
        </div>
      </div>

      <div class="flex flex-col gap-1.5">
        <label for="report-target" class="font-label text-label-md text-on-surface">
          ผู้ใช้งาน ลิงก์ หรือรหัสที่เกี่ยวข้อง (ไม่บังคับ)
        </label>
        <input
          id="report-target"
          v-model="form.targetRef"
          type="text"
          maxlength="200"
          placeholder="เช่น @username หรือลิงก์ผลงานที่ต้องการรายงาน"
          class="w-full rounded border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-1 focus:ring-primary"
        >
      </div>

      <div class="flex flex-col gap-1.5">
        <label for="report-detail" class="font-label text-label-md text-on-surface">
          รายละเอียดเพิ่มเติม
        </label>
        <textarea
          id="report-detail"
          v-model="form.detail"
          rows="3"
          maxlength="1000"
          placeholder="ระบุลิงก์หรือรายละเอียดประกอบเพื่อให้ทีมงานตรวจสอบ..."
          class="w-full rounded border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-1 focus:ring-primary"
        />
      </div>

      <div
        v-if="formError"
        role="alert"
        class="rounded-[6px] border border-error/40 bg-error-container px-4 py-2.5 font-body text-body-md text-on-error-container"
      >
        {{ formError }}
      </div>
      <div
        v-if="formNotice"
        role="status"
        class="rounded-[6px] border border-success/40 bg-success-container px-4 py-2.5 font-body text-body-md text-on-success-container"
      >
        {{ formNotice }}
      </div>

      <div class="flex justify-end">
        <button
          type="submit"
          :disabled="submitting"
          class="inline-flex items-center justify-center rounded bg-primary px-5 py-2.5 font-label text-label-md text-on-primary transition-colors hover:bg-secondary disabled:opacity-60"
        >
          {{ submitting ? 'กำลังส่ง…' : 'ส่งรายงาน' }}
        </button>
      </div>
    </form>

    <!-- Blocked users -->
    <section
      aria-labelledby="blocked-heading"
      class="flex flex-col gap-4 rounded-md border border-outline-variant bg-surface-container-low p-6 shadow-sm"
    >
      <div class="flex flex-col gap-1">
        <h2 id="blocked-heading" class="font-headline text-headline-sm text-on-surface">
          บัญชีที่ถูกบล็อก
        </h2>
        <p class="font-body text-body-md text-on-surface-variant">
          ผู้ใช้งานที่ถูกบล็อกจะไม่สามารถติดต่อคุณผ่านช่องทางในระบบได้
        </p>
      </div>

      <form class="flex flex-col gap-2 sm:flex-row sm:items-center" @submit.prevent="addBlock">
        <label for="block-username" class="sr-only">ชื่อผู้ใช้งานที่ต้องการบล็อก</label>
        <input
          id="block-username"
          v-model="blockUsername"
          type="text"
          maxlength="60"
          placeholder="@username ที่ต้องการบล็อก"
          class="flex-1 rounded border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-1 focus:ring-primary"
        >
        <button
          type="submit"
          :disabled="blocking"
          class="inline-flex shrink-0 items-center justify-center gap-1.5 rounded border border-primary bg-surface-container-low px-5 py-2.5 font-label text-label-md text-primary transition-colors hover:bg-primary-container disabled:opacity-60"
        >
          <span class="material-symbols-outlined text-title-md" aria-hidden="true">block</span>
          {{ blocking ? 'กำลังบล็อก…' : 'บล็อกผู้ใช้งาน' }}
        </button>
      </form>

      <p v-if="blockError" role="alert" class="font-body text-label-md text-error">{{ blockError }}</p>
      <p v-if="blockNotice" role="status" class="font-body text-label-md text-success">{{ blockNotice }}</p>
      <p v-if="unblockError" role="alert" class="font-body text-label-md text-error">{{ unblockError }}</p>

      <div v-if="!blocks.length" class="flex flex-col items-center gap-2 rounded border border-dashed border-outline-variant px-4 py-10 text-center">
        <span class="material-symbols-outlined text-headline-lg text-on-surface-variant" aria-hidden="true">
          person_off
        </span>
        <p class="font-body text-body-md text-on-surface-variant">ยังไม่มีบัญชีที่ถูกบล็อก</p>
      </div>

      <div v-else class="divide-y divide-outline-variant/60">
        <div
          v-for="item in blocks"
          :key="item.id"
          class="flex flex-wrap items-center justify-between gap-4 py-3"
        >
          <div class="flex min-w-0 items-center gap-3">
            <img
              v-if="item.avatarUrl"
              :src="item.avatarUrl"
              :alt="item.displayName"
              class="h-10 w-10 shrink-0 rounded-full border border-outline-variant object-cover"
            >
            <div
              v-else
              class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface-container text-on-surface-variant"
            >
              <span class="material-symbols-outlined text-title-md" aria-hidden="true">person_off</span>
            </div>
            <div class="flex min-w-0 flex-col">
              <span class="truncate font-label text-label-md text-on-surface">
                {{ item.displayName }}
                <span class="font-body text-on-surface-variant">@{{ item.username }}</span>
              </span>
              <span class="font-body text-body-md text-on-surface-variant">
                บล็อกเมื่อ {{ formatDate(item.blockedAt) }}
              </span>
            </div>
          </div>
          <button
            type="button"
            :disabled="unblockingId === item.id"
            class="inline-flex shrink-0 items-center justify-center rounded border border-primary bg-surface-container-low px-5 py-2.5 font-label text-label-md text-primary transition-colors hover:bg-primary-container disabled:opacity-60"
            @click="unblock(item.id, item.username)"
          >
            {{ unblockingId === item.id ? 'กำลังดำเนินการ…' : 'ปลดบล็อก' }}
          </button>
        </div>
      </div>
    </section>
  </div>
</template>
