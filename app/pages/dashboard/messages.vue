<script setup lang="ts">
import type {
  ConversationsResponse,
  MessagesResponse,
} from '#shared/types/message'

definePageMeta({ middleware: 'auth' })

useHead({ title: 'ข้อความและการส่งไฟล์ — PfoBoard' })

const route = useRoute()

const { data, error, refresh } = await useFetch<ConversationsResponse>('/api/me/conversations')

if (error.value || !data.value) {
  throw createError({
    statusCode: error.value?.statusCode ?? 500,
    statusMessage: 'โหลดรายการแชทไม่สำเร็จ',
    fatal: true,
  })
}

const conversations = computed(() => data.value?.conversations ?? [])

const activeOrderId = ref('')

const initialOrder = String(route.query.order ?? '')
if (initialOrder && conversations.value.some((item) => item.orderId === initialOrder)) {
  activeOrderId.value = initialOrder
} else if (conversations.value.length) {
  activeOrderId.value = conversations.value[0]!.orderId
}

const thread = ref<MessagesResponse | null>(null)
const threadLoading = ref(false)
const threadError = ref('')
const threadBox = ref<HTMLElement | null>(null)

function scrollToBottom() {
  nextTick(() => {
    if (threadBox.value) {
      threadBox.value.scrollTop = threadBox.value.scrollHeight
    }
  })
}

async function loadThread(orderId: string) {
  if (!orderId) {
    thread.value = null
    return
  }

  threadLoading.value = true
  threadError.value = ''

  try {
    thread.value = await $fetch<MessagesResponse>(`/api/conversations/${orderId}/messages`)
    await $fetch(`/api/conversations/${orderId}/read`, { method: 'POST' })
    await refresh()
    scrollToBottom()
  } catch (err) {
    threadError.value = getApiErrorMessage(err, 'โหลดข้อความไม่สำเร็จ')
  } finally {
    threadLoading.value = false
  }
}

watch(activeOrderId, (orderId) => {
  loadThread(orderId)
})

onMounted(() => {
  if (activeOrderId.value) loadThread(activeOrderId.value)
})

function selectConversation(orderId: string) {
  if (activeOrderId.value === orderId) return
  activeOrderId.value = orderId
  if (import.meta.client) {
    window.history.replaceState({}, '', `/dashboard/messages?order=${orderId}`)
  }
}

function formatTime(value: string): string {
  return new Intl.DateTimeFormat('th-TH', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date(value))
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function fileIcon(mimeType: string): string {
  if (mimeType.startsWith('image/')) return 'image'
  if (mimeType.includes('pdf')) return 'picture_as_pdf'
  if (mimeType.includes('zip')) return 'folder_zip'
  return 'description'
}

const draft = ref('')
const attachment = ref<File | null>(null)
const fileInputKey = ref(0)
const sending = ref(false)
const sendError = ref('')

function onPickFile(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0] ?? null
  sendError.value = ''

  if (file && file.size > 5 * 1024 * 1024) {
    sendError.value = 'ไฟล์ต้องมีขนาดไม่เกิน 5 MB'
    attachment.value = null
    input.value = ''
    return
  }

  attachment.value = file
}

function clearAttachment() {
  attachment.value = null
  fileInputKey.value += 1
}

async function sendMessage() {
  const orderId = activeOrderId.value
  const body = draft.value.trim()
  const file = attachment.value

  if (!orderId || (!body && !file) || sending.value) return

  sending.value = true
  sendError.value = ''

  try {
    const form = new FormData()
    form.append('body', body)
    if (file) form.append('file', file)
    await $fetch(`/api/conversations/${orderId}/messages`, {
      method: 'POST',
      body: form,
    })
    draft.value = ''
    clearAttachment()
    await loadThread(orderId)
  } catch (err) {
    sendError.value = getApiErrorMessage(err, 'ส่งข้อความไม่สำเร็จ')
  } finally {
    sending.value = false
  }
}
</script>

