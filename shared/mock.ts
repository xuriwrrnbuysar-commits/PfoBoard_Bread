import type { CreatorListItem, CreatorPortfolioSummary, CreatorProfileResponse } from './types/creator'
import type {
  PortfolioDetail,
  PortfolioListItem,
  PortfolioProcessStep,
  PortfolioStatus,
} from './types/portfolio'

/**
 * ข้อมูลตัวอย่างกลางที่ใช้ร่วมกันทั้งฝั่งหน้าเว็บและ API fallback
 * ใช้เมื่อฐานข้อมูลยังว่าง (เช่น บน Vercel ที่ไฟล์ SQLite ใน /tmp ถูกล้าง)
 */

export interface MockCategory {
  id: string
  label: string
  icon: string
  image: string
}

export interface MockReview {
  id: string
  author: string
  project: string
  rating: number
  text: string
}

export interface MockCreator {
  id: string
  username: string
  name: string
  avatarUrl: string | null
  bio: string
  specialties: string
  startingPrice: number
  responseTime: string
  rating: number
  completedJobs: number
  available: boolean
  coverImage: string | null
  reviews: MockReview[]
}

export interface MockPortfolio {
  id: string
  creatorUsername: string
  title: string
  category: string
  tags: string
  description: string
  coverImage: string
  images: string[]
  tools: string[]
  processSteps: PortfolioProcessStep[]
  startingPrice: number
  likes: number
  views: number
  status: PortfolioStatus
  publishedAt: string
}

/** หมวดหมู่บริการมาตรฐาน ใช้เหมือนกันทุกหน้า */
export const mockCategories: MockCategory[] = [
  { id: 'all', label: 'ทั้งหมด', icon: 'apps', image: '/images/work-brand-coffee.svg' },
  { id: 'branding', label: 'ออกแบบโลโก้และแบรนด์', icon: 'palette', image: '/images/work-bakery.svg' },
  { id: 'packaging', label: 'บรรจุภัณฑ์และฉลาก', icon: 'inventory_2', image: '/images/work-tea.svg' },
  { id: 'uiux', label: 'เว็บไซต์และ UI/UX', icon: 'desktop_windows', image: '/images/work-app.svg' },
  { id: 'illustration', label: 'ภาพประกอบและกราฟิก', icon: 'brush', image: '/images/work-illustration.svg' },
  { id: 'photo', label: 'ถ่ายภาพและตัดต่อวิดีโอ', icon: 'photo_camera', image: '/images/work-ceramics.svg' },
  { id: 'marketing', label: 'การตลาดและเขียนคอนเทนต์', icon: 'campaign', image: '/images/work-bakery.svg' },
]

export const categoryLabel = (id: string): string =>
  mockCategories.find((category) => category.id === id)?.label ?? 'บริการสร้างสรรค์'

