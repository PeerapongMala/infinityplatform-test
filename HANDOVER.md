# CONNEXT — คู่มือส่งต่อโปรเจกต์

> เอกสารสำหรับทีมที่จะมาทำต่อ อ่านแล้วเข้าใจระบบทั้งหมดได้ใน 10 นาที

---

## โปรเจกต์นี้คืออะไร

**CONNEXT** คือ Client Portal ของแพลตฟอร์มเทรดการเงิน (Forex/CFD) ใช้สำหรับ:
- สมัครสมาชิก + ยืนยันตัวตน (KYC)
- เปิดบัญชีเทรด (จริง/ทดลอง)
- ฝาก-ถอน-โอนเงิน
- ดูประวัติธุรกรรม
- จัดการ Profile, เอกสาร, ช่องทางชำระเงิน

> **สำคัญ:** โปรเจกต์นี้เป็น **Frontend อย่างเดียว** ทุก API ใช้ของ **FXBO** (ทีม FXBO ทำ backend) เราแค่เรียกใช้

---

## Tech Stack

- **Nuxt 4** + Vue 3 + TypeScript
- **Tailwind CSS 4** + shadcn-vue (UI components)
- **i18n** รองรับ 5 ภาษา (เปิดจริง 2: EN, TH)
- **Playwright** สำหรับเทส

---

## การรันโปรเจกต์

```bash
npm install         # ติดตั้ง
npm run dev         # รัน dev (http://localhost:3000)
npm run build       # build production
```

ต้องตั้ง `.env`:
```bash
NUXT_API_BASE_URL=http://localhost:8080   # URL backend FXBO
```

---

## โครงสร้างโฟลเดอร์ที่ต้องรู้

```
app/
├── pages/              ← หน้าเว็บทั้งหมด (Nuxt auto routing)
├── components/         ← UI components
├── composables/        ← State management (useAuth, useProfile, ...)
├── services/api/       ← ฟังก์ชันเรียก API
├── types/api/          ← TypeScript types
├── layouts/            ← default (มี sidebar) / auth (หน้า login)
└── utils/api.ts        ← useAuthFetch() เรียก API ที่ต้อง login

server/
├── api/                ← Server route (deposit-flow, withdraw-flow)
└── middleware/
    └── api-proxy.ts    ← proxy API ไป backend FXBO

i18n/locales/           ← ไฟล์แปลภาษา (en.json, th.json, ...)
```

---

## Pattern การทำงาน (สำคัญ)

เพิ่ม feature ใหม่ที่ต้องคุยกับ backend ทำตามลำดับนี้:

```
1. Types  (app/types/api/)       ← กำหนด TypeScript interface
2. Service (app/services/api/)   ← ฟังก์ชันเรียก API
3. Composable (app/composables/) ← จัดการ state
4. Page/Component                ← ใช้ composable
```

**ตัวอย่าง:**
- `types/api/auth.ts` → `services/api/auth.ts` → `composables/useAuth.ts` → `pages/login.vue`

---

## Feature ที่ทำเสร็จแล้ว

| Feature | ไฟล์หลัก |
|---|---|
| Login / 2FA | `pages/login.vue`, `pages/2fa.vue` |
| Register (4-step) | `pages/register.vue` + `components/auth/Register*.vue` |
| Forgot Password | `pages/forgot-password/` |
| Account Summary | `pages/account/summary.vue` |
| เปิดบัญชีจริง/ทดลอง | `pages/account/open-live.vue`, `open-demo.vue` |
| **ฝากเงิน** | `pages/funds/deposit.vue` + `server/api/deposit-flow.post.ts` |
| **ถอนเงิน** | `pages/funds/withdraw.vue` + `server/api/withdraw-flow.post.ts` |
| โอนเงิน | `pages/funds/transfer.vue` |
| ประวัติธุรกรรม | `pages/funds/history.vue` |
| Profile + KYC | `pages/profile/` |
| ดาวน์โหลด | `pages/downloads.vue` |

---

## Business Logic ที่ต้องรู้

### 1. PSP Filter (ช่องทางชำระ)
ไม่โชว์ทุก PSP ที่ backend ส่งมา **เรากรองเฉพาะที่อนุญาต** + **แยก tab**:

