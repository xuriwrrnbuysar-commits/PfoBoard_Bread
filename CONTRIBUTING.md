# ข้อตกลงการทำงานร่วมกัน (Contributing Guide)

โปรเจกต์ **PfoBoard** — พื้นที่แสดงผลงานและรับงานของครีเอเตอร์ไทย
เอกสารนี้สรุป branching strategy, วิธีใช้ Git/GitHub Desktop และรูปแบบ commit message ที่ทีมตกลงร่วมกัน

---

## 1. Branching Strategy

| Branch | ใช้ทำอะไร | ใคร push ได้ | หมายเหตุ |
| --- | --- | --- | --- |
| `main` | โค้ดเวอร์ชันสมบูรณ์ พร้อมใช้งานจริง (Production) | ห้าม push ตรง | รับโค้ดผ่าน Pull Request เท่านั้น และให้หัวหน้าทีมเป็นคนกด Merge |
| `develop` | รวมโค้ดจากสมาชิกทุกคนเพื่อทดสอบ (Integration) | สมาชิกทุกคน | เป็นฐานของงานใหม่ทั้งหมด และเป็น branch ที่ใช้ทดสอบร่วมกัน |
| `feature/...` | พัฒนาฟีเจอร์ย่อย | เจ้าของฟีเจอร์ | แตกจาก `develop` และรวมกลับเข้า `develop` เมื่อเสร็จ |

ตัวอย่างชื่อ branch:

```text
feature/login
feature/register
feature/upload-image
feature/portfolio-detail
fix/login-validation
```

> **กฎสำคัญ:** ห้าม commit ตรงเข้า `main` ทุกกรณี และก่อนเริ่มงานใหม่ต้อง Fetch + Pull `develop` ล่าสุดเสมอ

---

## 2. ขั้นตอนการทำงาน (GitHub Desktop)

1. เปิด GitHub Desktop → เลือก repository `PfoBoard_Bread`
2. กด **Fetch origin** แล้วไปที่ branch `develop` → กด **Pull origin**
3. สร้าง branch ใหม่จาก `develop` เช่น `feature/login`
4. เขียนโค้ดและทดสอบบนเครื่อง (`npm run dev`)
5. ตรวจไฟล์ที่จะ commit ในแท็บ **Changes** ว่าไม่มี `.env`, `node_modules`, ไฟล์ฐานข้อมูล หรือไฟล์ส่วนตัว
6. เขียน commit message ตามรูปแบบในหัวข้อ 3
7. กด **Push origin** เพื่อส่ง branch ขึ้น GitHub
8. เปิด Pull Request เข้า `develop` (หรือ merge เข้า `develop` ตามที่ทีมตกลง)
9. เมื่อต้องการขึ้น `main` ให้เปิด Pull Request จาก `develop` → `main` และรอหัวหน้าทีมตรวจแล้วกด Merge

### คำสั่ง Git ที่ใช้บ่อย

```bash
git switch develop
git pull origin develop
git switch -c feature/login

# ...เขียนโค้ด...

git add <ไฟล์ที่แก้>
git commit -m "feat: สร้างหน้าเข้าสู่ระบบ"
git push -u origin feature/login
```

---

## 3. Commit Message Convention

รูปแบบ:

```text
<type>: <สรุปสิ่งที่แก้เป็นภาษาไทย อ่านแล้วเข้าใจทันที>
```

| Type | ใช้เมื่อ |
| --- | --- |
| `feat` | เพิ่มฟีเจอร์หรือหน้าจอใหม่ |
| `fix` | แก้บั๊ก |
| `docs` | แก้เอกสาร เช่น README, CONTRIBUTING |
| `style` | ปรับรูปแบบโค้ด/UI โดยไม่เปลี่ยนพฤติกรรม |
| `refactor` | ปรับโครงสร้างโค้ดโดยไม่เพิ่มฟีเจอร์ |
| `chore` | งานตั้งค่า, dependency, config, build |
| `test` | เพิ่ม/แก้ไข test |

ตัวอย่างที่ทีมใช้:

```text
feat: สร้างหน้า Dashboard
feat(auth): เพิ่มระบบสมัครสมาชิกและ session
fix: แก้บั๊กปุ่มกดไม่ติดบนหน้า Login
fix(api): ตรวจสอบอีเมลซ้ำตอนสมัครสมาชิก
docs: เพิ่มวิธีติดตั้งและบัญชีทดลองใน README
chore: อัปเดต dependency ของ Nuxt
refactor: แยก composable useAuth ออกจากหน้า Login
```

ข้อควรปฏิบัติ:

- เขียนให้บอกว่า **แก้อะไร** และ **ทำไม** (ถ้าจำเป็น)
- หนึ่ง commit ควรมีเรื่องเดียว ไม่รวมหลายฟีเจอร์ที่ไม่เกี่ยวข้องกัน
- หลีกเลี่ยงข้อความกว้าง ๆ เช่น `update`, `fix bug`, `test`

---

## 4. สิ่งที่ห้าม commit

ไฟล์ต่อไปนี้ถูก ignore ไว้แล้ว แต่ควรตรวจซ้ำก่อน commit ทุกครั้ง:

- `node_modules/`, `.nuxt/`, `.output/`, `dist/`
- `.env` และไฟล์ environment จริง (อนุญาตเฉพาะ `.env.example`)
- ไฟล์ฐานข้อมูล `data/*.db`, `*.db-wal`, `*.db-shm`
- ไฟล์ log และโฟลเดอร์ภาพหน้าจอชั่วคราว
- ไฟล์ส่วนตัวของ IDE/เครื่อง เช่น `.vscode/` ที่มีpath เฉพาะเครื่อง

---

## 5. ก่อนเปิด Pull Request

- [ ] รัน `npm run dev` แล้วทดสอบหน้าที่แก้ไขจริง
- [ ] รัน `npm run typecheck` ผ่าน
- [ ] ไม่มี `console.log` หรือโค้ดทดลองค้างอยู่
- [ ] Commit message ตรงตาม convention
- [ ] Pull `develop` ล่าสุดและแก้ merge conflict ก่อน push
- [ ] ระบุใน PR ว่าทำอะไร, ทดสอบอย่างไร, มีภาพหน้าจอถ้าเป็นงาน UI

---

## 6. การตั้งค่าโปรเจกต์สำหรับสมาชิกใหม่

ดูขั้นตอนติดตั้ง, บัญชีทดลอง, โครงสร้างโปรเจกต์ และ API ทั้งหมดได้ที่ [README.md](./README.md)

```bash
npm install
npm run dev
```

เปิด http://localhost:3000

---

## 7. การติดต่อและสิทธิ์การ Merge

- `main` : หัวหน้าทีม (หรือผู้ตรวจ) เป็นผู้กด Merge เท่านั้น
- `develop` : สมาชิกสามารถ merge งานของตนเองได้หลังทดสอบผ่าน
- หากมีคำถามหรือพบปัญหา ให้แจ้งในกลุ่มทีมก่อน force push หรือลบ branch