export const mockCreators: MockCreator[] = [
  {
    id: 'creator-pimchanok',
    username: 'demo_creator',
    name: 'พิมพ์ชนก สตูดิโอ',
    avatarUrl: null,
    bio: 'นักออกแบบแบรนด์และบรรจุภัณฑ์ประสบการณ์กว่า 6 ปี ถนัดงานคาเฟ่ เบเกอรี่ และสินค้าออร์แกนิกในสไตล์อบอุ่นเรียบง่าย',
    specialties: 'ออกแบบโลโก้และแบรนด์ • บรรจุภัณฑ์และฉลาก',
    startingPrice: 3500,
    responseTime: 'ตอบกลับภายใน 1 ชม.',
    rating: 4.9,
    completedJobs: 38,
    available: true,
    coverImage: '/images/work-brand-coffee.svg',
    reviews: [
      {
        id: 'review-1',
        author: 'คุณธนกร',
        project: 'ร้านกาแฟคั่วอ่อน',
        rating: 5,
        text: 'ทำงานละเอียด เข้าใจโจทย์เร็ว และส่งไฟล์พร้อมพิมพ์ตรงเวลามากครับ',
      },
      {
        id: 'review-2',
        author: 'คุณณิชา',
        project: 'ร้านชาออร์แกนิก',
        rating: 5,
        text: 'แพ็กเกจสวยตรงใจลูกค้า หลังเปลี่ยนกล่องใหม่ยอดขายหน้าร้านดีขึ้นชัดเจน',
      },
    ],
  },
  {
    id: 'creator-kittipop',
    username: 'kittipop_art',
    name: 'กิตติภพ อาร์ตเวิร์ก',
    avatarUrl: null,
    bio: 'ภาพประกอบบรรณาธิการและงานตัวอักษรไทยร่วมสมัย ชอบเล่าเรื่องเรียบง่ายด้วยเส้นสายนุ่มนวลและสีอบอุ่น',
    specialties: 'ภาพประกอบและกราฟิก • ตัวอักษรไทย',
    startingPrice: 2500,
    responseTime: 'ตอบกลับภายใน 2 ชม.',
    rating: 4.8,
    completedJobs: 52,
    available: true,
    coverImage: '/images/work-illustration.svg',
    reviews: [
      {
        id: 'review-3',
        author: 'คุณปวีณา',
        project: 'คอลัมน์ไลฟ์สไตล์',
        rating: 5,
        text: 'ภาพประกอบสื่ออารมณ์ได้ตรงมาก ปรับแก้เร็วและคุยง่ายค่ะ',
      },
      {
        id: 'review-4',
        author: 'คุณภาณุ',
        project: 'โปสเตอร์งานวัฒนธรรม',
        rating: 4.8,
        text: 'งานตัวอักษรมีเอกลักษณ์ ใช้ต่อได้หลายสื่อตามที่ต้องการ',
      },
    ],
  },
  {
    id: 'creator-thanapat',
    username: 'thanapat_design',
    name: 'ธนภัทร ดีไซน์',
    avatarUrl: null,
    bio: 'ออกแบบเว็บไซต์และประสบการณ์ใช้งานให้ธุรกิจเล็ก ๆ ดูทันสมัย เข้าใจง่าย และใช้งานได้จริงบนทุกหน้าจอ',
    specialties: 'เว็บไซต์และ UI/UX • เว็บแอปพลิเคชัน',
    startingPrice: 6000,
    responseTime: 'ตอบกลับภายใน 3 ชม.',
    rating: 4.9,
    completedJobs: 41,
    available: true,
    coverImage: '/images/work-app.svg',
    reviews: [
      {
        id: 'review-5',
        author: 'คุณมินท์',
        project: 'เว็บไซต์ที่พัก',
        rating: 5,
        text: 'ขั้นตอนจองเข้าใจง่ายขึ้นมาก ลูกค้าสอบถามทางโทรศัพท์ลดลงเยอะ',
      },
      {
        id: 'review-6',
        author: 'คุณเจมส์',
        project: 'ร้านกาแฟออนไลน์',
        rating: 4.8,
        text: 'ส่งงานไว มีคำอธิบายการใช้งานให้ทีมร้านเข้าใจได้ทันที',
      },
    ],
  },
  {
    id: 'creator-nattawut',
    username: 'nattawut_craft',
    name: 'ณัฐวุฒิ คราฟต์',
    avatarUrl: null,
    bio: 'ช่างภาพสินค้าและนักตัดต่อวิดีโอสายธรรมชาติ เน้นแสงนุ่มและองค์ประกอบเรียบง่ายให้สินค้าดูมีคุณภาพ',
    specialties: 'ถ่ายภาพและตัดต่อวิดีโอ • ภาพสินค้า',
    startingPrice: 4200,
    responseTime: 'ตอบกลับภายใน 1 ชม.',
    rating: 4.7,
    completedJobs: 27,
    available: false,
    coverImage: '/images/work-ceramics.svg',
    reviews: [
      {
        id: 'review-7',
        author: 'คุณอร',
        project: 'ร้านเซรามิกแฮนด์เมด',
        rating: 5,
        text: 'ภาพสินค้าออกมาสวยเกินคาด เห็นรายละเอียดเนื้อดินชัดเจนมากค่ะ',
      },
      {
        id: 'review-8',
        author: 'คุณบี',
        project: 'คอลเลกชันผ้าลินิน',
        rating: 4.5,
        text: 'วิดีโอสั้นตัดได้กระชับ ใช้ลงโซเชียลแล้วยอดเข้าชมดีขึ้น',
      },
    ],
  },
  {
    id: 'creator-siriporn',
    username: 'siriporn_content',
    name: 'ศิริพร คอนเทนต์',
    avatarUrl: null,
    bio: 'วางแผนคอนเทนต์และเขียนข้อความโฆษณาให้แบรนด์เล็ก ๆ เข้าถึงลูกค้าได้ง่าย ด้วยน้ำเสียงเป็นกันเองและข้อมูลที่ชัดเจน',
    specialties: 'การตลาดและเขียนคอนเทนต์ • โฆษณาออนไลน์',
    startingPrice: 2800,
    responseTime: 'ตอบกลับภายใน 2 ชม.',
    rating: 4.8,
    completedJobs: 46,
    available: true,
    coverImage: '/images/work-bakery.svg',
    reviews: [
      {
        id: 'review-9',
        author: 'คุณรุ่ง',
        project: 'เพจร้านอาหาร',
        rating: 5,
        text: 'คอนเทนต์อ่านง่ายและตรงกลุ่ม ลูกค้าทักมาถามโปรโมชันเพิ่มขึ้นชัดเจน',
      },
      {
        id: 'review-10',
        author: 'คุณฝน',
        project: 'เพจสุขภาพ',
        rating: 4.6,
        text: 'วางแผนโพสต์เป็นระบบ ทำตามง่าย และข้อความไม่แข็งจนเกินไป',
      },
    ],
  },
  {
    id: 'creator-chayanon',
    username: 'chayanon_studio',
    name: 'ชญานนท์ สตูดิโอ',
    avatarUrl: null,
    bio: 'สตูดิโอเล็ก ๆ ที่ทำงานออกแบบแบรนด์และภาพประกอบสำหรับร้านอาหาร เบเกอรี่ และสินค้าทำมือ โดยเน้นรายละเอียดที่สื่อความเป็นไทย',
    specialties: 'ออกแบบโลโก้และแบรนด์ • ภาพประกอบและกราฟิก',
    startingPrice: 3200,
    responseTime: 'ตอบกลับภายใน 4 ชม.',
    rating: 4.7,
    completedJobs: 33,
    available: true,
    coverImage: '/images/work-bakery.svg',
    reviews: [
      {
        id: 'review-11',
        author: 'คุณต้น',
        project: 'ร้านเบเกอรี่โฮมเมด',
        rating: 5,
        text: 'ได้โลโก้ที่สื่อความเป็นร้านเราได้ดีมาก ทีมงานชอบทุกคน',
      },
      {
        id: 'review-12',
        author: 'คุณแนน',
        project: 'กล่องขนมธัญพืช',
        rating: 4.5,
        text: 'งานออกแบบเรียบร้อย น่ารัก และส่งไฟล์ครบตามกำหนด',
      },
    ],
  },
]