**ฝาก (deposit):**
- Tab **Cash**: `24HPay` (PS02), `Paymid` (PS01)
- Tab **Crypto**: `Match2Pay USDT` (PS16), `M2P USDT` variants

**ถอน (withdraw):**
- Tab **Cash**: `24HPay`, `Paymid`, `D24-LATAM`
- Tab **BEP20**: `USDT BEP20` เท่านั้น (ไม่รวม USDC)
- Tab **TRC20**: `USDT TRC20` เท่านั้น (ไม่รวม USDC)

**วิธีกรอง:** frontend hardcode keyword match กับ `displayName` (FXBO API ไม่มี field category)

**PSP ID → PS-xx display name** (PS01-PS17) ดูใน `DEPOSIT_PSP_NAMES` / `PSP_DISPLAY_NAMES` ของแต่ละไฟล์ (ครบ 17 entries ตาม Excel ของ FXBO)

ถ้า backend เพิ่ม PSP ใหม่ → ต้อง update keyword + mapping ใน `deposit.vue` / `withdraw.vue`

### 2. Payment Detail Matching
จับคู่ PSP กับ payment detail ผ่าน **configId**:
- `configId 28` = 24HPay (ธนาคารไทย)
- `configId 24` = Match2Pay (crypto)

**ถ้าไม่ match → dropdown ว่าง** user ต้อง upload payment detail ใหม่

### 3. Cancel Transaction
- **Withdraw** ยกเลิกได้
- **Deposit** ยกเลิกไม่ได้ (backend ตอบ 403)

### 4. Deposit Limit
ฝากเกิน **$50,000 USD** → backend บังคับทำ **SumSub Level 2 KYC** ก่อน

### 5. ฝาก/ถอน ใช้ Multi-Step (Symfony Form)
Backend เป็น Symfony ใช้ form หลายขั้นตอน ต้องส่งทีละ step:
- Step 0: ขอ form
- Step 1: เลือกบัญชี + PSP
- Step 2: ใส่จำนวนเงิน
- Step 3: ยืนยัน → ได้ redirect URL (ฝาก) หรือ transaction ID (ถอน)

**ต้อง forward cookie ระหว่าง step** (PHP session สำหรับ CSRF)

---

## Authentication

### Flow
```
Login → ได้ accessToken + refreshToken
accessToken → เก็บใน memory
refreshToken → เก็บใน cookie (30 วัน)
```

### Auto-refresh
ทุก API call ที่ต้อง login ใช้ `useAuthFetch()`:
- Inject `Authorization: Bearer <token>` ให้อัตโนมัติ
- ถ้า 401 → refresh token → retry คำขอเดิม

### 2FA
Login ถ้าต้อง 2FA → backend return `TwoFactorDefinition` → redirect `/2fa` → user กรอก 6 หลัก → ได้ accessToken

---

## Error Handling (Symfony)

Backend ส่ง error มา 3 แบบ:

```js
// 1. Field-level
{ errors: { children: { email: { errors: ["..."] } } } }

// 2. Top-level array  
{ errors: ["..."] }

// 3. Simple message
{ message: "..." }
```

**Pattern parse error** ใช้ใน `transfer.vue`, `useRegistration.ts`, `RegisterFormCard.vue` — ดูเป็น reference

---

## Git & Branches

- `main` — production
- `develop` — integration
- `feature/*` — feature branches

**Flow:** `feature/xxx` → merge ไป `develop` → deploy test → merge ไป `main`

---

## Security Fixes ที่ทำล่าสุด (15-16 เม.ย.)

1. **Token ใน Authorization header** (ไม่ใช่ body)
2. **XSS prevention** ใน useCompanyDocuments (escape ชื่อเอกสาร)
3. **Proxy auth check** สำหรับ `/uploads/` + `/funds/deposit/`
4. **Server validate** — amount ต้องเป็นตัวเลข > 0
5. **Path traversal block** — บล็อก `..` ใน proxy
6. **i18n error messages** — แก้ hardcoded English 12 จุด

---

## Deposit / Withdraw Fixes (17 เม.ย.)

