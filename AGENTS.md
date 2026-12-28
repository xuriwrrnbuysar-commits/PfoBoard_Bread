# AGENTS.md — ข้อกำหนดการทำงานในโปรเจกต์ PfoBoard_Bread

ไฟล์นี้ใช้เป็นข้อตกลงกลางสำหรับ AI agent / ผู้ร่วมพัฒนา ทุกงานในโปรเจกต์นี้ต้องยึดถือไฟล์นี้อย่างเคร่งครัด

---

## 1. กฎการสื่อสาร (สำคัญมาก)

- **ถามก่อนลงมือทำเสมอ**: หากข้อมูลไม่ชัดเจน (เช่น ปุ่มกดแล้วไปหน้าไหน, ต้องเก็บคอลัมน์อะไรลง SQLite, รายละเอียดดีไซน์ไม่ครบ, เงื่อนไขสิทธิ์การเข้าถึง) **ห้ามเดา ห้ามเขียนโค้ดทับไปก่อน** ให้ลิสต์คำถามสั้นๆ เป็นข้อๆ แล้วรอคำตอบ
- ตอบให้กระชับ ตรงประเด็น
- แก้ไขเฉพาะไฟล์ที่เกี่ยวข้องกับหน้าหรือฟีเจอร์ที่กำลังทำ ห้ามแก้ไฟล์หน้าอื่นที่เสร็จแล้วโดยไม่จำเป็น
- หลังทำแต่ละหน้าเสร็จ สรุปสั้นๆ เพียง:
  1. สร้าง/แก้ไฟล์อะไรบ้าง
  2. คำสั่งรันทดสอบ

---

## 2. โครงสร้างโปรเจกต์และ Tech Stack

### Tech Stack ที่ใช้จริง

| ชั้น | เทคโนโลยี |
| --- | --- |
| Framework | Nuxt 4 (Vue 3 ฝั่ง Frontend ใน `app/`, Nitro Server API ใน `server/`) |
| ภาษา | TypeScript (strict) |
| Database | SQLite ผ่าน `better-sqlite3` |
| ORM | Drizzle ORM (`drizzle-orm/better-sqlite3`) + `drizzle-kit` |
| Validation | Zod |
| Styling | Tailwind CSS 4 ผ่าน `@tailwindcss/vite` + design tokens ใน `app/assets/css/main.css` |
| Auth | Opaque session + httpOnly cookie, token เก็บเป็น SHA-256 hash, รหัสผ่าน hash ด้วย `scrypt` (`node:crypto`) |

### โครงสร้างโฟลเดอร์หลัก

```
app/
  assets/css/main.css        # Tailwind 4 + design tokens
  components/                # AppLogo, AuthShell, SiteHeader, SiteFooter,
                             # PortfolioCard, CreatorCard, UserAvatar
  composables/useAuth.ts     # state ผู้ใช้ + login/register/logout
  data/discovery.ts          # ข้อมูล mock ของ Discover Feed (ยังไม่ได้ต่อ DB)
  layouts/                   # default.vue, auth.vue
  middleware/                # auth.ts (protect), guest.ts (กันคนล็อกอินแล้วเข้า login)
  pages/                     # index.vue, login.vue, register.vue, dashboard.vue
  plugins/auth.ts            # โหลด session ครั้งแรก (SSR + hydration)
  utils/api-error.ts         # แปลง error จาก Nitro เป็นข้อความไทย
server/
  api/auth/                  # login.post.ts, register.post.ts,
                             # logout.post.ts, session.get.ts
  database/client.ts         # สร้าง connection + bootstrap DDL (idempotent)
  database/schema.ts         # Drizzle Schema (users, sessions)
  database/seed.ts           # seed บัญชีตัวอย่าง
  plugins/seed.ts            # auto seed ในโหมด dev
  utils/                     # password.ts, rate-limit.ts, session.ts, validation.ts
shared/types/auth.ts         # type ที่ใช้ร่วมกันฝั่ง client/server
scripts/seed.ts              # script รัน seed ด้วยมือ (npm run db:seed)
data/                        # ไฟล์ SQLite (ถูก gitignore)
design_refs/
  pfoboard_design_system.md  # มาตรฐานดีไซน์ (สี ฟอนต์ spacing radius)
  stitch_pfoboard_creator_marketplace/  # ต้นแบบ .html จาก Stitch
```

### ตาราง SQLite ที่มีอยู่เดิม (`server/database/schema.ts`)

- **users** — `id` (TEXT PK), `username` (unique), `email` (unique), `password_hash`, `role` (`creator` | `client`), `display_name`, `avatar_url`, `bio`, `created_at`
- **sessions** — `id` (SHA-256 hash ของ token, TEXT PK), `user_id` (FK → users, cascade), `expires_at`, `created_at`, `user_agent`, `ip`

> หมายเหตุ: การสร้างตารางทำแบบ idempotent ใน `server/database/client.ts` (`SCHEMA_SQL`) เพื่อให้ clone ใหม่แล้ว `npm run dev` ได้เลย **เมื่อเพิ่มตารางใหม่ ต้องอัปเดตทั้ง `schema.ts` และ `SCHEMA_SQL` ใน `client.ts` ให้ตรงกัน** และสามารถใช้ `npm run db:generate` สร้าง migration ได้

### เป้าหมาย

- เป็น **เว็บจริงที่เก็บข้อมูลได้จริง (Production-ready)**
- Frontend ต้องต่อกับ Server API และบันทึกลง SQLite ผ่าน Drizzle ได้จริง
- **ห้ามทิ้ง Mock Data ค้างไว้** ในหน้าที่กำลังทำ (เช่น `app/data/discovery.ts` ต้องถูกแทนที่ด้วย API/DB เมื่อทำฟีเจอร์นั้น)
- จัดการ Error และ Validate ข้อมูลให้เรียบร้อยทั้งฝั่ง client และ server

