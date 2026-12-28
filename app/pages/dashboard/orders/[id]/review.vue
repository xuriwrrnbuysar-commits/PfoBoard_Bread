<script setup lang="ts">
import type { OrderDetailResponse } from '#shared/types/order'

definePageMeta({ middleware: 'auth' })

const route = useRoute()
const orderId = computed(() => String(route.params.id ?? ''))

const { data, error } = await useFetch<OrderDetailResponse>(() => `/api/orders/${orderId.value}`)

if (error.value || !data.value) {
  throw createError({
    statusCode: error.value?.statusCode ?? 404,
    statusMessage: 'ไม่พบคำสั่งจ้างนี้',
    fatal: true,
  })
}

const order = computed(() => data.value!.order)

if (order.value.viewerRole === 'creator' || order.value.status !== 'completed') {
  throw createError({
    statusCode: 404,
    statusMessage: 'ยังไม่สามารถให้คะแนนคำสั่งจ้างนี้ได้',
    fatal: true,
  })
}

const submitted = ref(order.value.reviewed)
const submitting = ref(false)
const errorMessage = ref('')

const form = reactive({
  rating: 5,
  quality: 5,
  communication: 5,
  punctuality: 5,
  tags: [] as string[],
  comment: '',
})

const praiseTags = ['งานประณีตตรงสไตล์', 'สื่อสารเข้าใจง่าย', 'ส่งมอบตรงเวลา', 'ปรับแก้ไว']

function toggleTag(tag: string) {
  form.tags = form.tags.includes(tag)
    ? form.tags.filter((item) => item !== tag)
    : [...form.tags, tag]
}

function starStyle(value: number, index: number) {
  return value >= index ? "'FILL' 1" : "'FILL' 0"
}

async function submitReview() {
  errorMessage.value = ''
  submitting.value = true
  try {
    await $fetch(`/api/orders/${order.value.id}/review`, {
      method: 'POST',
      body: {
        rating: form.rating,
        quality: form.quality,
        communication: form.communication,
        punctuality: form.punctuality,
        tags: form.tags,
        comment: form.comment.trim(),
      },
    })
    submitted.value = true
  } catch (error) {
    errorMessage.value = getApiErrorMessage(error, 'ส่งรีวิวไม่สำเร็จ')
  } finally {
    submitting.value = false
  }
}

useHead(() => ({ title: `ให้คะแนนคำสั่งจ้าง ${order.value.code} — PfoBoard` }))
</script>

