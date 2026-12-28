<script setup lang="ts">
import type { CheckoutResponse, PaymentMethod } from '#shared/types/escrow'

definePageMeta({ middleware: 'auth' })

const route = useRoute()
const orderId = computed(() => String(route.params.id ?? ''))

const { data, error, refresh } = await useFetch<CheckoutResponse>(
  () => `/api/orders/${orderId.value}/checkout`,
)

if (error.value || !data.value) {
  throw createError({
    statusCode: error.value?.statusCode ?? 404,
    statusMessage: 'ไม่พบข้อมูลการชำระเงินของคำสั่งจ้างนี้',
    fatal: true,
  })
}

const order = computed(() => data.value!.order)
const stage = computed(() => data.value!.stage)
const payment = computed(() => data.value!.payment)

useHead(() => ({
  title: `ชำระเงินคำสั่งจ้าง ${order.value.code} — PfoBoard`,
}))

const priceFormatter = new Intl.NumberFormat('th-TH')

const methods: Array<{ id: PaymentMethod; label: string; note: string }> = [
  { id: 'promptpay', label: 'พร้อมเพย์ (Thai QR PromptPay)', note: 'ฟรีค่าธรรมเนียม' },
  { id: 'card', label: 'บัตรเครดิต / เดบิต', note: 'Visa / Mastercard' },
  { id: 'bank', label: 'โอนผ่านแอปธนาคาร', note: 'ตรวจสอบสลิปอัตโนมัติ' },
]

const method = ref<PaymentMethod>('promptpay')
const paying = ref(false)
const payError = ref('')

const methodLabels: Record<PaymentMethod, string> = {
  promptpay: 'พร้อมเพย์ (Thai QR PromptPay)',
  card: 'บัตรเครดิต / เดบิต',
  bank: 'โอนผ่านแอปธนาคาร',
}

const paymentStatusLabels: Record<string, string> = {
  pending: 'รอชำระเงิน',
  held: 'เงินอยู่ในบัญชีกลาง',
  released: 'โอนให้ครีเอเตอร์แล้ว',
  refunded: 'คืนเงินแล้ว',
}

