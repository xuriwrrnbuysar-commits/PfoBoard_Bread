# PfoBoard

พื้นที่แสดงผลงาน (portfolio) + รับงานครีเอทีฟในสไตล์ Fastwork — สร้างด้วย **Nuxt 4**, **Nitro**, **SQLite + Drizzle ORM** และ **Tailwind CSS 4** ตามดีไซน์ high-fidelity จาก Stitch

รอบนี้ส่ง **ระบบสมาชิก (Authentication)** เป็นเฟสแรก: หน้า Login, Register, Session ฝั่งเซิร์ฟเวอร์, หน้า Discover Feed และ Dashboard หลังเข้าสู่ระบบ

> **สำหรับสมาชิกทีม:** อ่านข้อตกลง branching strategy, commit message และขั้นตอนใช้ GitHub Desktop ได้ที่ [CONTRIBUTING.md](./CONTRIBUTING.md)
>
> `main` = โค้ดพร้อม production (แก้ผ่าน PR เท่านั้น) · `develop` = branch รวมงาน/testing · `feature/...` = งานย่อยของแต่ละคน

---

## ทำไมเลือก Backend ชุดนี้

| ชั้น | เลือกใช้ | เหตุผล |
| --- | --- | --- |
| Full-stack framework | **Nuxt 4 + Nitro** | Nitro คือ backend ในตัว (server routes, middleware, validation) ไม่ต้องแยก Express/NestJS ให้ deploy ยุ่งยาก และได้ SSR/SEO ที่สำคัญมากสำหรับหน้า portfolio ที่ต้องถูกค้นเจอ |
| ฐานข้อมูล | **SQLite (better-sqlite3)** | ข้อมูลช่วงแรกไม่ได้ massive, ไฟล์เดียว, backup ง่าย, query เร็วมากบนเครื่องเดียว เหมาะกับ MVP และงาน freelance ไม่ต้องจ่ายค่า DB |
| ORM | **Drizzle ORM** | Type-safe, SQL-first, เบา, migration ทำงานร่วมกับ drizzle-kit และย้ายไป PostgreSQL/Turso ได้โดยแก้ไม่มาก |
| Auth | **Opaque session + httpOnly cookie** | เก็บ session ใน SQLite (เพิกถอนได้ทันที), token เก็บเป็น SHA-256 hash, รหัสผ่าน hash ด้วย **scrypt** (built-in `node:crypto`) ไม่ต้องพึ่งบริการภายนอก |
| Styling | **Tailwind CSS 4 + design tokens** | แปลง token จาก Stitch (สี, ฟอนต์ Kanit/Sarabun, radius, motion) มาเป็น `@theme` ใช้ร่วมกันทั้งเว็บ |

> หากวันหนึ่งต้องสเกลหลายเครื่อง: เปลี่ยน SQLite → PostgreSQL (Drizzle เปลี่ยน driver), ย้าย rate limit/session cache ไป Redis และเพิ่มอีเมลยืนยันตัวตนได้โดยโครงสร้างเดิมไม่ต้องรื้อ

---

## เริ่มใช้งาน

```bash
npm install
npm run dev
```

เปิด http://localhost:3000

### บัญชีทดลอง (สร้างอัตโนมัติในโหมด dev)

| บทบาท | อีเมล | รหัสผ่าน |
| --- | --- | --- |
| ครีเอเตอร์ | `demo@pfoboard.th` | `demo1234` |
| ผู้ว่าจ้าง | `client@pfoboard.th` | `client1234` |

หรือสมัครใหม่ได้ที่ `/register` (ชื่อผู้ใช้ a-z, 0-9, `_` ความยาว 3–20 ตัวอักษร)

### คำสั่งที่มีให้

```bash
npm run dev          # dev server + auto seed บัญชีตัวอย่าง
npm run build        # production build
npm run preview      # preview build
npm run db:seed      # seed บัญชีตัวอย่างด้วยมือ
npm run db:generate  # สร้าง migration ด้วย drizzle-kit (เมื่อ schema โตขึ้น)
```

ตัวแปรสภาพแวดล้อมดูที่ `.env.example` (`NUXT_DATABASE_PATH`, `NUXT_SEED_DEMO`)

---

## โครงสร้างโปรเจกต์

