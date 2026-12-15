<script setup lang="ts">
import type { AdminCategoriesResponse, AdminCategoryItem } from '#shared/types/admin'

definePageMeta({
  layout: 'admin',
  middleware: ['auth', 'admin'],
})

useHead({ title: 'จัดการหมวดหมู่ ทักษะ และแท็ก — PfoBoard Admin' })

const { data, error, refresh } = await useFetch<AdminCategoriesResponse>('/api/admin/categories')

if (error.value || !data.value) {
  throw createError({
    statusCode: error.value?.statusCode ?? 500,
    statusMessage: 'โหลดข้อมูลหมวดหมู่และแท็กไม่สำเร็จ',
    fatal: true,
  })
}

const categories = computed(() => data.value?.categories ?? [])
const tags = computed(() => data.value?.tags ?? [])

const priceFormatter = new Intl.NumberFormat('th-TH')

const notice = ref('')
const actionError = ref('')

function clearMessages() {
  notice.value = ''
  actionError.value = ''
}

// Add category
const showAdd = ref(false)
const newCategory = reactive({ name: '', description: '', slug: '' })
const adding = ref(false)

function toggleAdd() {
  showAdd.value = !showAdd.value
  clearMessages()
}

async function addCategory() {
  if (adding.value) return
  clearMessages()

  if (newCategory.name.trim().length < 2) {
    actionError.value = 'กรุณากรอกชื่อหมวดหมู่อย่างน้อย 2 ตัวอักษร'
    return
  }

  adding.value = true
  try {
    const created = await $fetch<AdminCategoryItem>('/api/admin/categories', {
      method: 'POST',
      body: {
        name: newCategory.name.trim(),
        description: newCategory.description.trim(),
        slug: newCategory.slug.trim() || undefined,
      },
    })
    notice.value = `เพิ่มหมวดหมู่ “${created.name}” เรียบร้อยแล้ว`
    newCategory.name = ''
    newCategory.description = ''
    newCategory.slug = ''
    showAdd.value = false
    await refresh()
  } catch (err) {
    actionError.value = getApiErrorMessage(err, 'เพิ่มหมวดหมู่ไม่สำเร็จ')
  } finally {
    adding.value = false
  }
}

// Edit category
const editingId = ref('')
const editForm = reactive({ name: '', description: '' })
const saving = ref(false)

function startEdit(item: AdminCategoryItem) {
  clearMessages()
  editingId.value = item.id
  editForm.name = item.name
  editForm.description = item.description
}

function cancelEdit() {
  editingId.value = ''
}

async function saveCategory(item: AdminCategoryItem) {
  if (saving.value) return
  clearMessages()

  if (editForm.name.trim().length < 2) {
    actionError.value = 'กรุณากรอกชื่อหมวดหมู่อย่างน้อย 2 ตัวอักษร'
    return
  }

  saving.value = true
  try {
    await $fetch(`/api/admin/categories/${item.id}`, {
      method: 'PATCH',
      body: {
        name: editForm.name.trim(),
        description: editForm.description.trim(),
      },
    })
    notice.value = `บันทึกการแก้ไขหมวดหมู่ “${editForm.name.trim()}” แล้ว`
    editingId.value = ''
    await refresh()
  } catch (err) {
    actionError.value = getApiErrorMessage(err, 'บันทึกหมวดหมู่ไม่สำเร็จ')
  } finally {
    saving.value = false
  }
}

const togglingId = ref('')

async function toggleActive(item: AdminCategoryItem) {
  if (togglingId.value) return
  clearMessages()
  togglingId.value = item.id

  try {
    await $fetch(`/api/admin/categories/${item.id}`, {
      method: 'PATCH',
      body: { active: !item.active },
    })
    notice.value = item.active
      ? `ซ่อนหมวดหมู่ “${item.name}” แล้ว`
      : `แสดงหมวดหมู่ “${item.name}” อีกครั้งแล้ว`
    await refresh()
  } catch (err) {
    actionError.value = getApiErrorMessage(err, 'เปลี่ยนสถานะหมวดหมู่ไม่สำเร็จ')
  } finally {
    togglingId.value = ''
  }
}

// Tags
const newTag = ref('')
const addingTag = ref(false)

async function addTag() {
  if (addingTag.value) return
  clearMessages()

  const name = newTag.value.trim()
  if (!name) {
    actionError.value = 'กรุณากรอกชื่อแท็ก'
    return
  }

  addingTag.value = true
  try {
    await $fetch('/api/admin/tags', { method: 'POST', body: { name } })
    notice.value = `เพิ่มแท็ก “${name}” เรียบร้อยแล้ว`
    newTag.value = ''
    await refresh()
  } catch (err) {
    actionError.value = getApiErrorMessage(err, 'เพิ่มแท็กไม่สำเร็จ')
  } finally {
    addingTag.value = false
  }
}

const deletingTagId = ref('')