function paidAtLabel(value: string): string {
  return new Intl.DateTimeFormat('th-TH', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

const canPay = computed(
  () =>
    order.value.status === 'in_progress' &&
    order.value.viewerRole === 'client' &&
    !payment.value,
)

async function confirmPayment() {
  if (!canPay.value || paying.value) return

  paying.value = true
  payError.value = ''

  try {
    await $fetch(`/api/orders/${orderId.value}/checkout`, {
      method: 'POST',
      body: { method: method.value },
    })
    await refresh()
  } catch (err) {
    payError.value = getApiErrorMessage(err, 'ยืนยันการชำระเงินไม่สำเร็จ')
  } finally {
    paying.value = false
  }
}
</script>

<template>
  <div class="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
    <NuxtLink
      :to="`/dashboard/orders/${order.id}`"
      class="inline-flex items-center gap-1.5 self-start font-label text-label-md text-on-surface-variant transition-colors hover:text-primary"
    >
      <span class="material-symbols-outlined text-title-md" aria-hidden="true">arrow_back</span>
      <span>กลับไปคำสั่งจ้าง</span>
    </NuxtLink>

    <header class="flex flex-col gap-1">
      <h1 class="font-headline text-headline-lg text-on-surface">ชำระเงินมัดจำเข้าบัญชีกลาง</h1>
      <p class="font-body text-body-md text-on-surface-variant">
        เงินมัดจำจะถูกเก็บรักษาในระบบอย่างปลอดภัย จนกว่าคุณจะอนุมัติงานในแต่ละงวด
      </p>
    </header>

    <!-- Already paid / not allowed states -->
    <section
      v-if="payment"
      class="flex flex-col items-center gap-4 rounded-md border border-outline-variant bg-surface-container-low p-8 text-center shadow-sm"
    >
      <span class="material-symbols-outlined text-headline-lg text-success" aria-hidden="true">
        verified
      </span>
      <h2 class="font-headline text-headline-md text-on-surface">
        ชำระเงินงวดที่ {{ payment.stage }} เรียบร้อยแล้ว
      </h2>
      <p class="font-body text-body-md text-on-surface-variant">
        {{ paymentStatusLabels[payment.status] ?? 'ชำระเงินแล้ว' }} · รหัสการชำระเงิน
        <span class="font-mono text-mono-sm">{{ payment.code }}</span>
      </p>
      <div class="grid w-full max-w-md grid-cols-2 gap-3 rounded border border-outline-variant bg-surface-container-lowest p-4 text-left font-body text-body-md">
        <span class="text-on-surface-variant">ยอดมัดจำ</span>
        <span class="text-right tabular-nums text-on-surface">
          ฿{{ priceFormatter.format(payment.amount) }}
        </span>
        <span class="text-on-surface-variant">ค่าธรรมเนียมระบบ</span>
        <span class="text-right tabular-nums text-on-surface">
          ฿{{ priceFormatter.format(payment.fee) }}
        </span>
        <span class="font-label text-label-md text-on-surface">ยอดชำระสุทธิ</span>
        <span class="text-right font-label text-label-md tabular-nums text-primary">
          ฿{{ priceFormatter.format(payment.total) }}
        </span>
        <span class="text-on-surface-variant">ช่องทางชำระเงิน</span>
        <span class="text-right text-on-surface">{{ methodLabels[payment.method] }}</span>
        <span v-if="payment.paidAt" class="text-on-surface-variant">ชำระเมื่อ</span>
        <span v-if="payment.paidAt" class="text-right text-on-surface">
          {{ paidAtLabel(payment.paidAt) }}
        </span>
      </div>
      <div class="flex flex-wrap justify-center gap-3">
        <NuxtLink
          :to="`/dashboard/orders/${order.id}/workspace`"
          class="inline-flex items-center justify-center rounded bg-primary px-5 py-2.5 font-label text-label-md text-on-primary transition-colors hover:bg-secondary"
        >
          ไปที่พื้นที่ทำงาน
        </NuxtLink>
        <NuxtLink
          to="/dashboard/notifications?tab=transactions"
          class="inline-flex items-center justify-center rounded border border-primary bg-surface-container-low px-5 py-2.5 font-label text-label-md text-primary transition-colors hover:bg-primary-container"
        >
          ดูประวัติการชำระเงิน
        </NuxtLink>
      </div>
    </section>

    <section
      v-else-if="order.status !== 'in_progress'"
      class="flex flex-col items-center gap-3 rounded-md border border-outline-variant bg-surface-container-low p-8 text-center"
    >
      <span class="material-symbols-outlined text-headline-lg text-on-surface-variant" aria-hidden="true">
        hourglass_empty
      </span>
      <p class="font-body text-body-md text-on-surface-variant">
        คำสั่งจ้างนี้ยังไม่อยู่ในระหว่างดำเนินการ จึงยังไม่เปิดให้ชำระเงิน
      </p>
      <NuxtLink
        :to="`/dashboard/orders/${order.id}`"
        class="font-label text-label-md text-primary hover:underline"
      >
        กลับไปดูรายละเอียดคำสั่งจ้าง
      </NuxtLink>
    </section>

    <section
      v-else-if="order.viewerRole !== 'client'"
      class="flex flex-col items-center gap-3 rounded-md border border-outline-variant bg-surface-container-low p-8 text-center"
    >
      <span class="material-symbols-outlined text-headline-lg text-on-surface-variant" aria-hidden="true">
        lock
      </span>
      <p class="font-body text-body-md text-on-surface-variant">
        เฉพาะผู้ว่าจ้างเท่านั้นที่สามารถชำระเงินมัดจำได้
      </p>
      <NuxtLink
        :to="`/dashboard/orders/${order.id}`"
        class="font-label text-label-md text-primary hover:underline"
      >
        กลับไปดูรายละเอียดคำสั่งจ้าง
      </NuxtLink>
    </section>

    <!-- Checkout -->
    <div v-else class="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
      <!-- Payment methods -->
      <section
        aria-labelledby="payment-method-heading"
        class="flex flex-col gap-5 rounded-md border border-outline-variant bg-surface-container-low p-6 shadow-sm lg:col-span-7"
      >
        <h2 id="payment-method-heading" class="font-headline text-headline-sm text-on-surface">
          เลือกช่องทางชำระเงิน
        </h2>

        <div class="flex flex-col gap-3">
          <label
            v-for="item in methods"
            :key="item.id"
            class="flex cursor-pointer items-center justify-between gap-3 rounded border p-4 transition-colors"
            :class="
              method === item.id
                ? 'border-primary bg-surface-container-lowest'
                : 'border-outline-variant bg-surface-container-lowest hover:border-primary'
            "
          >
            <span class="flex items-center gap-3">
              <input
                v-model="method"
                type="radio"
                name="pay-method"
                :value="item.id"
                class="text-primary focus:ring-primary"
              >
              <span class="font-label text-label-md text-on-surface">{{ item.label }}</span>
            </span>
            <span
              class="font-label text-label-sm"
              :class="item.id === 'promptpay' ? 'text-success' : 'font-body text-body-md text-on-surface-variant'"
            >
              {{ item.note }}
            </span>
          </label>
        </div>

        <!-- PromptPay QR -->
        <div
          v-if="method === 'promptpay'"
          class="flex flex-col items-center justify-center gap-3 rounded-md bg-surface-container p-6 text-center"
        >
          <div class="flex flex-col items-center gap-2.5 rounded-md border border-outline-variant bg-surface-container-lowest p-4 shadow-sm">
            <div class="rounded bg-primary px-3 py-1 font-label text-label-sm text-on-primary">
              Thai QR PromptPay
            </div>
            <svg viewBox="0 0 120 120" class="h-36 w-36 text-on-surface" aria-label="คิวอาร์โค้ดสำหรับชำระเงิน">
              <rect x="8" y="8" width="32" height="32" fill="none" stroke="currentColor" stroke-width="6" />
              <rect x="17" y="17" width="14" height="14" fill="currentColor" />
              <rect x="80" y="8" width="32" height="32" fill="none" stroke="currentColor" stroke-width="6" />
              <rect x="89" y="17" width="14" height="14" fill="currentColor" />
              <rect x="8" y="80" width="32" height="32" fill="none" stroke="currentColor" stroke-width="6" />
              <rect x="17" y="89" width="14" height="14" fill="currentColor" />
              <rect x="48" y="12" width="8" height="8" fill="currentColor" />
              <rect x="64" y="12" width="8" height="8" fill="currentColor" />
              <rect x="48" y="28" width="16" height="8" fill="currentColor" />
              <rect x="12" y="52" width="12" height="8" fill="currentColor" />
              <rect x="32" y="48" width="8" height="16" fill="currentColor" />
              <rect x="48" y="48" width="24" height="24" fill="currentColor" />
              <rect x="54" y="54" width="12" height="12" fill="#FFFBFF" />
              <rect x="80" y="52" width="12" height="8" fill="currentColor" />
              <rect x="100" y="48" width="12" height="12" fill="currentColor" />
              <rect x="48" y="80" width="8" height="12" fill="currentColor" />
              <rect x="64" y="84" width="12" height="8" fill="currentColor" />
              <rect x="84" y="80" width="12" height="12" fill="currentColor" />
              <rect x="104" y="80" width="8" height="24" fill="currentColor" />
              <rect x="48" y="100" width="16" height="12" fill="currentColor" />
              <rect x="76" y="100" width="20" height="12" fill="currentColor" />
            </svg>
            <span class="font-mono text-mono-sm tabular-nums text-on-surface-variant">
              ยอดชำระ ฿{{ priceFormatter.format(stage.total) }}
            </span>
          </div>
          <p class="font-body text-body-md text-on-surface">
            สแกนคิวอาร์โค้ดด้วยแอปธนาคารเพื่อชำระเงินมัดจำงวดที่ {{ stage.number }}
          </p>
        </div>

        <div
          v-else
          class="flex flex-col items-center justify-center gap-2 rounded-md bg-surface-container p-6 text-center"
        >
          <span class="material-symbols-outlined text-headline-lg text-primary" aria-hidden="true">
            {{ method === 'card' ? 'credit_card' : 'account_balance' }}
          </span>
          <p class="font-body text-body-md text-on-surface">
            {{
              method === 'card'
                ? 'ชำระผ่านบัตรเครดิต / เดบิตที่รองรับ Visa และ Mastercard'
                : 'โอนเงินผ่านแอปธนาคาร ระบบจะตรวจสอบรายการให้อัตโนมัติ'
            }}
          </p>
          <span class="font-mono text-mono-sm tabular-nums text-on-surface-variant">
            ยอดชำระ ฿{{ priceFormatter.format(stage.total) }}
          </span>
        </div>
      </section>

      <!-- Order summary -->
      <aside
        aria-labelledby="summary-heading"
        class="flex flex-col gap-5 rounded-md border border-outline-variant bg-surface-container-low p-6 shadow-sm lg:col-span-5"
      >
        <h2 id="summary-heading" class="font-headline text-headline-sm text-on-surface">
          สรุปคำสั่งจ้าง #{{ order.code }}
        </h2>

        <div class="flex items-center gap-3 rounded bg-surface-container p-3">
          <img
            v-if="order.coverImage"
            :src="order.coverImage"
            :alt="order.title"
            class="h-10 w-14 shrink-0 rounded-sm object-cover"
          >
          <div class="flex min-w-0 flex-col">
            <span class="truncate font-title text-title-md text-on-surface">{{ order.title }}</span>
            <span class="font-body text-body-md text-on-surface-variant">
              โดย {{ order.creatorName }}
            </span>
          </div>
        </div>

        <div class="flex flex-col gap-2 border-b border-outline-variant/60 pb-4">
          <div class="flex justify-between gap-2">
            <span class="font-body text-body-md text-on-surface-variant">ครีเอเตอร์</span>
            <span class="flex items-center gap-2 font-label text-label-md text-on-surface">
              <img
                v-if="order.creatorAvatarUrl"
                :src="order.creatorAvatarUrl"
                :alt="order.creatorName"
                class="h-5 w-5 rounded-full object-cover"
              >
              {{ order.creatorName }}
            </span>
          </div>
          <div class="flex justify-between gap-2">
            <span class="font-body text-body-md text-on-surface-variant">งวดที่ชำระ</span>
            <span class="font-label text-label-md text-on-surface">
              งวดที่ {{ stage.number }} (มัดจำ)
            </span>
          </div>
        </div>

        <div class="flex flex-col gap-2">
          <div class="flex justify-between gap-2">
            <span class="font-body text-body-md text-on-surface-variant">ยอดมัดจำ</span>
            <span class="font-mono text-mono-sm tabular-nums text-on-surface">
              ฿{{ priceFormatter.format(stage.amount) }}
            </span>
          </div>
          <div class="flex justify-between gap-2">
            <span class="font-body text-body-md text-on-surface-variant">ค่าธรรมเนียมระบบ (3%)</span>
            <span class="font-mono text-mono-sm tabular-nums text-on-surface">
              ฿{{ priceFormatter.format(stage.fee) }}
            </span>
          </div>
          <div class="flex justify-between gap-2 border-t border-outline-variant/60 pt-2">
            <span class="font-headline text-headline-sm text-on-surface">ยอดชำระสุทธิ</span>
            <span class="font-headline text-headline-sm tabular-nums text-primary">
              ฿{{ priceFormatter.format(stage.total) }}
            </span>
          </div>
        </div>

        <div
          v-if="payError"
          role="alert"
          class="rounded-[6px] border border-error/40 bg-error-container px-4 py-2.5 font-body text-body-md text-on-error-container"
        >
          {{ payError }}
        </div>

        <button
          type="button"
          :disabled="paying"
          class="inline-flex w-full items-center justify-center rounded bg-primary px-5 py-2.5 font-label text-label-md text-on-primary shadow-sm transition-colors hover:bg-secondary disabled:opacity-60"
          @click="confirmPayment"
        >
          {{ paying ? 'กำลังยืนยัน…' : `ยืนยันการชำระเงิน ฿${priceFormatter.format(stage.total)}` }}
        </button>

        <div class="flex items-center justify-center gap-2 text-on-surface-variant">
          <span class="material-symbols-outlined text-title-md text-success" aria-hidden="true">
            verified_user
          </span>
          <span class="font-body text-body-md">คุ้มครองโดยระบบบัญชีกลางของ PfoBoard</span>
        </div>
      </aside>
    </div>
  </div>
</template>