<template>
  <div class="mx-auto flex max-w-2xl flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
    <NuxtLink
      :to="`/dashboard/orders/${order.id}`"
      class="inline-flex items-center gap-1.5 self-start font-label text-label-md text-on-surface-variant transition-colors hover:text-primary"
    >
      <span class="material-symbols-outlined text-title-md" aria-hidden="true">arrow_back</span>
      <span>กลับไปคำสั่งจ้าง</span>
    </NuxtLink>

    <!-- Success -->
    <section
      v-if="submitted"
      class="flex flex-col items-center gap-4 rounded-md border border-outline-variant bg-surface-container-low p-8 text-center shadow-sm"
    >
      <span class="material-symbols-outlined text-headline-lg text-success" aria-hidden="true">
        check_circle
      </span>
      <h1 class="font-headline text-headline-md text-on-surface">ขอบคุณสำหรับรีวิว</h1>
      <p class="font-body text-body-md text-on-surface-variant">
        ความคิดเห็นของคุณช่วยให้ครีเอเตอร์พัฒนาผลงานและช่วยให้ผู้ว่าจ้างคนอื่นตัดสินใจได้ง่ายขึ้น
      </p>
      <div class="flex flex-wrap justify-center gap-3">
        <NuxtLink
          :to="`/dashboard/orders/${order.id}`"
          class="inline-flex items-center justify-center rounded bg-primary px-5 py-2.5 font-label text-label-md text-on-primary transition-colors hover:bg-secondary"
        >
          กลับไปคำสั่งจ้าง
        </NuxtLink>
        <NuxtLink
          to="/dashboard/notifications"
          class="inline-flex items-center justify-center rounded border border-primary bg-surface-container-low px-5 py-2.5 font-label text-label-md text-primary transition-colors hover:bg-primary-container"
        >
          ดูการแจ้งเตือน
        </NuxtLink>
      </div>
    </section>

    <template v-else>
      <header class="flex flex-col gap-1">
        <h1 class="font-headline text-headline-lg text-on-surface">ให้คะแนนและเขียนรีวิว</h1>
        <p class="font-body text-body-md text-on-surface-variant">
          ความคิดเห็นของคุณช่วยให้ครีเอเตอร์พัฒนาผลงานและช่วยให้ผู้ว่าจ้างคนอื่นตัดสินใจได้ง่ายขึ้น
        </p>
      </header>

      <!-- Order summary -->
      <div class="flex items-center justify-between gap-4 rounded-md border border-outline-variant bg-surface-container-low p-4">
        <div class="flex items-center gap-3.5">
          <img
            v-if="order.service?.coverImage"
            :src="order.service.coverImage"
            :alt="order.title"
            class="h-12 w-16 shrink-0 rounded-sm object-cover"
          >
          <div class="flex flex-col">
            <span class="font-title text-title-md text-on-surface">{{ order.title }}</span>
            <span class="font-body text-body-md text-on-surface-variant">
              {{ order.creator.name }} · รหัส #{{ order.code }}
            </span>
          </div>
        </div>
        <span class="shrink-0 rounded-full bg-success-container px-2.5 py-1 font-label text-label-sm text-on-success-container">
          เสร็จสิ้น
        </span>
      </div>

      <form
        class="flex flex-col gap-6 rounded-md border border-outline-variant bg-surface-container-low p-6 shadow-sm sm:p-8"
        @submit.prevent="submitReview"
      >
        <!-- Overall -->
        <div class="flex flex-col gap-2">
          <span class="font-label text-label-md text-on-surface">ความพึงพอใจโดยรวม</span>
          <div class="flex items-center gap-1.5 text-primary">
            <button
              v-for="index in 5"
              :key="index"
              type="button"
              class="transition-transform hover:scale-110"
              :aria-label="`ให้ ${index} ดาว`"
              @click="form.rating = index"
            >
              <span
                class="material-symbols-outlined text-headline-lg"
                :style="{ fontVariationSettings: starStyle(form.rating, index) }"
                aria-hidden="true"
              >
                star
              </span>
            </button>
            <span class="ml-2 font-headline text-headline-sm tabular-nums text-on-surface">
              {{ form.rating.toFixed(1) }} / 5.0
            </span>
          </div>
        </div>

        <!-- Aspects -->
        <div class="grid grid-cols-1 gap-3 border-t border-outline-variant/60 pt-4 sm:grid-cols-3">
          <div
            v-for="aspect in [
              { key: 'quality' as const, label: 'คุณภาพผลงาน' },
              { key: 'communication' as const, label: 'การสื่อสาร' },
              { key: 'punctuality' as const, label: 'ตรงต่อเวลา' },
            ]"
            :key="aspect.key"
            class="flex flex-col gap-1 rounded bg-surface-container p-3.5"
          >
            <span class="font-label text-label-sm text-on-surface-variant">{{ aspect.label }}</span>
            <div class="flex items-center gap-0.5 text-primary">
              <button
                v-for="index in 5"
                :key="index"
                type="button"
                :aria-label="`${aspect.label} ${index} ดาว`"
                @click="form[aspect.key] = index"
              >
                <span
                  class="material-symbols-outlined text-title-md"
                  :style="{ fontVariationSettings: starStyle(form[aspect.key], index) }"
                  aria-hidden="true"
                >
                  star
                </span>
              </button>
              <span class="ml-1 font-headline text-headline-sm tabular-nums text-on-surface">
                {{ form[aspect.key] }}
              </span>
            </div>
          </div>
        </div>

        <!-- Tags -->
        <div class="flex flex-col gap-2">
          <span class="font-label text-label-md text-on-surface">จุดเด่นที่ประทับใจ</span>
          <div class="flex flex-wrap gap-2">
            <button
              v-for="tag in praiseTags"
              :key="tag"
              type="button"
              class="rounded-full border px-3 py-1.5 font-label text-label-sm transition-colors"
              :class="
                form.tags.includes(tag)
                  ? 'border-primary bg-primary-container text-on-primary-container'
                  : 'border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:border-primary'
              "
              @click="toggleTag(tag)"
            >
              {{ tag }}
            </button>
          </div>
        </div>

        <!-- Comment -->
        <div class="flex flex-col gap-1.5">
          <label for="review-comment" class="font-label text-label-md text-on-surface">
            ความคิดเห็นของคุณ
          </label>
          <textarea
            id="review-comment"
            v-model="form.comment"
            rows="4"
            maxlength="1000"
            placeholder="เล่าประสบการณ์การทำงานกับครีเอเตอร์ท่านนี้..."
            class="w-full rounded border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-1 focus:ring-primary"
          />
          <span class="self-end font-body text-label-sm tabular-nums text-on-surface-variant">
            {{ form.comment.length }} / 1000
          </span>
        </div>

        <div
          v-if="errorMessage"
          role="alert"
          class="rounded-[6px] border border-error/40 bg-error-container px-4 py-2.5 font-body text-body-md text-on-error-container"
        >
          {{ errorMessage }}
        </div>

        <div class="flex items-center justify-end gap-3 border-t border-outline-variant/60 pt-2">
          <NuxtLink
            :to="`/dashboard/orders/${order.id}`"
            class="inline-flex items-center justify-center rounded border border-primary bg-surface-container-low px-5 py-2.5 font-label text-label-md text-primary transition-colors hover:bg-primary-container"
          >
            ข้ามไปก่อน
          </NuxtLink>
          <button
            type="submit"
            :disabled="submitting"
            class="inline-flex items-center justify-center gap-2 rounded bg-primary px-6 py-2.5 font-label text-label-md text-on-primary shadow-sm transition-colors hover:bg-secondary disabled:opacity-60"
          >
            {{ submitting ? 'กำลังส่ง…' : 'ส่งรีวิว' }}
          </button>
        </div>
      </form>
    </template>
  </div>
</template>
