<script setup lang="ts">
import type { ManagedWorkspace } from '#shared/types/manage'

definePageMeta({ middleware: 'auth' })

useHead({ title: 'จัดการผลงานและบริการ — PfoBoard' })

const { user } = useAuth()
const route = useRoute()

const { data, error, refresh } = await useFetch<ManagedWorkspace>('/api/me/portfolios')

if (error.value || !data.value) {
  throw createError({
    statusCode: error.value?.statusCode ?? 500,
    statusMessage: 'โหลดข้อมูลผลงานไม่สำเร็จ',
    fatal: true,
  })
}

const isCreator = computed(() => user.value?.role === 'creator')

const activeTab = ref<'portfolio' | 'services'>(
  route.query.tab === 'services' ? 'services' : 'portfolio',
)

const busyId = ref('')
const notice = ref('')
const errorMessage = ref('')
const priceFormatter = new Intl.NumberFormat('th-TH')

const stats = computed(() => data.value!.stats)
const portfolios = computed(() => data.value!.portfolios)
const services = computed(() => data.value!.services)

function categoryLabel(category: string): string {
  const labels: Record<string, string> = {
    branding: 'ออกแบบโลโก้และแบรนด์',
    packaging: 'บรรจุภัณฑ์และฉลาก',
    uiux: 'เว็บไซต์และ UI/UX',
    illustration: 'ภาพประกอบและกราฟิก',
    photo: 'ถ่ายภาพและตัดต่อวิดีโอ',
    marketing: 'การตลาดและเขียนคอนเทนต์',
  }
  return labels[category] ?? 'งานสร้างสรรค์'
}

async function togglePublished(id: string, next: boolean) {
  busyId.value = id
  notice.value = ''
  errorMessage.value = ''

  try {
    await $fetch(`/api/portfolios/${id}`, {
      method: 'PATCH',
      body: { isActive: next },
    })
    await refresh()
    notice.value = next ? 'เผยแพร่ผลงานแล้ว' : 'ซ่อนผลงานจากบอร์ดแล้ว'
  } catch (error) {
    errorMessage.value = getApiErrorMessage(error, 'อัปเดตสถานะไม่สำเร็จ')
  } finally {
    busyId.value = ''
  }
}

async function remove(id: string, title: string) {
  if (!window.confirm(`ต้องการลบ “${title}” ใช่ไหม? การลบไม่สามารถย้อนกลับได้`)) {
    return
  }

  busyId.value = id
  notice.value = ''
  errorMessage.value = ''

  try {
    await $fetch(`/api/portfolios/${id}`, { method: 'DELETE' })
    await refresh()
    notice.value = 'ลบรายการเรียบร้อยแล้ว'
  } catch (error) {
    errorMessage.value = getApiErrorMessage(error, 'ลบรายการไม่สำเร็จ')
  } finally {
    busyId.value = ''
  }
}
</script>

