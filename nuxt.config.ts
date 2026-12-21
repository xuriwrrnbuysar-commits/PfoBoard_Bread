import tailwindcss from '@tailwindcss/vite'

export default defineNuxtConfig({
  compatibilityDate: '2026-11-30',
  devtools: { enabled: false },

  css: ['~/assets/css/main.css'],

  vite: {
    plugins: [tailwindcss()],
  },

  app: {
    head: {
      htmlAttrs: { lang: 'th' },
      title: 'PfoBoard — พื้นที่แสดงผลงานและรับงานครีเอทีฟ',
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        {
          name: 'description',
          content:
            'PfoBoard บอร์ดรวมพอร์ตโฟลิโอและบริการออกแบบครบวงจร ดูผลงานจริง เปรียบเทียบแพ็กเกจ และจ้างงานอย่างปลอดภัย',
        },
        { name: 'theme-color', content: '#F2E8D5' },
      ],
      link: [
        { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
        {
          rel: 'stylesheet',
          href: 'https://fonts.googleapis.com/css2?family=Kanit:wght@400;500;600;700&family=Sarabun:wght@400;500;600;700&family=JetBrains+Mono:wght@500&display=swap',
        },
        {
          rel: 'stylesheet',
          href: 'https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=block',
        },
      ],
    },
  },

  runtimeConfig: {
    // Override with NUXT_DATABASE_PATH
    databasePath: './data/pfoboard.db',
    // Override with NUXT_RESEND_API_KEY / NUXT_MAIL_FROM / NUXT_SITE_URL
    resendApiKey: '',
    mailFrom: 'PfoBoard <onboarding@resend.dev>',
    siteUrl: '',
    // Override with NUXT_EXPOSE_RESET_LINK=true to show reset links for testing
    exposeResetLink: process.env.NODE_ENV !== 'production' ? 'true' : '',
    // Override with NUXT_EXPOSE_VERIFY_LINK=true to show verification links for testing
    exposeVerifyLink: process.env.NODE_ENV !== 'production' ? 'true' : '',
  },

  nitro: {
    // Native module must stay outside the bundle
    externals: {
      external: ['better-sqlite3'],
    },
  },

  routeRules: {
    '/**': {
      headers: {
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'strict-origin-when-cross-origin',
        'X-Frame-Options': 'SAMEORIGIN',
      },
    },
  },

  typescript: {
    strict: true,
    typeCheck: false,
  },
})