```
app/
  assets/css/main.css        # Tailwind 4 + design tokens จาก Stitch
  components/                # AppLogo, AuthShell, SiteHeader, PortfolioCard, ...
  composables/useAuth.ts     # state ผู้ใช้ + login/register/logout
  data/discovery.ts          # mock feed (จะเปลี่ยนเป็น API/DB ในเฟสถัดไป)
  layouts/default.vue        # shell + header/footer
  layouts/auth.vue           # shell หน้า login/register
  middleware/                # auth (protect) / guest (กันคนล็อกอินแล้วเข้า login)
  pages/index.vue            # Discover feed
  pages/login.vue            # หน้าเข้าสู่ระบบ
  pages/register.vue         # หน้าสมัครสมาชิก
  pages/dashboard.vue        # หลังเข้าสู่ระบบ
  plugins/auth.ts            # โหลด session ครั้งแรก (SSR + hydration)
  utils/api-error.ts         # แปลง error จาก Nitro เป็นข้อความไทย

server/
  api/auth/login.post.ts     # POST /api/auth/login
  api/auth/register.post.ts  # POST /api/auth/register
  api/auth/session.get.ts    # GET  /api/auth/session
  api/auth/logout.post.ts    # POST /api/auth/logout
  database/schema.ts         # ตาราง users, sessions (Drizzle)
  database/client.ts         # เปิด SQLite + bootstrap DDL (idempotent)
  database/seed.ts           # บัญชีตัวอย่าง
  utils/password.ts          # scrypt hash/verify
  utils/session.ts           # สร้าง/ตรวจ/ลบ session
  utils/rate-limit.ts        # in-memory rate limit
  utils/validation.ts        # Zod schema + ตัวช่วย parse body

shared/types/auth.ts         # type ที่ใช้ร่วมกัน app ↔ server
public/images/*.svg          # artwork/illustration ที่สร้างขึ้นเอง (ไม่พึ่ง external URL)
```

---

## Auth Flow โดยย่อ

1. `POST /api/auth/login` รับ `identifier` (อีเมลหรือ username) + password
   - จำกัดRate: 30 ครั้ง/10 นาที/IP และ 10 ครั้ง/10 นาที/IP+บัญชี
   - ตรวจรหัสผ่านด้วย scrypt + timing-safe compare (บัญชีที่ไม่มีจริงก็ยัง hash เพื่อลด timing leak)
2. สร้าง token สุ่ม 32 bytes → เก็บเฉพาะ `SHA-256(token)` ในตาราง `sessions`
3. ส่ง token กลับเป็น cookie `pfoboard_session` แบบ `httpOnly`, `SameSite=Lax`, `Secure` อัตโนมัติเมื่อเป็น HTTPS
4. ทุก request ที่ต้องการผู้ใช้ จะ join `sessions` + `users` และตรวจ `expires_at`
5. Logout → ลบ session row + clear cookie (เพิกถอนได้ทันที)
6. จำอุปกรณ์: session 1 วัน / 30 วันเมื่อติ๊ก “จดจำการเข้าสู่ระบบ”

หน้า `/dashboard` ถูกป้องกันด้วย `middleware/auth.ts`; หน้า `/login` และ `/register` ใช้ `middleware/guest.ts`

---

## สิ่งที่ควรทำต่อ (Roadmap)

- [ ] **Portfolio & Services**: ตาราง `portfolios`, `service_packages`, อัปโหลดรูป (local/S3), หน้าโปรไฟล์ครีเอเตอร์ `/@username`
- [ ] **Job & Proposal**: ประกาศงาน, ส่งข้อเสนอ, แชท, Milestone, Escrow (mock payment ก่อน)
- [ ] **ค้นหา/ตัวกรองจาก DB**: เปลี่ยน feed จาก mock → query จริง + Full-text search (SQLite FTS5)
- [ ] **อีเมลยืนยัน + รีเซ็ตรหัสผ่าน** (เช่น Resend/Nodemailer)
- [ ] **CSRF token + audit log**, rate limit บน Redis เมื่อ deploy หลาย instance
- [ ] **ภาพจริงของผลงาน**: วางไฟล์ใน `public/images` หรือต่อ storage
- [ ] **Testing**: Vitest สำหรับ utils/API, Playwright สำหรับ flow login → dashboard

---

## Production checklist

- ตั้ง `NUXT_SEED_DEMO=false`
- เปิด HTTPS (cookie จะ Secure อัตโนมัติ) และ backup ไฟล์ `data/pfoboard.db` (เปิด WAL อยู่)
- สำรอง/ย้าย DB ก่อน deploy หลาย instance (SQLite รองรับ writer เดียว)
- เปลี่ยน rate limit เป็น Redis และเพิ่ม observability (logs/metrics)
- ใส่ CSP ให้พอดีกับ Google Fonts/Material Symbols ที่ใช้อยู่
