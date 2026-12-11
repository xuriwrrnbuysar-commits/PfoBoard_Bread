export type PortfolioStatus = 'available' | 'full'

export interface Category {
  id: string
  label: string
  image: string
  icon: string
}

export interface Portfolio {
  id: string
  title: string
  tags: string
  creator: string
  likes: number
  status: PortfolioStatus
  category: string
  image: string
  publishedAt: string
}

export interface Creator {
  id: string
  name: string
  specialties: string
  startingPrice: number
  responseTime: string
  available: boolean
}

export const categories: Category[] = [
  { id: 'all', label: 'ทั้งหมด', image: '/images/work-brand-coffee.svg', icon: 'apps' },
  { id: 'branding', label: 'สร้างแบรนด์', image: '/images/work-bakery.svg', icon: 'palette' },
  { id: 'packaging', label: 'บรรจุภัณฑ์', image: '/images/work-tea.svg', icon: 'inventory_2' },
  { id: 'illustration', label: 'ภาพประกอบ', image: '/images/work-illustration.svg', icon: 'brush' },
  { id: 'uiux', label: 'ออกแบบ UI/UX', image: '/images/work-app.svg', icon: 'dashboard' },
  { id: 'photo', label: 'ถ่ายภาพสินค้า', image: '/images/work-ceramics.svg', icon: 'photo_camera' },
  { id: 'typography', label: 'ตัวอักษรไทย', image: '/images/work-typography.svg', icon: 'text_fields' },
]

export const serviceCategories = categories.filter((category) => category.id !== 'all')

export const portfolios: Portfolio[] = [
  {
    id: 'brand-coffee',
    title: 'แบรนด์ร้านกาแฟคั่วอ่อน',
    tags: 'Branding • Packaging',
    creator: 'พิมพ์ชนก ส.',
    likes: 148,
    status: 'available',
    category: 'branding',
    image: '/images/work-brand-coffee.svg',
    publishedAt: '2026-11-22',
  },
  {
    id: 'slow-life-illustration',
    title: 'ภาพประกอบชุดวิถีสโลว์ไลฟ์',
    tags: 'Illustration • Editorial',
    creator: 'กิตติภพ ว.',
    likes: 214,
    status: 'available',
    category: 'illustration',
    image: '/images/work-illustration.svg',
    publishedAt: '2026-11-27',
  },
  {
    id: 'nature-stay-app',
    title: 'แอปจองที่พักโทนไม้ธรรมชาติ',
    tags: 'UI/UX • Mobile App',
    creator: 'ธนภัทร ช.',
    likes: 96,
    status: 'available',
    category: 'uiux',
    image: '/images/work-app.svg',
    publishedAt: '2026-11-19',
  },
  {
    id: 'organic-tea',
    title: 'บรรจุภัณฑ์ใบชาออร์แกนิก',
    tags: 'Packaging • Print',
    creator: 'พิมพ์ชนก ส.',
    likes: 182,
    status: 'available',
    category: 'packaging',
    image: '/images/work-tea.svg',
    publishedAt: '2026-11-25',
  },
  {
    id: 'ceramics-photo',
    title: 'ภาพถ่ายเซรามิกแฮนด์เมด',
    tags: 'Photography • Product',
    creator: 'ณัฐวุฒิ ศ.',
    likes: 129,
    status: 'full',
    category: 'photo',
    image: '/images/work-ceramics.svg',
    publishedAt: '2026-11-12',
  },
  {
    id: 'thai-typography',
    title: 'โปสเตอร์ไทโปกราฟีไทยร่วมสมัย',
    tags: 'Typography • Poster',
    creator: 'กิตติภพ ว.',
    likes: 175,
    status: 'available',
    category: 'typography',
    image: '/images/work-typography.svg',
    publishedAt: '2026-11-28',
  },
  {
    id: 'bakery-rebrand',
    title: 'รีแบรนด์ร้านเบเกอรี่โฮมเมด',
    tags: 'Branding • Menu Design',
    creator: 'ธนภัทร ช.',
    likes: 163,
    status: 'available',
    category: 'branding',
    image: '/images/work-bakery.svg',
    publishedAt: '2026-11-26',
  },
  {
    id: 'linen-lookbook',
    title: 'ลุคบุ๊กแฟชั่นผ้าลินินธรรมชาติ',
    tags: 'Art Direction • Photo',
    creator: 'ณัฐวุฒิ ศ.',
    likes: 112,
    status: 'available',
    category: 'photo',
    image: '/images/work-fashion.svg',
    publishedAt: '2026-11-21',
  },
]

export const risingCreators: Creator[] = [
  {
    id: 'pimchanok',
    name: 'พิมพ์ชนก สตูดิโอ',
    specialties: 'Branding • Packaging',
    startingPrice: 3500,
    responseTime: 'ตอบกลับใน 1 ชม.',
    available: true,
  },
  {
    id: 'kittipop',
    name: 'กิตติภพ อาร์ตเวิร์ก',
    specialties: 'Illustration • Type',
    startingPrice: 2500,
    responseTime: 'ตอบกลับใน 2 ชม.',
    available: true,
  },
  {
    id: 'thanapat',
    name: 'ธนภัทร ดีไซน์',
    specialties: 'UI/UX • Web Design',
    startingPrice: 6000,
    responseTime: 'ตอบกลับใน 3 ชม.',
    available: true,
  },
  {
    id: 'nattawut',
    name: 'ณัฐวุฒิ คราฟต์',
    specialties: 'Product Photo • Art',
    startingPrice: 4200,
    responseTime: 'ตอบกลับใน 1 ชม.',
    available: false,
  },
]