const brandProcess: PortfolioProcessStep[] = [
  { title: '1. ทำความเข้าใจแบรนด์', detail: 'พูดคุยถึงกลุ่มลูกค้า จุดเด่น และโทนที่อยากสื่อสาร' },
  { title: '2. ร่างแนวทางภาพ', detail: 'นำเสนอโลโก้ 2–3 แนวทางพร้อมตัวอย่างการใช้งาน' },
  { title: '3. ปรับแก้และส่งมอบ', detail: 'ปรับแก้ตามความเห็น และส่งไฟล์พร้อมใช้ครบชุด' },
]

const packagingProcess: PortfolioProcessStep[] = [
  { title: '1. ศึกษาสินค้าและชั้นวาง', detail: 'ดูขนาดสินค้า กลุ่มลูกค้า และบรรยากาศร้าน' },
  { title: '2. ออกแบบโครงสร้างและหน้ากล่อง', detail: 'ทดลองรูปทรงและวางลำดับข้อมูลให้อ่านง่าย' },
  { title: '3. ตรวจไฟล์ก่อนผลิต', detail: 'ตรวจสีและระยะตัดก่อนส่งโรงพิมพ์' },
]

const webProcess: PortfolioProcessStep[] = [
  { title: '1. เก็บโจทย์และวางโครงหน้า', detail: 'จัดลำดับเนื้อหาให้ลูกค้าใช้งานง่ายที่สุด' },
  { title: '2. ออกแบบหน้าจอ', detail: 'ออกแบบหน้าจอหลักและปรับให้เข้ากับมือถือ' },
  { title: '3. ทดลองใช้งานและส่งมอบ', detail: 'ทดลองกดใช้งานจริงและปรับรายละเอียดสุดท้าย' },
]