<template>
  <div class="mx-auto flex max-w-7xl flex-col gap-7 px-4 py-8 sm:px-6 lg:px-8">
    <header class="flex flex-wrap items-center justify-between gap-4">
      <div class="flex flex-col gap-1">
        <h1 class="font-headline text-headline-lg text-on-surface">จัดการผลงานและบริการ</h1>
        <p class="font-body text-body-md text-on-surface-variant">
          อัปเดตพอร์ตโฟลิโอและแพ็กเกจรับงานของคุณให้พร้อมสำหรับผู้ว่าจ้าง
        </p>
      </div>
      <NuxtLink
        to="/dashboard/portfolio/new"
        class="inline-flex items-center justify-center gap-1.5 rounded bg-primary px-5 py-2.5 font-label text-label-md text-on-primary shadow-sm transition-colors hover:bg-secondary"
      >
        <span class="material-symbols-outlined text-title-md" aria-hidden="true">add</span>
        <span>เพิ่มรายการใหม่</span>
      </NuxtLink>
    </header>

    <div
      v-if="!isCreator"
      class="rounded-md border border-error/40 bg-error-container px-4 py-3 font-body text-body-md text-on-error-container"
    >
      หน้าจัดการผลงานใช้ได้เฉพาะบัญชีครีเอเตอร์
      <NuxtLink to="/dashboard" class="font-label underline">กลับไปแดชบอร์ด</NuxtLink>
    </div>

    <template v-else>
      <section class="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div class="flex flex-col gap-1 rounded-md border border-outline-variant bg-surface-container-low p-4">
          <span class="font-label text-label-sm text-on-surface-variant">ผลงานที่เผยแพร่</span>
          <span class="font-headline text-headline-md tabular-nums text-on-surface">
            {{ stats.publishedPortfolios }} ชิ้น
          </span>
        </div>
        <div class="flex flex-col gap-1 rounded-md border border-outline-variant bg-surface-container-low p-4">
          <span class="font-label text-label-sm text-on-surface-variant">บริการที่เปิดรับงาน</span>
          <span class="font-headline text-headline-md tabular-nums text-primary">
            {{ stats.activeServices }} รายการ
          </span>
        </div>
        <div class="flex flex-col gap-1 rounded-md border border-outline-variant bg-surface-container-low p-4">
          <span class="font-label text-label-sm text-on-surface-variant">ยอดเข้าชมรวม</span>
          <span class="font-headline text-headline-md tabular-nums text-on-surface">
            {{ priceFormatter.format(stats.totalViews) }} ครั้ง
          </span>
        </div>
        <div class="flex flex-col gap-1 rounded-md border border-outline-variant bg-surface-container-low p-4">
          <span class="font-label text-label-sm text-on-surface-variant">ถูกใจรวม</span>
          <span class="font-headline text-headline-md tabular-nums text-success">
            {{ priceFormatter.format(stats.totalLikes) }} ครั้ง
          </span>
        </div>
      </section>

      <div class="flex items-center gap-3 border-b border-outline-variant pb-3" role="tablist">
        <button
          type="button"
          role="tab"
          :aria-selected="activeTab === 'portfolio'"
          class="rounded-full px-4 py-1.5 font-label text-label-md transition-colors"
          :class="
            activeTab === 'portfolio'
              ? 'bg-primary text-on-primary'
              : 'border border-outline-variant bg-surface-container-low text-on-surface'
          "
          @click="activeTab = 'portfolio'"
        >
          ผลงานของฉัน ({{ portfolios.length }})
        </button>
        <button
          type="button"
          role="tab"
          :aria-selected="activeTab === 'services'"
          class="rounded-full px-4 py-1.5 font-label text-label-md transition-colors"
          :class="
            activeTab === 'services'
              ? 'bg-primary text-on-primary'
              : 'border border-outline-variant bg-surface-container-low text-on-surface'
          "
          @click="activeTab = 'services'"
        >
          บริการของฉัน ({{ services.length }})
        </button>
      </div>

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

      <section
        v-if="activeTab === 'portfolio'"
        class="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4"
      >
        <article
          v-for="item in portfolios"
          :key="item.id"
          class="flex flex-col overflow-hidden rounded-md border border-outline-variant bg-surface-container-low shadow-sm"
        >
          <img :src="item.coverImage" :alt="item.title" class="aspect-[4/3] w-full object-cover">
          <div class="flex flex-1 flex-col gap-2.5 p-4">
            <div class="flex items-center justify-between gap-2">
              <span class="font-label text-label-sm text-primary">{{ categoryLabel(item.category) }}</span>
              <span
                class="rounded-full px-2 py-0.5 font-label text-label-sm"
                :class="
                  item.isActive
                    ? 'bg-success-container text-on-success-container'
                    : 'bg-accent-container text-on-accent-container'
                "
              >
                {{ item.isActive ? 'เผยแพร่แล้ว' : 'ซ่อนอยู่' }}
              </span>
            </div>
            <h2 class="font-title text-title-md text-on-surface">{{ item.title }}</h2>
            <p class="font-body text-body-md tabular-nums text-on-surface-variant">
              เข้าชม {{ priceFormatter.format(item.views) }} · ♥ {{ priceFormatter.format(item.likes) }}
            </p>
            <div class="mt-auto flex items-center justify-between gap-2 border-t border-outline-variant/60 pt-3">
              <NuxtLink
                :to="`/portfolio/${item.id}`"
                class="font-label text-label-md text-primary hover:text-secondary"
              >
                ดูผลงาน
              </NuxtLink>
              <div class="flex items-center gap-3">
                <button
                  type="button"
                  :disabled="busyId === item.id"
                  class="font-label text-label-md text-on-surface-variant hover:text-primary disabled:opacity-50"
                  @click="togglePublished(item.id, !item.isActive)"
                >
                  {{ item.isActive ? 'ซ่อน' : 'เผยแพร่' }}
                </button>
                <button
                  type="button"
                  :disabled="busyId === item.id"
                  class="font-label text-label-md text-error disabled:opacity-50"
                  @click="remove(item.id, item.title)"
                >
                  ลบ
                </button>
              </div>
            </div>
          </div>
        </article>

        <div
          v-if="!portfolios.length"
          class="col-span-full rounded-md border border-dashed border-outline-variant bg-surface-container-low px-6 py-12 text-center"
        >
          <p class="font-body text-body-md text-on-surface-variant">
            ยังไม่มีผลงาน — เริ่มสร้างผลงานชิ้นแรกของคุณได้เลย
          </p>
          <NuxtLink to="/dashboard/portfolio/new" class="mt-3 inline-block font-label text-label-md text-primary hover:text-secondary">
            เพิ่มผลงานใหม่ →
          </NuxtLink>
        </div>
      </section>

      <section v-else class="grid grid-cols-1 gap-6 md:grid-cols-3">
        <article
          v-for="item in services"
          :key="item.id"
          class="flex flex-col gap-4 rounded-md border border-outline-variant bg-surface-container-low p-5"
        >
          <div class="flex items-center justify-between gap-2">
            <span class="font-label text-label-md text-secondary">{{ categoryLabel(item.category) }}</span>
            <span
              class="rounded-full px-2.5 py-0.5 font-label text-label-sm"
              :class="
                item.isActive
                  ? 'bg-success-container text-on-success-container'
                  : 'bg-surface-container text-on-surface'
              "
            >
              {{ item.isActive ? 'เปิดรับงาน' : 'ปิดชั่วคราว' }}
            </span>
          </div>
          <h2 class="font-title text-title-md text-on-surface">{{ item.title }}</h2>
          <p class="font-headline text-headline-md tabular-nums text-primary">
            ฿{{ priceFormatter.format(item.startingPrice) }}
          </p>
          <ul class="flex flex-col gap-1 font-body text-body-md text-on-surface-variant">
            <li v-for="pkg in item.packages" :key="pkg.name" class="flex items-center justify-between gap-2 tabular-nums">
              <span>{{ pkg.name }}<span v-if="pkg.recommended" class="text-accent"> • แนะนำ</span></span>
              <span>฿{{ priceFormatter.format(pkg.price) }}</span>
            </li>
          </ul>
          <div class="mt-auto flex items-center justify-between gap-2 border-t border-outline-variant/60 pt-2">
            <NuxtLink
              :to="`/services/${item.id}`"
              class="font-label text-label-md text-primary hover:text-secondary"
            >
              ดูรายละเอียด
            </NuxtLink>
            <button
              type="button"
              :disabled="busyId === item.id"
              class="font-label text-label-md text-error disabled:opacity-50"
              @click="remove(item.id, item.title)"
            >
              ลบ
            </button>
          </div>
        </article>

        <div
          v-if="!services.length"
          class="col-span-full rounded-md border border-dashed border-outline-variant bg-surface-container-low px-6 py-12 text-center"
        >
          <p class="font-body text-body-md text-on-surface-variant">
            ยังไม่มีบริการ — เพิ่มบริการเพื่อให้ลูกค้าจ้างงานได้ทันที
          </p>
          <NuxtLink to="/dashboard/portfolio/new" class="mt-3 inline-block font-label text-label-md text-primary hover:text-secondary">
            สร้างบริการใหม่ →
          </NuxtLink>
        </div>
      </section>
    </template>
  </div>
</template>
