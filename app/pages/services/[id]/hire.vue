<script setup lang="ts">
import type { ServiceDetailResponse, ServicePackage } from '#shared/types/service'

definePageMeta({ middleware: 'auth' })

const route = useRoute()
const { user } = useAuth()

const serviceId = computed(() => String(route.params.id ?? ''))

const { data, error } = await useFetch<ServiceDetailResponse>(
  () => `/api/services/${serviceId.value}`,
)

if (error.value || !data.value) {
  const statusCode = error.value?.statusCode ?? 404
  throw createError({
    statusCode,
    statusMessage:
      statusCode === 404 ? 'ไม่พบบริการนี้ หรือถูกลบไปแล้ว' : 'โหลดบริการไม่สำเร็จ',
    fatal: true,
  })
}

const service = computed(() => data.value!.service)
const packages = computed(() => service.value.packages)

const preselect = String(route.query.package ?? '')
const initialPackage =
  packages.value.find((item) => item.id === preselect) ??
  packages.value.find((item) => item.recommended) ??
  packages.value[0]

const form = reactive({
  packageId: initialPackage?.id ?? '',
  projectName: '',
  brief: '',
  usageNote: '',
  budget: initialPackage?.price ?? 0,
  durationDays: initialPackage?.deliveryDays ?? 7,
})

const submitting = ref(false)
const errorMessage = ref('')
const created = ref<{ id: string; code: string } | null>(null)

const priceFormatter = new Intl.NumberFormat('th-TH')
const selectedPackage = computed(
  () => packages.value.find((item) => item.id === form.packageId) ?? initialPackage,
)

const isOwnService = computed(
  () => Boolean(user.value && user.value.username === service.value.creator.username),
)

const budgetPresets = computed(() => {
  const base = selectedPackage.value?.price ?? 0
  return [
    { label: `ตามแพ็กเกจ ฿${priceFormatter.format(base)}`, value: base },
    { label: `+10% ฿${priceFormatter.format(Math.round(base * 1.1))}`, value: Math.round(base * 1.1) },
    { label: `+25% ฿${priceFormatter.format(Math.round(base * 1.25))}`, value: Math.round(base * 1.25) },
  ]
})

useHead(() => ({
  title: `ส่งคำขอจ้าง ${service.value.title} — PfoBoard`,
}))

function choosePackage(item: ServicePackage) {
  form.packageId = item.id
  form.budget = item.price
  form.durationDays = item.deliveryDays
}

function validate(): string | null {
  if (!form.packageId) return 'กรุณาเลือกแพ็กเกจ'
  if (form.projectName.trim().length < 2) return 'กรุณากรอกชื่อโปรเจกต์อย่างน้อย 2 ตัวอักษร'
  if (form.brief.trim().length < 10) return 'กรุณาอธิบายรายละเอียดโปรเจกต์อย่างน้อย 10 ตัวอักษร'
  if (!Number.isFinite(form.budget) || form.budget < 100) return 'งบประมาณต้องอย่างน้อย 100 บาท'
  if (!Number.isFinite(form.durationDays) || form.durationDays < 1) {
    return 'ระยะเวลาต้องอย่างน้อย 1 วัน'
  }
  return null
}