const illustrationProcess: PortfolioProcessStep[] = [
  { title: '1. รวบรวมอารมณ์ภาพ', detail: 'เลือกโทนสีและตัวอย่างงานที่ต้องการ' },
  { title: '2. ร่างเส้นและลงสี', detail: 'วาดภาพหลักและปรับองค์ประกอบให้สมดุล' },
  { title: '3. ปรับรายละเอียด', detail: 'เก็บรายละเอียดและส่งไฟล์ตามขนาดที่ใช้จริง' },
]

const photoProcess: PortfolioProcessStep[] = [
  { title: '1. วางแนวภาพและจัดแสง', detail: 'เลือกฉากหลังและแสงให้เข้ากับสินค้า' },
  { title: '2. ถ่ายภาพและเก็บรายละเอียด', detail: 'ถ่ายหลายมุมเพื่อให้เลือกใช้งานได้หลากหลาย' },
  { title: '3. คัดเลือกและตัดต่อ', detail: 'ปรับสีและตัดต่อวิดีโอให้พร้อมเผยแพร่' },
]

const marketingProcess: PortfolioProcessStep[] = [
  { title: '1. วางแผนคอนเทนต์', detail: 'กำหนดกลุ่มเป้าหมายและช่องทางที่เหมาะกับแบรนด์' },
  { title: '2. เขียนและออกแบบโพสต์', detail: 'เขียนข้อความและออกแบบภาพให้ตรงกับน้ำเสียงแบรนด์' },
  { title: '3. ตรวจก่อนเผยแพร่', detail: 'ตรวจความถูกต้องและปรับตามผลตอบรับช่วงแรก' },
]

