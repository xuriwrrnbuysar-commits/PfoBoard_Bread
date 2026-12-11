<template>
  <div class="flex min-h-screen flex-col bg-surface">
    <SiteHeader minimal />

    <main class="flex flex-1 overflow-y-auto px-4 py-12">
      <div class="m-auto flex w-full justify-center">
        <slot />
      </div>
    </main>

    <SiteFooter />
  </div>
</template>
