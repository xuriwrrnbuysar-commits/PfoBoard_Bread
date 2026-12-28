<script setup lang="ts">
const { user } = useAuth()

useHead({
  title: 'เกี่ยวกับเราและช่วยเหลือ — PfoBoard',
})

interface HelpTopic {
  id: string
  icon: string
  label: string
  keywords: string[]
}

const topics: HelpTopic[] = [
  {
    id: 'client',
    icon: 'person_search',
    label: 'สำหรับผู้ว่าจ้าง',
    keywords: ['จ้าง', 'บรีฟ', 'อนุมัติ', 'ผู้ว่าจ้าง'],
  },
  {
    id: 'creator',
    icon: 'palette',
    label: 'สำหรับครีเอเตอร์',
    keywords: ['ครีเอเตอร์', 'ผลงาน', 'แพ็กเกจ', 'รับงาน'],
  },
  {
    id: 'payment',
    icon: 'payments',
    label: 'การชำระเงินและบัญชีกลาง',
    keywords: ['ชำระ', 'มัดจำ', 'บัญชีกลาง', 'คืนเงิน', 'งวด'],
  },
]

interface FaqItem {
  id: string
  topic: string
  question: string
  answer: string
}

const faqs: FaqItem[] = [
  {
    id: 'escrow',
    topic: 'payment',
    question: 'ระบบคุ้มครองเงินกลางทำงานอย่างไร?',
    answer:
      'ผู้ว่าจ้างชำระเงินเข้าบัญชีกลางของระบบ และเงินจะถูกโอนให้ครีเอเตอร์เมื่อผู้ว่าจ้างกดอนุมัติงานในแต่ละงวด',
  },
  {
    id: 'start-creator',
    topic: 'creator',
    question: 'ครีเอเตอร์เริ่มต้นลงผลงานต้องทำอย่างไร?',
    answer:
      'สมัครสมาชิกและเลือกบทบาทครีเอเตอร์ จากนั้นอัปโหลดผลงานพร้อมระบุแพ็กเกจบริการในหน้าจัดการผลงานและบริการของฉัน',
  },
  {
    id: 'dispute',
    topic: 'client',
    question: 'หากมีข้อพิพาทหรือแก้ไขงานไม่ตรงบรีฟทำอย่างไร?',
    answer:
      'สามารถกดแจ้งทีมงานไกล่เกลี่ยได้จากหน้าพื้นที่ทำงานของโปรเจกต์นั้นๆ พร้อมหลักฐานการสนทนาในระบบ',
  },
  {
    id: 'hire',
    topic: 'client',
    question: 'เริ่มจ้างครีเอเตอร์จากผลงานที่สนใจได้อย่างไร?',
    answer:
      'เปิดผลงานหรือแพ็กเกจบริการที่ต้องการ แล้วกดปุ่มจ้างงานเพื่อกรอกรายละเอียดบรีฟ งบประมาณ และระยะเวลา ครีเอเตอร์จะตอบรับหรือปฏิเสธคำขอจากแดชบอร์ด',
  },
  {
    id: 'stages',
    topic: 'client',
    question: 'การแบ่งงวดงานและการอนุมัติทำอย่างไร?',
    answer:
      'แต่ละคำสั่งจ้างแบ่งงานเป็นขั้นตอนย่อย คุณสามารถตรวจผลงาน แสดงความคิดเห็น และกดอนุมัติขั้นตอนในพื้นที่ทำงาน ระบบจะเริ่มขั้นตอนถัดไปหรือปิดงานเมื่ออนุมัติขั้นตอนสุดท้าย',
  },
  {
    id: 'fees',
    topic: 'payment',
    question: 'มีค่าธรรมเนียมการชำระเงินเท่าไหร่?',
    answer:
      'การชำระเงินผ่านบัญชีกลางมีค่าธรรมเนียมระบบ 3% ของยอดมัดจำแต่ละงวด โดยจะแสดงยอดรวมให้เห็นก่อนยืนยันการชำระเงินทุกครั้ง',
  },
  {
    id: 'portfolio',
    topic: 'creator',
    question: 'เพิ่มหรือแก้ไขแพ็กเกจบริการได้ที่ไหน?',
    answer:
      'ไปที่เมนูจัดการผลงานและบริการในแดชบอร์ด จากนั้นสร้างผลงานหรือแพ็กเกจบริการใหม่ และแก้ไขรายละเอียด ราคา หรือสถานะการรับงานได้ตลอดเวลา',
  },
  {
    id: 'chat',
    topic: 'client',
    question: 'ติดต่อครีเอเตอร์และส่งไฟล์งานได้อย่างไร?',
    answer:
      'ทุกคำสั่งจ้างจะมีห้องแชทประจำคำสั่งจ้างในหน้า “ข้อความ” คุณสามารถพิมพ์สนทนาและแนบไฟล์ประเภทภาพ เอกสาร PDF หรือ ZIP ขนาดไม่เกิน 5 MB ได้',
  },
]