export const mockPortfolios: MockPortfolio[] = [
  {
    id: 'brand-coffee',
    creatorUsername: 'demo_creator',
    title: 'ออกแบบแบรนด์ร้านกาแฟคั่วอ่อน',
    category: 'branding',
    tags: 'โลโก้ • คู่มือแบรนด์',
    description:
      'ออกแบบอัตลักษณ์ให้ร้านกาแฟคั่วอ่อนในเชียงใหม่ ตั้งแต่โลโก้ สี ตัวอักษร ไปจนถึงตัวอย่างการใช้งานบนแก้วและถุงกาแฟ โทนอบอุ่นเป็นธรรมชาติ ใช้งานง่ายทั้งหน้าร้านและออนไลน์',
    coverImage: '/images/work-brand-coffee.svg',
    images: [
      '/images/work-brand-coffee.svg',
      '/images/work-bakery.svg',
      '/images/work-tea.svg',
      '/images/work-typography.svg',
    ],
    tools: ['โลโก้พร้อมใช้', 'คู่มือแบรนด์', 'ตัวอย่างบรรจุภัณฑ์', 'ไฟล์สำหรับพิมพ์'],
    processSteps: brandProcess,
    startingPrice: 4500,
    likes: 148,
    views: 2410,
    status: 'available',
    publishedAt: '2026-11-18T09:00:00+07:00',
  },
  {
    id: 'slow-life-illustration',
    creatorUsername: 'kittipop_art',
    title: 'ชุดภาพประกอบวิถีชีวิตเรียบง่าย',
    category: 'illustration',
    tags: 'ภาพประกอบ • บทความ',
    description:
      'ชุดภาพประกอบสำหรับคอลัมน์ไลฟ์สไตล์ที่เล่าเรื่องการพักผ่อนและธรรมชาติ ใช้เส้นนุ่มนวลพร้อมสีน้ำอบอุ่น เหมาะกับนิตยสาร เว็บไซต์ และโพสต์บนโซเชียล',
    coverImage: '/images/work-illustration.svg',
    images: [
      '/images/work-illustration.svg',
      '/images/work-typography.svg',
      '/images/work-bakery.svg',
      '/images/work-fashion.svg',
    ],
    tools: ['ภาพประกอบ 6 ภาพ', 'ไฟล์ความละเอียดสูง', 'ขนาดสำหรับโซเชียล', 'สิทธิ์ใช้งานเต็ม'],
    processSteps: illustrationProcess,
    startingPrice: 2500,
    likes: 214,
    views: 3180,
    status: 'available',
    publishedAt: '2026-11-27T10:00:00+07:00',
  },
  {
    id: 'nature-stay-app',
    creatorUsername: 'thanapat_design',
    title: 'ออกแบบแอปจองที่พักโทนธรรมชาติ',
    category: 'uiux',
    tags: 'แอปมือถือ • ประสบการณ์ใช้งาน',
    description:
      'ออกแบบประสบการณ์จองที่พักให้ใช้งานง่ายตั้งแต่ค้นหา เลือกห้อง ไปจนถึงยืนยันการจอง หน้าจอโทนไม้ธรรมชาติ อ่านง่าย และเหมาะกับผู้ใช้ทุกวัย',
    coverImage: '/images/work-app.svg',
    images: [
      '/images/work-app.svg',
      '/images/work-brand-coffee.svg',
      '/images/work-illustration.svg',
      '/images/work-fashion.svg',
    ],
    tools: ['หน้าจอต้นแบบ', 'ตัวอย่างการใช้งาน', 'ชุดสีและตัวอักษร', 'ไฟล์ส่งต่อทีมพัฒนา'],
    processSteps: webProcess,
    startingPrice: 6000,
    likes: 96,
    views: 1740,
    status: 'available',
    publishedAt: '2026-11-19T14:00:00+07:00',
  },
  {
    id: 'organic-tea',
    creatorUsername: 'demo_creator',
    title: 'ออกแบบบรรจุภัณฑ์ใบชาออร์แกนิก',
    category: 'packaging',
    tags: 'บรรจุภัณฑ์ • ฉลากสินค้า',
    description:
      'ออกแบบกล่องและซองใบชาออร์แกนิกให้เปิดใช้ง่าย วัสดุเป็นมิตรกับสิ่งแวดล้อม พร้อมฉลากที่เล่าเรื่องแหล่งปลูกบนดอยอย่างชัดเจน',
    coverImage: '/images/work-tea.svg',
    images: [
      '/images/work-tea.svg',
      '/images/work-bakery.svg',
      '/images/work-brand-coffee.svg',
      '/images/work-typography.svg',
    ],
    tools: ['แบบกล่องและซอง', 'ฉลากสินค้า', 'ไฟล์พร้อมพิมพ์', 'ตัวอย่างงานพิมพ์'],
    processSteps: packagingProcess,
    startingPrice: 3200,
    likes: 182,
    views: 2650,
    status: 'available',
    publishedAt: '2026-11-25T11:00:00+07:00',
  },
  {
    id: 'ceramics-photo',
    creatorUsername: 'nattawut_craft',
    title: 'ภาพถ่ายสินค้าเซรามิกแฮนด์เมด',
    category: 'photo',
    tags: 'ภาพสินค้า • ตัดต่อภาพ',
    description:
      'ชุดภาพถ่ายสินค้าเซรามิกแฮนด์เมดสำหรับร้านค้าออนไลน์ จัดแสงนุ่มและเก็บรายละเอียดพื้นผิวให้เห็นความตั้งใจในทุกชิ้นงาน',
    coverImage: '/images/work-ceramics.svg',
    images: [
      '/images/work-ceramics.svg',
      '/images/work-fashion.svg',
      '/images/work-tea.svg',
      '/images/work-bakery.svg',
    ],
    tools: ['ภาพสินค้า 15 ภาพ', 'ภาพไลฟ์สไตล์', 'ไฟล์ปรับแต่งแล้ว', 'ขนาดสำหรับร้านค้าออนไลน์'],
    processSteps: photoProcess,
    startingPrice: 4200,
    likes: 129,
    views: 1980,
    status: 'full',
    publishedAt: '2026-11-12T16:00:00+07:00',
  },
  {
    id: 'thai-typography',
    creatorUsername: 'kittipop_art',
    title: 'โปสเตอร์ตัวอักษรไทยร่วมสมัย',
    category: 'illustration',
    tags: 'ตัวอักษร • โปสเตอร์',
    description:
      'ชุดโปสเตอร์ทดลองรูปทรงตัวอักษรไทย ผสมจังหวะของหัวตัดและเส้นโค้งร่วมสมัย เพื่อสื่อสารวัฒนธรรมไทยในมุมมองใหม่',
    coverImage: '/images/work-typography.svg',
    images: [
      '/images/work-typography.svg',
      '/images/work-illustration.svg',
      '/images/work-brand-coffee.svg',
      '/images/work-app.svg',
    ],
    tools: ['โปสเตอร์ 4 แบบ', 'ไฟล์พร้อมพิมพ์', 'ขนาดสำหรับโซเชียล', 'คำอธิบายแนวคิด'],
    processSteps: illustrationProcess,
    startingPrice: 2800,
    likes: 175,
    views: 2210,
    status: 'available',
    publishedAt: '2026-11-28T13:00:00+07:00',
  },
  {
    id: 'bakery-rebrand',
    creatorUsername: 'chayanon_studio',
    title: 'ปรับภาพลักษณ์ร้านเบเกอรี่โฮมเมด',
    category: 'branding',
    tags: 'โลโก้ • หน้าร้าน',
    description:
      'ปรับภาพลักษณ์ร้านเบเกอรี่โฮมเมดให้ดูอบอุ่นและทันสมัยขึ้น พร้อมออกแบบเมนู ป้ายหน้าร้าน และชุดภาพสำหรับโซเชียลที่ใช้งานได้จริง',
    coverImage: '/images/work-bakery.svg',
    images: [
      '/images/work-bakery.svg',
      '/images/work-brand-coffee.svg',
      '/images/work-tea.svg',
      '/images/work-ceramics.svg',
    ],
    tools: ['โลโก้และสีแบรนด์', 'เมนูและป้ายร้าน', 'แม่แบบโพสต์', 'คู่มือการใช้งาน'],
    processSteps: brandProcess,
    startingPrice: 3500,
    likes: 163,
    views: 2040,
    status: 'available',
    publishedAt: '2026-11-26T09:30:00+07:00',
  },
  {
    id: 'linen-lookbook',
    creatorUsername: 'nattawut_craft',
    title: 'ภาพและวิดีโอแฟชั่นผ้าลินินธรรมชาติ',
    category: 'photo',
    tags: 'ภาพแฟชั่น • วิดีโอสั้น',
    description:
      'ชุดภาพและวิดีโอสั้นสำหรับคอลเลกชันผ้าลินินธรรมชาติ ถ่ายทอดความเบาสบายด้วยแสงธรรมชาติและการจัดวางที่เรียบง่ายแต่มีรายละเอียด',
    coverImage: '/images/work-fashion.svg',
    images: [
      '/images/work-fashion.svg',
      '/images/work-ceramics.svg',
      '/images/work-illustration.svg',
      '/images/work-typography.svg',
    ],
    tools: ['ภาพแฟชั่น 12 ภาพ', 'วิดีโอสั้น 15 วินาที', 'ไฟล์ปรับสีแล้ว', 'ขนาดสำหรับโซเชียล'],
    processSteps: photoProcess,
    startingPrice: 5000,
    likes: 112,
    views: 1560,
    status: 'available',
    publishedAt: '2026-11-21T08:00:00+07:00',
  },
  {
    id: 'coffee-website',
    creatorUsername: 'thanapat_design',
    title: 'ออกแบบเว็บไซต์ร้านกาแฟออนไลน์',
    category: 'uiux',
    tags: 'เว็บไซต์ • สั่งซื้อออนไลน์',
    description:
      'ออกแบบเว็บไซต์ร้านกาแฟให้ลูกค้าเลือกเมนู สั่งซื้อ และติดตามข่าวสารได้ในที่เดียว หน้าตาสะอาด ใช้งานง่ายทั้งคอมพิวเตอร์และมือถือ',
    coverImage: '/images/work-brand-coffee.svg',
    images: [
      '/images/work-brand-coffee.svg',
      '/images/work-app.svg',
      '/images/work-bakery.svg',
      '/images/work-tea.svg',
    ],
    tools: ['หน้าจอ 5 หน้า', 'เมนูและตะกร้าสินค้า', 'ตัวอย่างบนมือถือ', 'ไฟล์ส่งต่อทีมพัฒนา'],
    processSteps: webProcess,
    startingPrice: 7500,
    likes: 88,
    views: 1420,
    status: 'available',
    publishedAt: '2026-11-29T10:30:00+07:00',
  },
  {
    id: 'snack-box',
    creatorUsername: 'chayanon_studio',
    title: 'ออกแบบกล่องขนมธัญพืชพร้อมจำหน่าย',
    category: 'packaging',
    tags: 'กล่องสินค้า • ฉลาก',
    description:
      'ออกแบบกล่องขนมธัญพืชสำหรับวางจำหน่ายในร้านค้าและตลาดออนไลน์ โดดเด่นบนชั้นวางด้วยสีธรรมชาติและข้อมูลที่อ่านง่าย',
    coverImage: '/images/work-bakery.svg',
    images: [
      '/images/work-bakery.svg',
      '/images/work-tea.svg',
      '/images/work-brand-coffee.svg',
      '/images/work-ceramics.svg',
    ],
    tools: ['แบบกล่อง', 'ฉลากสินค้า', 'ไฟล์พร้อมพิมพ์', 'ข้อความบนบรรจุภัณฑ์'],
    processSteps: packagingProcess,
    startingPrice: 3800,
    likes: 134,
    views: 1890,
    status: 'available',
    publishedAt: '2026-12-02T09:00:00+07:00',
  },
  {
    id: 'restaurant-campaign',
    creatorUsername: 'siriporn_content',
    title: 'แคมเปญโฆษณาร้านอาหารออนไลน์',
    category: 'marketing',
    tags: 'โฆษณาออนไลน์ • วางแผนคอนเทนต์',
    description:
      'วางแผนและเขียนชุดโฆษณาสำหรับร้านอาหารให้เข้าถึงลูกค้าในพื้นที่ พร้อมข้อความและภาพที่สื่อโปรโมชันได้ชัดเจน ไม่ยัดเยียดจนเกินไป',
    coverImage: '/images/work-bakery.svg',
    images: [
      '/images/work-bakery.svg',
      '/images/work-brand-coffee.svg',
      '/images/work-fashion.svg',
      '/images/work-tea.svg',
    ],
    tools: ['แผนคอนเทนต์ 2 สัปดาห์', 'ข้อความโฆษณา 8 ชุด', 'ตัวอย่างภาพโพสต์', 'คำแนะนำการวัดผล'],
    processSteps: marketingProcess,
    startingPrice: 2800,
    likes: 121,
    views: 1680,
    status: 'available',
    publishedAt: '2026-12-03T11:00:00+07:00',
  },
  {
    id: 'wellness-content',
    creatorUsername: 'siriporn_content',
    title: 'ชุดคอนเทนต์ให้ความรู้เพจสุขภาพ',
    category: 'marketing',
    tags: 'เขียนคอนเทนต์ • ออกแบบโพสต์',
    description:
      'เขียนและออกแบบชุดคอนเทนต์ให้ความรู้สำหรับเพจสุขภาพ เปลี่ยนเรื่องยากให้เข้าใจง่าย ด้วยน้ำเสียงเป็นกันเองและภาพประกอบที่อ่านสบายตา',
    coverImage: '/images/work-illustration.svg',
    images: [
      '/images/work-illustration.svg',
      '/images/work-typography.svg',
      '/images/work-bakery.svg',
      '/images/work-app.svg',
    ],
    tools: ['โพสต์ 10 ชิ้น', 'แคปชันและแฮชแท็ก', 'ภาพประกอบประกอบโพสต์', 'ปฏิทินการโพสต์'],
    processSteps: marketingProcess,
    startingPrice: 3200,
    likes: 98,
    views: 1310,
    status: 'available',
    publishedAt: '2026-12-05T14:00:00+07:00',
  },
]