<template>
  <div class="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div class="flex flex-col gap-1">
        <h1 class="font-headline text-headline-lg text-on-surface">ข้อความและการส่งไฟล์</h1>
        <p class="font-body text-body-md text-on-surface-variant">
          พูดคุยกับคู่สนทนาและแลกเปลี่ยนไฟล์งานได้ในที่เดียว
        </p>
      </div>
      <NuxtLink
        to="/dashboard"
        class="inline-flex items-center gap-1.5 font-label text-label-md text-on-surface-variant transition-colors hover:text-primary"
      >
        <span class="material-symbols-outlined text-title-md" aria-hidden="true">arrow_back</span>
        <span>กลับไปแดชบอร์ด</span>
      </NuxtLink>
    </div>

    <!-- Empty -->
    <section
      v-if="!conversations.length"
      class="flex flex-col items-center gap-3 rounded-md border border-outline-variant bg-surface-container-low px-6 py-16 text-center"
    >
      <span class="material-symbols-outlined text-headline-lg text-on-surface-variant" aria-hidden="true">
        chat_bubble
      </span>
      <p class="font-body text-body-md text-on-surface-variant">
        ยังไม่มีห้องแชท — เมื่อมีคำสั่งจ้างหรือคำขอจ้างงาน ระบบจะสร้างห้องสนทนาให้อัตโนมัติ
      </p>
      <NuxtLink
        to="/#discover"
        class="inline-flex items-center justify-center rounded bg-primary px-5 py-2.5 font-label text-label-md text-on-primary transition-colors hover:bg-secondary"
      >
        ไปดูผลงาน
      </NuxtLink>
    </section>

    <!-- Messenger -->
    <div
      v-else
      class="grid min-h-[560px] grid-cols-1 overflow-hidden rounded-md border border-outline-variant bg-surface-container-low lg:grid-cols-12"
    >
      <!-- Conversation list -->
      <aside class="flex flex-col border-b border-outline-variant lg:col-span-4 lg:border-b-0 lg:border-r">
        <div class="border-b border-outline-variant p-4">
          <span class="font-label text-label-md text-on-surface">รายการแชท</span>
          <span class="ml-2 font-body text-label-sm tabular-nums text-on-surface-variant">
            ({{ conversations.length }})
          </span>
        </div>

        <div class="flex-1 divide-y divide-outline-variant/60 overflow-y-auto">
          <button
            v-for="item in conversations"
            :key="item.orderId"
            type="button"
            class="flex w-full items-center justify-between gap-3 p-4 text-left transition-colors"
            :class="
              activeOrderId === item.orderId
                ? 'bg-primary-container/60'
                : 'hover:bg-surface-container/50'
            "
            @click="selectConversation(item.orderId)"
          >
            <div class="flex min-w-0 items-center gap-3">
              <img
                v-if="item.counterpartAvatarUrl"
                :src="item.counterpartAvatarUrl"
                :alt="item.counterpartName"
                class="h-10 w-10 shrink-0 rounded-full border border-outline-variant object-cover"
              >
              <span
                v-else
                class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-outline-variant bg-surface-container font-title text-title-md text-primary"
              >
                {{ item.counterpartName.slice(0, 1) }}
              </span>
              <div class="min-w-0">
                <p class="truncate font-title text-title-md text-on-surface">
                  {{ item.counterpartName }}
                </p>
                <p class="truncate font-body text-body-md text-on-surface-variant">
                  {{ item.lastMessage }}
                </p>
                <p class="truncate font-mono text-label-sm tabular-nums text-on-surface-variant">
                  #{{ item.orderCode }}
                </p>
              </div>
            </div>
            <span
              v-if="item.unreadCount"
              class="inline-flex h-5 min-w-[20px] shrink-0 items-center justify-center rounded-full bg-secondary px-1.5 font-label text-label-sm tabular-nums text-on-secondary"
            >
              {{ item.unreadCount }}
            </span>
          </button>
        </div>
      </aside>

      <!-- Chat window -->
      <section class="flex flex-col justify-between bg-surface-container-lowest lg:col-span-8">
        <template v-if="thread">
          <header class="flex items-center justify-between gap-3 border-b border-outline-variant bg-surface-container-low px-6 py-4">
            <div class="flex min-w-0 items-center gap-3">
              <img
                v-if="thread.counterpartAvatarUrl"
                :src="thread.counterpartAvatarUrl"
                :alt="thread.counterpartName"
                class="h-9 w-9 shrink-0 rounded-full border border-outline-variant object-cover"
              >
              <span
                v-else
                class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-outline-variant bg-surface-container font-title text-title-md text-primary"
              >
                {{ thread.counterpartName.slice(0, 1) }}
              </span>
              <div class="min-w-0">
                <h2 class="truncate font-title text-title-md text-on-surface">
                  {{ thread.counterpartName }}
                </h2>
                <span class="font-label text-label-sm text-on-surface-variant">
                  {{ thread.counterpartUsername ? `@${thread.counterpartUsername}` : 'คู่สนทนา' }}
                </span>
              </div>
            </div>
            <NuxtLink
              :to="`/dashboard/orders/${thread.orderId}`"
              class="shrink-0 font-mono text-mono-sm tabular-nums text-on-surface-variant transition-colors hover:text-primary"
            >
              คำสั่งจ้าง #{{ thread.orderCode }}
            </NuxtLink>
          </header>

          <!-- Thread -->
          <div ref="threadBox" class="flex max-h-[420px] min-h-[280px] flex-1 flex-col gap-4 overflow-y-auto p-6">
            <div v-if="!thread.messages.length" class="flex flex-1 flex-col items-center justify-center gap-2 text-center">
              <span class="material-symbols-outlined text-headline-lg text-on-surface-variant" aria-hidden="true">
                waving_hand
              </span>
              <p class="font-body text-body-md text-on-surface-variant">
                ยังไม่มีข้อความ เริ่มทักทาย{{ thread.counterpartName }}ได้เลย
              </p>
            </div>

            <div
              v-for="message in thread.messages"
              :key="message.id"
              class="flex max-w-[85%] flex-col gap-1 sm:max-w-md"
              :class="message.isMine ? 'items-end self-end' : 'items-start'"
            >
              <div
                v-if="message.body"
                class="rounded-md px-4 py-2.5 font-body text-body-md"
                :class="
                  message.isMine
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-container text-on-surface'
                "
              >
                {{ message.body }}
              </div>

              <a
                v-if="message.fileName"
                :href="message.downloadUrl"
                :download="message.fileName"
                class="flex items-center gap-3 rounded-md border px-4 py-3 transition-colors"
                :class="
                  message.isMine
                    ? 'border-primary bg-primary-container text-on-primary-container hover:bg-primary-container/80'
                    : 'border-outline-variant bg-surface-container text-on-surface hover:border-primary'
                "
              >
                <span class="material-symbols-outlined text-headline-sm" aria-hidden="true">
                  {{ fileIcon(message.mimeType) }}
                </span>
                <span class="flex min-w-0 flex-col">
                  <span class="truncate font-label text-label-md">{{ message.fileName }}</span>
                  <span class="font-label text-label-sm tabular-nums opacity-80">
                    {{ formatSize(message.sizeBytes) }} · ดาวน์โหลด
                  </span>
                </span>
              </a>

              <span class="font-label text-label-sm tabular-nums text-on-surface-variant">
                {{ formatTime(message.createdAt) }}
              </span>
            </div>
          </div>
        </template>

        <div v-else class="flex flex-1 items-center justify-center p-6">
          <p class="font-body text-body-md text-on-surface-variant">
            {{ threadLoading ? 'กำลังโหลดข้อความ…' : 'เลือกรายการแชทเพื่อเริ่มสนทนา' }}
          </p>
        </div>

        <!-- Composer -->
        <form
          class="flex flex-col gap-2 border-t border-outline-variant bg-surface-container-low px-6 py-4"
          @submit.prevent="sendMessage"
        >
          <div
            v-if="attachment"
            class="flex items-center justify-between gap-3 rounded border border-outline-variant bg-surface-container-lowest px-3 py-2"
          >
            <span class="flex min-w-0 items-center gap-2 text-primary">
              <span class="material-symbols-outlined text-title-md" aria-hidden="true">attach_file</span>
              <span class="truncate font-label text-label-sm">{{ attachment.name }}</span>
              <span class="shrink-0 font-body text-label-sm tabular-nums text-on-surface-variant">
                {{ formatSize(attachment.size) }}
              </span>
            </span>
            <button
              type="button"
              class="shrink-0 text-on-surface-variant hover:text-error"
              aria-label="นำไฟล์ออก"
              @click="clearAttachment"
            >
              <span class="material-symbols-outlined text-title-md" aria-hidden="true">close</span>
            </button>
          </div>

          <p v-if="sendError" role="alert" class="font-body text-label-md text-error">
            {{ sendError }}
          </p>

          <div class="flex items-center gap-3">
            <label
              class="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-outline-variant bg-surface-container-lowest text-on-surface transition-colors hover:border-primary"
              aria-label="แนบไฟล์"
            >
              <span class="material-symbols-outlined text-title-md" aria-hidden="true">add</span>
              <input
                :key="fileInputKey"
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif,application/pdf,application/zip"
                class="hidden"
                @change="onPickFile"
              >
            </label>

            <input
              v-model="draft"
              type="text"
              aria-label="พิมพ์ข้อความ"
              maxlength="2000"
              placeholder="พิมพ์ข้อความหรือแนบไฟล์..."
              class="flex-1 rounded border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-1 focus:ring-primary"
            >

            <button
              type="submit"
              :disabled="sending || (!draft.trim() && !attachment) || !thread"
              class="shrink-0 rounded bg-primary px-5 py-2.5 font-label text-label-md text-on-primary transition-colors hover:bg-secondary disabled:opacity-60"
            >
              {{ sending ? 'กำลังส่ง…' : 'ส่ง' }}
            </button>
          </div>
        </form>
      </section>
    </div>
  </div>
</template>