### คำสั่งที่ใช้บ่อย

```bash
npm run dev          # dev server + auto seed บัญชีตัวอย่าง
npm run build        # production build
npm run preview      # preview build
npm run typecheck    # ตรวจ TypeScript
npm run db:generate  # สร้าง migration ด้วย drizzle-kit
npm run db:seed      # seed บัญชีตัวอย่างด้วยมือ
```

---

## 3. กฎการทำงานกับ Git (Version Control Workflow)

- Repository: https://github.com/xuriwrrnbuysar-commits/PfoBoard_Bread
- **ห้าม commit หรือ push ลงกิ่ง `main` และ `develop` โดยตรงเด็ดขาด** — ทั้งสองกิ่งต้องรับโค้ดผ่าน Pull Request บน GitHub เท่านั้น
- ก่อนเริ่มงานใหม่ทุกครั้ง:
  1. สลับไปกิ่ง develop และดึงโค้ดล่าสุด: `git checkout develop && git pull origin develop`
  2. แตกสาขาใหม่จาก develop เสมอ เช่น `feature/<ชื่อฟีเจอร์>` หรือ `fix/<ชื่อบั๊ก>` (ใช้ภาษาอังกฤษตัวพิมพ์เล็กคั่นด้วย `-`)
  3. ทำงานบนสาขานั้นเท่านั้น
- เมื่อเขียนโค้ดเสร็จ:
  1. รัน `npm run typecheck` และ `npm run build` ให้ผ่าน
  2. Commit ด้วย Conventional Message + คำอธิบายภาษาไทยที่ชัดเจน เช่น
     - `feat: สร้างหน้าค้นหาผลงาน และเชื่อมต่อ API`
     - `fix: แก้บั๊กปุ่มบันทึกไม่ทำงาน`
  3. Push ขึ้นสาขาของงานนั้น: `git push -u origin <ชื่อ-branch>`
  4. เปิด Pull Request เข้าสู่กิ่ง `develop` ด้วย `gh pr create --base develop` (ถ้ามี GitHub CLI) หรือส่งลิงก์สร้าง PR มาให้ผู้ใช้
  5. **ห้ามกด Merge เอง** — ให้ผู้ใช้ตรวจสอบหน้าเว็บและกด Merge บน GitHub ด้วยตัวเอง
- ตรวจสอบ `.gitignore` เสมอ ห้ามอัปโหลด `node_modules/`, `.nuxt/`, `.output/`, `.env`, ไฟล์ฐานข้อมูล (`*.db`, `*.db-shm`, `*.db-wal`) หรือ `data/` ขึ้น Git
- ไฟล์ `AGENTS.md` อยู่ในรายการยกเว้น ให้อัปเดตได้แต่ไม่ต้อง commit ขึ้น Git

---

## 4. มาตรฐานดีไซน์และการสร้างหน้าเว็บ

- ยึดมาตรฐานสี ฟอนต์ ระยะห่าง และองค์ประกอบ UI ตาม `design_refs/pfoboard_design_system.md` เป็นหลัก:
  - สีหลัก: Brown Primary `#8B5E3C`, Secondary `#A85C38`, Cream `#F2E8D5`, Gray Text `#4A443C`, Brass Accent `#D4A76A`
  - ฟอนต์: **Kanit** (หัวข้อ), **Sarabun** (เนื้อหา/ฟอร์ม), **JetBrains Mono** (ตัวเลข/รหัสออเดอร์)
  - Spacing ฐาน 8px, container `max-w-7xl` (1280px), radius 4/6/8px
  - หลีกเลี่ยง heavy drop shadow และ glassmorphism
- เมื่อได้รับชื่อไฟล์ต้นแบบ `.html` ใน `design_refs/stitch_pfoboard_creator_marketplace/` (หรือภาพจาก Google Stitch):
  1. แกะ UI, สี, ฟอนต์, Layout จากต้นแบบ
  2. แปลงเป็นหน้าเว็บ/Component ใน `app/`
  3. สร้าง Server API ใน `server/api/`
  4. สร้าง/แก้ตาราง SQLite ใน Drizzle Schema (`server/database/schema.ts` + `SCHEMA_SQL`)
  5. ต่อ Frontend ↔ API ↔ DB ให้ครบวงจร พร้อม validate/error handling
- หลีกเลี่ยงการ hardcode ข้อมูลตัวอย่างในหน้าเมื่อฟีเจอร์นั้นต้องใช้ข้อมูลจริงแล้ว

---

## 5. Checklist ก่อนถือว่างานหนึ่งเสร็จ

- [ ] ถามข้อกำกวมครบแล้ว (ไม่มีการเดา)
- [ ] แก้เฉพาะไฟล์ที่เกี่ยวข้อง
- [ ] Frontend ต่อ API จริง ไม่มี mock ค้างในส่วนที่ทำ
- [ ] Validate input ฝั่ง server ด้วย Zod และจัดการ error ฝั่ง client
- [ ] `npm run typecheck` ผ่าน (หรืออธิบายถ้ามีข้อจำกัด)
- [ ] ทดสอบด้วย `npm run dev` ตามฟีเจอร์ที่ทำ
- [ ] Commit + Push ขึ้น `feature/...` (ไม่แตะ `main`)
- [ ] สรุปสั้นๆ: ไฟล์ที่แก้ + คำสั่งรันทดสอบ