export function findMockPortfolio(id: string): MockPortfolio | null {
  return mockPortfolios.find((portfolio) => portfolio.id === id) ?? null
}

export function findMockCreator(username: string): MockCreator | null {
  return mockCreators.find((creator) => creator.username === username) ?? null
}

export function mockPortfolioDetail(id: string): PortfolioDetail | null {
  const item = findMockPortfolio(id)
  if (!item) return null

  const creator = findMockCreator(item.creatorUsername)

  return {
    id: item.id,
    title: item.title,
    category: item.category,
    tags: item.tags,
    description: item.description,
    coverImage: item.coverImage,
    images: item.images,
    tools: item.tools,
    processSteps: item.processSteps,
    startingPrice: item.startingPrice,
    likes: item.likes,
    views: item.views,
    status: item.status,
    publishedAt: item.publishedAt,
    creator: {
      id: creator?.id ?? item.creatorUsername,
      username: creator?.username ?? item.creatorUsername,
      name: creator?.name ?? 'ครีเอเตอร์ PfoBoard',
      avatarUrl: creator?.avatarUrl ?? null,
      bio: creator?.bio ?? null,
      specialties: creator?.specialties ?? categoryLabel(item.category),
      rating: creator?.rating ?? 0,
      completedJobs: creator?.completedJobs ?? 0,
      responseTime: creator?.responseTime ?? 'ตอบกลับภายใน 1 วัน',
      startingPrice: creator?.startingPrice ?? item.startingPrice,
      available: creator?.available ?? item.status === 'available',
    },
  }
}