async function removeTag(id: string, name: string) {
  if (deletingTagId.value) return
  clearMessages()
  deletingTagId.value = id

  try {
    await $fetch(`/api/admin/tags/${id}`, { method: 'DELETE' })
    notice.value = `ลบแท็ก “${name}” แล้ว`
    await refresh()
  } catch (err) {
    actionError.value = getApiErrorMessage(err, 'ลบแท็กไม่สำเร็จ')
  } finally {
    deletingTagId.value = ''
  }
}
</script>

<template>
  <main id="categories" class="flex flex-1 flex-col gap-8 p-6 lg:p-8">
    <header class="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 class="font-headline text-headline-lg text-on-surface">จัดการหมวดหมู่ ทักษะ และแท็ก</h1>
        <p class="font-body text-body-md text-on-surface-variant">
          จัดระเบียบประเภทผลงานและทักษะสำหรับการค้นหาบนแพลตฟอร์ม
        </p>
      </div>
      <button
        type="button"
        class="inline-flex items-center justify-center rounded bg-primary px-5 py-2.5 font-label text-label-md text-on-primary transition-colors hover:bg-secondary"
        @click="toggleAdd"
      >
        {{ showAdd ? 'ปิดแบบฟอร์ม' : '+ เพิ่มหมวดหมู่ใหม่' }}
      </button>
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

    <!-- Add category form -->
    <form
      v-if="showAdd"
      class="flex flex-col gap-4 rounded-sm border border-outline-variant bg-surface-container-low p-6"
      @submit.prevent="addCategory"
    >
      <h2 class="font-headline text-headline-sm text-on-surface">เพิ่มหมวดหมู่ใหม่</h2>
      <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div class="flex flex-col gap-1.5">
          <label for="new-category-name" class="font-label text-label-md text-on-surface">ชื่อหมวดหมู่</label>
          <input
            id="new-category-name"
            v-model="newCategory.name"
            type="text"
            maxlength="60"
            placeholder="เช่น งานพิมพ์และสื่อสิ่งพิมพ์"
            class="w-full rounded border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-1 focus:ring-primary"
          >
        </div>
        <div class="flex flex-col gap-1.5">
          <label for="new-category-slug" class="font-label text-label-md text-on-surface">
            รหัสหมวดหมู่ (ไม่บังคับ)
          </label>
          <input
            id="new-category-slug"
            v-model="newCategory.slug"
            type="text"
            maxlength="40"
            placeholder="เช่น print-media"
            class="w-full rounded border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 font-mono text-mono-sm text-on-surface placeholder:font-body placeholder:text-body-md placeholder:text-on-surface-variant focus:border-primary focus:ring-1 focus:ring-primary"
          >
          <span class="font-body text-label-sm text-on-surface-variant">
            ใช้ได้เฉพาะ a-z, 0-9 และ - หากเว้นว่างระบบจะสร้างรหัสให้อัตโนมัติ
          </span>
        </div>
        <div class="flex flex-col gap-1.5 md:col-span-2">
          <label for="new-category-desc" class="font-label text-label-md text-on-surface">
            คำอธิบาย (ไม่บังคับ)
          </label>
          <input
            id="new-category-desc"
            v-model="newCategory.description"
            type="text"
            maxlength="200"
            placeholder="อธิบายประเภทผลงานในหมวดนี้โดยย่อ"
            class="w-full rounded border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-1 focus:ring-primary"
          >
        </div>
      </div>
      <div class="flex justify-end gap-3">
        <button
          type="button"
          class="rounded border border-outline-variant px-5 py-2.5 font-label text-label-md text-on-surface-variant transition-colors hover:border-primary hover:text-primary"
          @click="toggleAdd"
        >
          ยกเลิก
        </button>
        <button
          type="submit"
          :disabled="adding"
          class="rounded bg-primary px-5 py-2.5 font-label text-label-md text-on-primary transition-colors hover:bg-secondary disabled:opacity-60"
        >
          {{ adding ? 'กำลังบันทึก…' : 'บันทึกหมวดหมู่' }}
        </button>
      </div>
    </form>

    <!-- Categories table -->
    <section class="flex flex-col gap-4 rounded-sm border border-outline-variant bg-surface-container-low p-6">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h2 class="font-headline text-headline-sm text-on-surface">หมวดหมู่ผลงานหลัก</h2>
        <span class="font-body text-body-md text-on-surface-variant">ทั้งหมด {{ categories.length }} หมวดหมู่</span>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full border-collapse text-left">
          <thead>
            <tr class="border-b border-outline-variant font-label text-label-md text-on-surface-variant">
              <th class="py-2.5 pr-4">ชื่อหมวดหมู่</th>
              <th class="py-2.5 px-4">จำนวนผลงาน</th>
              <th class="py-2.5 px-4">สถานะ</th>
              <th class="py-2.5 pl-4 text-right">จัดการ</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-outline-variant/60 font-body text-body-md text-on-surface">
            <template v-for="item in categories" :key="item.id">
              <tr v-if="editingId === item.id" class="bg-surface-container/40">
                <td class="py-3 pr-4" colspan="2">
                  <div class="flex flex-col gap-2">
                    <input
                      v-model="editForm.name"
                      type="text"
                      maxlength="60"
                      :aria-label="`แก้ไขชื่อหมวดหมู่ ${item.name}`"
                      class="w-full rounded border border-outline-variant bg-surface-container-lowest px-3 py-2 font-body text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
                    >
                    <input
                      v-model="editForm.description"
                      type="text"
                      maxlength="200"
                      :aria-label="`แก้ไขคำอธิบายหมวดหมู่ ${item.name}`"
                      placeholder="คำอธิบายหมวดหมู่"
                      class="w-full rounded border border-outline-variant bg-surface-container-lowest px-3 py-2 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-1 focus:ring-primary"
                    >
                  </div>
                </td>
                <td class="py-3 px-4 font-mono text-mono-sm tabular-nums text-on-surface-variant">
                  {{ priceFormatter.format(item.portfolioCount) }}
                </td>
                <td class="py-3 pl-4 text-right">
                  <div class="flex flex-wrap items-center justify-end gap-3">
                    <button
                      type="button"
                      :disabled="saving"
                      class="font-label text-label-md text-primary hover:text-secondary disabled:opacity-60"
                      @click="saveCategory(item)"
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
                </td>
              </tr>
              <tr v-else>
                <td class="py-3 pr-4">
                  <div class="flex flex-col">
                    <span class="font-label text-label-md text-on-surface">{{ item.name }}</span>
                    <span class="font-body text-label-sm text-on-surface-variant">
                      {{ item.description || item.id }}
                    </span>
                  </div>
                </td>
                <td class="py-3 px-4 tabular-nums">{{ priceFormatter.format(item.portfolioCount) }}</td>
                <td class="py-3 px-4">
                  <span
                    class="rounded px-2.5 py-0.5 font-label text-label-sm"
                    :class="
                      item.active
                        ? 'bg-success-container text-on-success-container'
                        : 'bg-surface-container text-on-surface-variant'
                    "
                  >
                    {{ item.active ? 'แสดงผล' : 'ซ่อนอยู่' }}
                  </span>
                </td>
                <td class="py-3 pl-4 text-right">
                  <div class="inline-flex flex-wrap items-center justify-end gap-3">
                    <button
                      type="button"
                      class="font-label text-label-md text-primary hover:text-secondary"
                      @click="startEdit(item)"
                    >
                      แก้ไข
                    </button>
                    <button
                      type="button"
                      :disabled="togglingId === item.id"
                      class="font-label text-label-md text-on-surface-variant hover:text-on-surface disabled:opacity-60"
                      @click="toggleActive(item)"
                    >
                      {{ item.active ? 'ซ่อน' : 'แสดง' }}
                    </button>
                  </div>
                </td>
              </tr>
            </template>
          </tbody>
        </table>
      </div>
    </section>

    <!-- Skills & tags -->
    <section class="flex flex-col gap-4 rounded-sm border border-outline-variant bg-surface-container-low p-6">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <h2 class="font-headline text-headline-sm text-on-surface">ทักษะและแท็กยอดนิยม</h2>
        <form class="flex w-full items-center gap-2 sm:w-auto" @submit.prevent="addTag">
          <label for="new-tag" class="sr-only">เพิ่มแท็กใหม่</label>
          <input
            id="new-tag"
            v-model="newTag"
            type="text"
            maxlength="30"
            placeholder="เพิ่มแท็กใหม่..."
            class="min-w-0 flex-1 rounded border border-outline-variant bg-surface-container-lowest px-3 py-2 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-1 focus:ring-primary sm:w-56 sm:flex-none"
          >
          <button
            type="submit"
            :disabled="addingTag"
            class="inline-flex shrink-0 items-center justify-center rounded border border-primary bg-surface-container-low px-5 py-2.5 font-label text-label-md text-primary transition-colors hover:bg-primary-container disabled:opacity-60"
          >
            {{ addingTag ? 'กำลังเพิ่ม…' : 'เพิ่มแท็ก' }}
          </button>
        </form>
      </div>

      <div v-if="!tags.length" class="rounded border border-dashed border-outline-variant px-4 py-8 text-center">
        <p class="font-body text-body-md text-on-surface-variant">ยังไม่มีแท็กในระบบ เพิ่มแท็กแรกได้จากช่องด้านบน</p>
      </div>

      <div v-else class="flex flex-wrap gap-2">
        <span
          v-for="tag in tags"
          :key="tag.id"
          class="inline-flex items-center gap-1 rounded-full bg-surface-container py-1 pl-3 pr-1.5 font-label text-label-sm text-on-surface"
        >
          {{ tag.name }}
          <button
            type="button"
            :disabled="deletingTagId === tag.id"
            :aria-label="`ลบแท็ก ${tag.name}`"
            class="inline-flex h-5 w-5 items-center justify-center rounded-full text-on-surface-variant transition-colors hover:bg-error-container hover:text-error disabled:opacity-50"
            @click="removeTag(tag.id, tag.name)"
          >
            <span class="material-symbols-outlined text-[14px]" aria-hidden="true">close</span>
          </button>
        </span>
      </div>
    </section>
  </main>
</template>