async function submit() {
  errorMessage.value = ''
  const validationError = validate()
  if (validationError) {
    errorMessage.value = validationError
    return
  }

  submitting.value = true
  try {
    created.value = await $fetch<{ id: string; code: string }>('/api/quote-requests', {
      method: 'POST',
      body: {
        serviceId: service.value.id,
        packageId: form.packageId,
        projectName: form.projectName.trim(),
        brief: form.brief.trim(),
        usageNote: form.usageNote.trim(),
        budget: Number(form.budget),
        durationDays: Number(form.durationDays),
      },
    })
  } catch (error) {
    errorMessage.value = getApiErrorMessage(error, 'ส่งคำขอไม่สำเร็จ กรุณาลองใหม่อีกครั้ง')
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
    <!-- Success -->
    <section
      v-if="created"
      class="mx-auto flex max-w-xl flex-col items-center gap-4 rounded-md border border-outline-variant bg-surface-container-low p-8 text-center shadow-sm"
    >
      <span class="material-symbols-outlined text-headline-lg text-success" aria-hidden="true">
        check_circle
      </span>
      <h1 class="font-headline text-headline-md text-on-surface">ส่งคำขอจ้างงานแล้ว</h1>
      <p class="font-body text-body-md text-on-surface-variant">
        รหัสคำขอ <span class="font-mono text-mono-md text-primary">{{ created.code }}</span> —
        ครีเอเตอร์จะตรวจสอบบรีฟและตอบกลับโดยเร็ว
      </p>
      <p class="rounded bg-surface-container px-4 py-2 font-body text-body-md text-on-surface">
        {{ service.creator.name }} • {{ service.title }}
      </p>
      <div class="flex flex-wrap items-center justify-center gap-3">
        <NuxtLink
          to="/dashboard"
          class="inline-flex items-center justify-center rounded bg-primary px-5 py-2.5 font-label text-label-md text-on-primary transition-colors hover:bg-secondary"
        >
          ไปที่แดชบอร์ด
        </NuxtLink>
        <NuxtLink
          :to="`/services/${service.id}`"
          class="inline-flex items-center justify-center rounded border border-primary bg-surface-container-low px-5 py-2.5 font-label text-label-md text-primary transition-colors hover:bg-primary-container"
        >
          กลับไปหน้าบริการ
        </NuxtLink>
      </div>
    </section>

    <template v-else>
      <header class="mb-6 flex flex-col gap-1">
        <NuxtLink
          :to="`/services/${service.id}`"
          class="inline-flex items-center gap-1.5 self-start font-label text-label-md text-on-surface-variant transition-colors hover:text-primary"
        >
          <span class="material-symbols-outlined text-title-md" aria-hidden="true">arrow_back</span>
          <span>กลับไปหน้าบริการ</span>
        </NuxtLink>
        <h1 class="mt-1 font-headline text-headline-lg text-on-surface">ส่งคำขอใบเสนอราคา</h1>
        <p class="font-body text-body-md text-on-surface-variant">
          บอกขอบเขตงานและงบประมาณ ครีเอเตอร์จะตอบกลับพร้อมใบเสนอราคาและงวดงาน
        </p>
      </header>

      <div class="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        <form
          class="flex flex-col gap-6 rounded-md border border-outline-variant bg-surface-container-low p-6 shadow-sm sm:p-8 lg:col-span-7"
          @submit.prevent="submit"
        >
          <div v-if="isOwnService" class="rounded border border-error/40 bg-error-container px-4 py-3 font-body text-body-md text-on-error-container">
            นี่คือบริการของคุณเอง — ไม่สามารถส่งคำขอจ้างงานให้ตัวเองได้
          </div>

          <!-- Package -->
          <div class="flex flex-col gap-2">
            <span class="font-label text-label-md text-on-surface">ขอบเขตงานที่ต้องการ</span>
            <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label
                v-for="item in packages"
                :key="item.id"
                class="flex cursor-pointer items-start gap-3 rounded border p-3.5"
                :class="
                  form.packageId === item.id
                    ? 'border-2 border-primary bg-surface-container-lowest'
                    : 'border-outline-variant bg-surface-container-lowest hover:border-primary'
                "
              >
                <input
                  type="radio"
                  name="package"
                  :value="item.id"
                  :checked="form.packageId === item.id"
                  class="mt-0.5 text-primary focus:ring-primary"
                  @change="choosePackage(item)"
                >
                <span class="flex flex-col gap-0.5">
                  <span class="font-label text-label-md text-on-surface">{{ item.name }}</span>
                  <span class="font-body text-body-md text-on-surface-variant">
                    ฿{{ priceFormatter.format(item.price) }} · {{ item.deliveryDays }} วัน
                  </span>
                </span>
              </label>
            </div>
          </div>

          <!-- Project -->
          <div class="flex flex-col gap-1.5">
            <label for="project-name" class="font-label text-label-md text-on-surface">ชื่อโปรเจกต์หรือแบรนด์</label>
            <input
              id="project-name"
              v-model="form.projectName"
              type="text"
              maxlength="80"
              placeholder="เช่น ร้านกาแฟคั่วอ่อนเชียงใหม่"
              class="w-full rounded border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-1 focus:ring-primary"
            >
          </div>

          <div class="flex flex-col gap-1.5">
            <label for="project-brief" class="font-label text-label-md text-on-surface">รายละเอียดโปรเจกต์</label>
            <textarea
              id="project-brief"
              v-model="form.brief"
              rows="4"
              maxlength="1000"
              placeholder="อธิบายแบรนด์ กลุ่มลูกค้าเป้าหมาย โทนสี หรือชิ้นงานที่ต้องการผลิต"
              class="w-full rounded border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-1 focus:ring-primary"
            />
            <span class="self-end font-body text-label-sm tabular-nums text-on-surface-variant">
              {{ form.brief.length }} / 1000
            </span>
          </div>

          <!-- Budget -->
          <div class="flex flex-col gap-2">
            <label for="project-budget" class="font-label text-label-md text-on-surface">งบประมาณโดยประมาณ (บาท)</label>
            <div class="flex flex-wrap gap-2">
              <button
                v-for="preset in budgetPresets"
                :key="preset.value"
                type="button"
                class="rounded-full border px-3 py-1.5 font-label text-label-sm transition-colors"
                :class="
                  Number(form.budget) === preset.value
                    ? 'border-primary bg-primary-container text-on-primary-container'
                    : 'border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:border-primary'
                "
                @click="form.budget = preset.value"
              >
                {{ preset.label }}
              </button>
            </div>
            <input
              id="project-budget"
              v-model.number="form.budget"
              type="number"
              min="100"
              max="1000000"
              step="100"
              class="w-full rounded border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 font-body text-body-md tabular-nums text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
            >
          </div>

          <!-- Timeline & Usage -->
          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div class="flex flex-col gap-1.5">
              <label for="project-duration" class="font-label text-label-md text-on-surface">ระยะเวลาที่ต้องการ (วัน)</label>
              <input
                id="project-duration"
                v-model.number="form.durationDays"
                type="number"
                min="1"
                max="365"
                class="w-full rounded border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 font-body text-body-md tabular-nums text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
              >
            </div>
            <div class="flex flex-col gap-1.5">
              <label for="project-usage" class="font-label text-label-md text-on-surface">การนำไปใช้งาน</label>
              <input
                id="project-usage"
                v-model="form.usageNote"
                type="text"
                maxlength="200"
                placeholder="เช่น สื่อสิ่งพิมพ์และโซเชียลมีเดีย"
                class="w-full rounded border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-1 focus:ring-primary"
              >
            </div>
          </div>

          <div
            v-if="errorMessage"
            role="alert"
            class="rounded-[6px] border border-error/40 bg-error-container px-4 py-2.5 font-body text-body-md text-on-error-container"
          >
            {{ errorMessage }}
          </div>

          <div class="flex items-center justify-end gap-3 border-t border-outline-variant/60 pt-4">
            <NuxtLink
              :to="`/services/${service.id}`"
              class="inline-flex items-center justify-center rounded border border-primary bg-surface-container-low px-5 py-2.5 font-label text-label-md text-primary transition-colors hover:bg-primary-container"
            >
              ยกเลิก
            </NuxtLink>
            <button
              type="submit"
              :disabled="submitting || isOwnService"
              class="inline-flex items-center justify-center gap-2 rounded bg-primary px-6 py-2.5 font-label text-label-md text-on-primary shadow-sm transition-colors hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-60"
            >
              {{ submitting ? 'กำลังส่ง…' : 'ส่งคำขอใบเสนอราคา' }}
              <span class="material-symbols-outlined text-title-md" aria-hidden="true">send</span>
            </button>
          </div>
        </form>

        <!-- Aside -->
        <aside class="flex flex-col gap-5 lg:col-span-5">
          <section class="overflow-hidden rounded-md border border-outline-variant bg-surface-container-low shadow-sm">
            <img :src="service.coverImage" :alt="service.title" class="h-48 w-full object-cover">
            <div class="flex flex-col gap-4 p-5">
              <div class="flex flex-col gap-1">
                <span class="font-label text-label-sm text-primary">บริการที่เลือก</span>
                <h2 class="font-headline text-headline-sm text-on-surface">{{ service.title }}</h2>
                <p class="font-body text-body-md text-on-surface-variant">
                  {{ selectedPackage?.name }} • ฿{{ priceFormatter.format(selectedPackage?.price ?? 0) }} •
                  {{ selectedPackage?.deliveryDays ?? 0 }} วัน
                </p>
              </div>
              <div class="flex items-center gap-3 border-t border-outline-variant/60 pt-4">
                <UserAvatar :name="service.creator.name" :src="service.creator.avatarUrl" size="md" />
                <div class="flex flex-col">
                  <span class="font-title text-title-md text-on-surface">{{ service.creator.name }}</span>
                  <span class="font-body text-body-md text-on-surface-variant">
                    ★ {{ service.rating.toFixed(1) }} ({{ service.reviewCount }} รีวิว) •
                    {{ service.creator.responseTime }}
                  </span>
                </div>
              </div>
            </div>
          </section>

          <section class="flex flex-col gap-3 rounded-md border border-outline-variant bg-surface-container-low p-5">
            <h3 class="font-title text-title-md text-on-surface">ขั้นตอนหลังจากส่งคำขอ</h3>
            <ul class="flex flex-col gap-2.5 font-body text-body-md text-on-surface-variant">
              <li class="flex items-start gap-2.5">
                <span class="material-symbols-outlined shrink-0 text-title-md text-primary" aria-hidden="true">looks_one</span>
                <span>ครีเอเตอร์ตรวจสอบบรีฟและส่งใบเสนอราคาพร้อมงวดงาน</span>
              </li>
              <li class="flex items-start gap-2.5">
                <span class="material-symbols-outlined shrink-0 text-title-md text-primary" aria-hidden="true">looks_two</span>
                <span>ชำระเงินมัดจำเข้าบัญชีกลางของ PfoBoard อย่างปลอดภัย</span>
              </li>
              <li class="flex items-start gap-2.5">
                <span class="material-symbols-outlined shrink-0 text-title-md text-primary" aria-hidden="true">looks_3</span>
                <span>ติดตามความคืบหน้าและตรวจรับงานทีละงวด</span>
              </li>
            </ul>
          </section>
        </aside>
      </div>
    </template>
  </div>
</template>