export function mockPortfolioList(options: {
  q?: string
  category?: string
  minPrice?: number
  maxPrice?: number
  available?: boolean
  limit?: number
} = {}): PortfolioListItem[] {
  const { q = '', category = '', minPrice, maxPrice, available, limit = 24 } = options
  const needle = q.trim().toLowerCase()

  return mockPortfolios
    .filter((item) => {
      if (category && item.category !== category) return false
      if (minPrice !== undefined && item.startingPrice < minPrice) return false
      if (maxPrice !== undefined && item.startingPrice > maxPrice) return false
      if (available === true && item.status !== 'available') return false
      if (needle) {
        const creator = findMockCreator(item.creatorUsername)
        const haystack = `${item.title} ${item.tags} ${item.description} ${creator?.name ?? ''}`.toLowerCase()
        if (!haystack.includes(needle)) return false
      }
      return true
    })
    .sort((a, b) => b.likes - a.likes)
    .slice(0, limit)
    .map((item) => ({
      id: item.id,
      title: item.title,
      tags: item.tags,
      creator: findMockCreator(item.creatorUsername)?.name ?? 'ครีเอเตอร์ PfoBoard',
      likes: item.likes,
      status: item.status,
      category: item.category,
      image: item.coverImage,
      publishedAt: item.publishedAt,
    }))
}