const activeTopic = ref('all')
const query = ref('')

const visibleFaqs = computed(() => {
  const keyword = query.value.trim().toLowerCase()
  return faqs.filter((item) => {
    const matchesTopic = activeTopic.value === 'all' || item.topic === activeTopic.value
    const matchesQuery =
      !keyword ||
      item.question.toLowerCase().includes(keyword) ||
      item.answer.toLowerCase().includes(keyword)
    return matchesTopic && matchesQuery
  })
})

const contactTarget = computed(() => (user.value ? '/dashboard/report' : '/login?redirect=/dashboard/report'))

function selectTopic(topicId: string) {
  activeTopic.value = activeTopic.value === topicId ? 'all' : topicId
  if (import.meta.client) {
    nextTick(() => {
      document.getElementById('faq-list')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
  }
}
</script>

<template>
  <div class="mx-auto flex max-w-5xl flex-col gap-10 px-4 py-10 sm:px-6 lg:px-8">
    <!-- About PfoBoard -->
    <section
      aria-labelledby="about-heading"
      class="flex flex-col gap-6 rounded-md border border-outline-variant bg-surface-container-low p-6 shadow-sm sm:p-8"
    >
      <div class="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
        <div class="flex flex-col gap-3 lg:col-span-7">
          <h1 id="about-heading" class="font-headline text-headline-lg text-on-surface">
            เกี่ยวกับ PfoBoard
          </h1>
          <p class="font-body text-body-lg text-balance text-on-surface-variant">
            แพลตฟอร์มพอร์ตฟอลิโอและบอร์ดรวมผลงานครีเอเตอร์ไทย
            ที่ช่วยให้ผู้ว่าจ้างค้นพบสไตล์งานที่ใช่และเริ่มจ้างงานได้โปร่งใสในที่เดียว
          </p>
          <div class="grid grid-cols-3 gap-3 pt-2">
            <div class="rounded-sm border border-outline-variant bg-surface-container-lowest p-3">
              <p class="font-headline text-headline-sm tabular-nums text-primary">1,200+</p>
              <p class="font-label text-label-sm text-on-surface-variant">สตูดิโอครีเอเตอร์</p>
            </div>
            <div class="rounded-sm border border-outline-variant bg-surface-container-lowest p-3">
              <p class="font-headline text-headline-sm tabular-nums text-primary">98%</p>
              <p class="font-label text-label-sm text-on-surface-variant">ส่งมอบงานตรงเวลา</p>
            </div>
            <div class="rounded-sm border border-outline-variant bg-surface-container-lowest p-3">
              <p class="font-headline text-headline-sm tabular-nums text-primary">100%</p>
              <p class="font-label text-label-sm text-on-surface-variant">คุ้มครองเงินผ่านระบบกลาง</p>
            </div>
          </div>
        </div>
        <div class="lg:col-span-5">
          <img
            src="/images/hero-studio.svg"
            alt="สตูดิโอสร้างสรรค์ของครีเอเตอร์บน PfoBoard"
            class="aspect-[4/3] w-full rounded-sm border border-outline-variant object-cover"
          >
        </div>
      </div>

      <div class="grid grid-cols-1 gap-4 border-t border-outline-variant/60 pt-2 md:grid-cols-3">
        <div class="flex flex-col gap-2 rounded bg-surface-container p-5">
          <span class="material-symbols-outlined text-headline-sm text-primary" aria-hidden="true">
            dashboard_customize
          </span>
          <h2 class="font-headline text-headline-sm text-on-surface">ค้นหาจากสไตล์จริง</h2>
          <p class="font-body text-body-md text-balance text-on-surface-variant">
            ดูบอร์ดผลงานจริงและกดจ้างจากสไตล์ที่ถูกใจได้ทันที
          </p>
        </div>

        <div class="flex flex-col gap-2 rounded bg-surface-container p-5">
          <span class="material-symbols-outlined text-headline-sm text-primary" aria-hidden="true">
            verified_user
          </span>
          <h2 class="font-headline text-headline-sm text-on-surface">ปลอดภัยด้วยระบบกลาง</h2>
          <p class="font-body text-body-md text-balance text-on-surface-variant">
            คุ้มครองเงินมัดจำและส่งมอบงานเป็นงวดตามขั้นตอน
          </p>
        </div>

        <div class="flex flex-col gap-2 rounded bg-surface-container p-5">
          <span class="material-symbols-outlined text-headline-sm text-primary" aria-hidden="true">
            handshake
          </span>
          <h2 class="font-headline text-headline-sm text-on-surface">สื่อสารตรงในระบบ</h2>
          <p class="font-body text-body-md text-balance text-on-surface-variant">
            คุยบรีฟ ส่งไฟล์ และอนุมัติงานครบจบในหน้าเดียว
          </p>
        </div>
      </div>
    </section>

    <!-- Help & FAQ -->
    <section id="help" aria-labelledby="help-heading" class="flex flex-col gap-5 scroll-mt-24">
      <div class="flex flex-col gap-1">
        <h2 id="help-heading" class="font-headline text-headline-md text-on-surface">
          ศูนย์ช่วยเหลือและคำถามที่พบบ่อย
        </h2>
        <p class="font-body text-body-md text-on-surface-variant">
          เลือกหัวข้อที่ต้องการหรือค้นหาคำตอบจากคำถามที่พบบ่อย
        </p>
      </div>

      <!-- Help topic cards -->
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <button
          v-for="topic in topics"
          :key="topic.id"
          type="button"
          class="flex items-center gap-3 rounded-md border p-5 text-left transition-colors"
          :class="
            activeTopic === topic.id
              ? 'border-primary bg-primary-container/50'
              : 'border-outline-variant bg-surface-container-low hover:border-primary'
          "
          :aria-pressed="activeTopic === topic.id"
          @click="selectTopic(topic.id)"
        >
          <span class="material-symbols-outlined text-headline-sm text-primary" aria-hidden="true">
            {{ topic.icon }}
          </span>
          <span class="font-label text-label-lg text-on-surface">{{ topic.label }}</span>
        </button>
      </div>

      <!-- FAQ search -->
      <div
        class="flex items-center overflow-hidden rounded-[6px] border border-outline-variant bg-surface-container-lowest"
      >
        <span class="flex items-center pl-3 text-on-surface-variant" aria-hidden="true">
          <span class="material-symbols-outlined text-title-md">search</span>
        </span>
        <input
          v-model="query"
          type="search"
          aria-label="ค้นหาคำถามที่พบบ่อย"
          placeholder="ค้นหาคำถาม เช่น มัดจำ, ผลงาน, อนุมัติ"
          class="w-full border-0 bg-transparent px-2.5 py-2.5 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-0"
        >
      </div>

      <!-- FAQ list -->
      <div
        id="faq-list"
        class="divide-y divide-outline-variant/60 rounded-md border border-outline-variant bg-surface-container-low scroll-mt-24"
      >
        <div v-if="!visibleFaqs.length" class="flex flex-col items-center gap-2 p-8 text-center">
          <span class="material-symbols-outlined text-headline-lg text-on-surface-variant" aria-hidden="true">
            search_off
          </span>
          <p class="font-body text-body-md text-on-surface-variant">
            ไม่พบคำถามที่ตรงกับคำค้น ลองค้นหาด้วยคำอื่น หรือติดต่อทีมงานด้านล่าง
          </p>
        </div>

        <div v-for="item in visibleFaqs" :key="item.id" class="flex flex-col gap-1 p-5">
          <h3 class="font-headline text-headline-sm text-on-surface">{{ item.question }}</h3>
          <p class="font-body text-body-md text-on-surface-variant">{{ item.answer }}</p>
        </div>
      </div>
    </section>

    <!-- Contact support CTA -->
    <section
      aria-label="ติดต่อทีมงาน"
      class="flex flex-col justify-between gap-4 rounded-md border border-outline-variant bg-surface-container-low p-6 shadow-sm sm:flex-row sm:items-center"
    >
      <div class="flex flex-col gap-0.5">
        <h2 class="font-headline text-headline-sm text-on-surface">ยังไม่พบคำตอบที่ต้องการ?</h2>
        <p class="font-body text-body-md text-on-surface-variant">
          ทีมงาน PfoBoard พร้อมช่วยเหลือทุกวัน เวลา 09:00 – 21:00 น.
        </p>
      </div>
      <NuxtLink
        :to="contactTarget"
        class="inline-flex shrink-0 items-center justify-center self-start rounded bg-primary px-5 py-2.5 font-label text-label-md text-on-primary shadow-sm transition-colors hover:bg-secondary sm:self-center"
      >
        ติดต่อทีมงาน
      </NuxtLink>
    </section>
  </div>
</template>