1. **Deposit reset fields** — เปลี่ยน PSP แล้ว reset amount/credited/currency (ก่อนหน้าค้างค่าเก่า)
2. **PSP filter cash/crypto แยกกัน** — tab Cash ไม่โชว์ crypto ปน, tab BEP20/TRC20 เจาะ USDT เท่านั้น (ไม่รวม USDC)
3. **PSP mapping ครบ 17 entries** — PS01-PS17 ตาม Excel ของ FXBO "List of payment system.xlsx"
4. **Withdraw available balance fallback** — ถ้า API `/available-amount-for-withdrawal` คืน 0 → fallback ใช้ `account.balance` แทน
5. **Withdraw max=0 validation bug** — API คืน `maxAmount=0` (หมายถึง "ไม่จำกัด") แต่เดิมตีความเป็น max=0 บล็อคทุกจำนวน → เพิ่มเงื่อนไข `> 0` ก่อนเช็ค
6. **Confirmation แสดง PS-xx** — เปลี่ยนจาก raw displayName ("D24-LATAM") → PS-xx code ("PS02") ผ่าน `getPspDisplayName()`
7. **ลบ "Maximum withdraw: 0.00 USD"** hint ที่รกตา

---

## Known Issues / TODO

### รอ FXBO (เราแก้ไม่ได้)
- Forgot password email link — **รอเพิ่ม domain ใน CRM Allowed Hostnames**
- Withdraw บางเคสไม่มี transactionId
- Crypto chain API (BEP20/TRC20) ยัง hardcode รอ API
- **THB exchange rate ดูผิดปกติ** — 500 THB → 28.13 USD (rate ~17.78) ตลาดจริง ~32-35 รอ FXBO ตรวจ config
- **D24-LATAM (ID 130) ยังไม่มี PS code** — Excel ไม่มี entry นี้ ต้องสอบถาม FXBO ว่าจะเพิ่มเป็น PS18 หรือ code อื่น

### รอทีม
- Challenge API credentials

### หน้าที่ยังไม่สร้าง
- `/promotion`, `/challenge`, `/trading-tools`, `/ib/dashboard`, `/help-center`

### Code Quality (แก้เมื่อมีเวลา — ไม่กระทบการทำงาน)
- v-html ใน custom alerts + acceptText ยังไม่ sanitize (ใช้ DOMPurify ได้)
- Server route return HTTP 200 พร้อม error แทน throw 400
- `useProfile.ts` / `useAccount.ts` ใช้ inline authFetch (ไม่มี auto-refresh)
- `countries.ts` 4900+ บรรทัด ควรย้าย JSON + lazy load

---

## ข้อห้าม (อย่าทำ)

- ❌ **อย่าแก้ไฟล์ใน `app/components/ui/`** ด้วยมือ — ใช้ `npx shadcn-vue add`
- ❌ **อย่าใส่ token ใน body** — ใส่ Authorization header เท่านั้น
- ❌ **อย่าใช้ `v-html`** กับข้อมูล API ที่ไม่ sanitize
- ❌ **อย่าใช้ `useI18n()` ใน composable** — ใช้ `useNuxtApp().$i18n.t()` แทน

---

## ถ้าเจอปัญหา... ดูที่ไหน

| อาการ | ดูที่ |
|---|---|
| API 401 ตลอด | `app/utils/api.ts` (refresh logic) |
| ฝาก/ถอนค้าง step 1 | Cookie forwarding ใน server route |
| Payment detail dropdown ว่าง | configId matching (`withdraw.vue`) |
| Forgot password link ผิด domain | ฝั่ง FXBO CRM (ไม่ใช่เรา) |
| Error ขึ้นภาษาอังกฤษ | ดู i18n key ใน `th.json` |

---

## ลำดับการอ่าน (สำหรับคนใหม่)

1. **`README.md`** — วิธีรันโปรเจกต์
2. **`HANDOVER.md`** (ไฟล์นี้) — ภาพรวมระบบ
3. **`CLAUDE.md`** — API reference + detail เพิ่มเติม
4. รัน `npm run dev` เปิดเว็บลองดู
5. อ่านไฟล์ feature ที่จะทำจากตาราง Feature ด้านบน

---

## Contact

- Backend team: **FXBO**
- Figma file: `J4hxFuDBkMejT1cE2co5FZ`
- Deploy domain (dev): `cnx-revam-dev.connextfx.com`

---

*Last updated: 2026-04-17*