function toCreatorListItem(creator: MockCreator, portfolioCount: number): CreatorListItem {
  return {
    id: creator.id,
    username: creator.username,
    name: creator.name,
    avatarUrl: creator.avatarUrl,
    bio: creator.bio,
    specialties: creator.specialties,
    rating: creator.rating,
    completedJobs: creator.completedJobs,
    responseTime: creator.responseTime,
    startingPrice: creator.startingPrice,
    available: creator.available,
    coverImage: creator.coverImage,
    portfolioCount,
  }
}

export function mockCreatorList(options: { q?: string; available?: boolean; limit?: number } = {}): CreatorListItem[] {
  const { q = '', available, limit = 24 } = options
  const needle = q.trim().toLowerCase()

  return mockCreators
    .filter((creator) => {
      if (available === true && !creator.available) return false
      if (needle) {
        const haystack = `${creator.name} ${creator.username} ${creator.specialties} ${creator.bio}`.toLowerCase()
        if (!haystack.includes(needle)) return false
      }
      return true
    })
    .sort((a, b) => b.rating - a.rating || b.completedJobs - a.completedJobs)
    .slice(0, limit)
    .map((creator) => toCreatorListItem(creator, creatorPortfolioCount(creator.username)))
}

export function creatorPortfolioCount(username: string): number {
  return mockPortfolios.filter((item) => item.creatorUsername === username).length
}

export function mockCreatorProfile(username: string): CreatorProfileResponse | null {
  const creator = findMockCreator(username)
  if (!creator) return null

  const items = mockPortfolios
    .filter((item) => item.creatorUsername === username)
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
    .map((item): CreatorPortfolioSummary => ({
      id: item.id,
      title: item.title,
      tags: item.tags,
      category: item.category,
      image: item.coverImage,
      likes: item.likes,
      startingPrice: item.startingPrice,
      publishedAt: item.publishedAt,
    }))

  return {
    creator: toCreatorListItem(creator, items.length),
    portfolios: items,
  }
}

export const mockReviews = (username: string): MockReview[] =>
  findMockCreator(username)?.reviews ?? []
