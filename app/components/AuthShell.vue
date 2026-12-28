<script setup lang="ts">
withDefaults(defineProps<{ heightClass?: string }>(), {
  heightClass: 'min-h-[480px]',
})
</script>

<template>
  <section
    class="grid w-full max-w-4xl overflow-hidden rounded-md border border-outline-variant bg-surface-container-low shadow-sm md:grid-cols-12"
  >
    <div
      class="relative hidden flex-col justify-end p-6 md:col-span-5 md:flex"
      :class="heightClass"
    >
      <slot name="showcase" />
    </div>

    <div class="flex flex-col justify-center gap-6 p-6 sm:p-8 md:col-span-7">
      <slot />
    </div>
  </section>
</template>
