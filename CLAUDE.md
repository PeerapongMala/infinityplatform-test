# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

CONNEXT - A financial trading platform client portal built with Nuxt 4 and Vue 3. The backend is an FXBO Client API. The app provides account management, funds management, trading tools, and IB (Introducing Broker) features.

## Development Commands

```bash
npm install          # Install dependencies (runs nuxt prepare automatically)
npm run dev          # Start development server at localhost:3000
npm run build        # Production build
npm run generate     # Static site generation
npm run preview      # Preview production build locally
```

No linter or test runner is configured yet.

## Architecture

### Tech Stack
- **Framework**: Nuxt 4 (Vue 3) with auto-imports enabled
- **Styling**: Tailwind CSS 4.x with `@tailwindcss/vite` plugin (no `tailwind.config.js` — all config via CSS `@theme` in `app/assets/css/tailwind.css`)
- **UI Components**: shadcn-vue (new-york style) + Reka UI primitives
- **Icons**: Lucide Vue Next
- **i18n**: `@nuxtjs/i18n` v10 with `no_prefix` strategy (see i18n section)
- **Utilities**: `@vueuse/core`, `class-variance-authority`, `clsx`, `tailwind-merge`

### API Layer Pattern
The codebase uses a strict 4-layer architecture for API interactions:

1. **Types** (`app/types/api/`) - TypeScript interfaces matching FXBO backend schemas. Each file contains both API types and UI-mapped types (e.g., `AccountDefinition` for the API, `AccountCardData` for components).
2. **Services** (`app/services/api/`) - Stateless API call functions using `$fetch` with base paths from `app/constants/api.ts` (`API_BASE`, `VAUTH_BASE`). Exported as named objects (e.g., `authApi`, `profileApi`, `accountApi`).
3. **Composables** (`app/composables/`) - State management wrapping services. Use `useState()` with namespaced keys (e.g., `'auth:accessToken'`) for SSR compatibility. Composables also contain computed properties that map API data to component-ready formats.
4. **Utils** (`app/utils/api.ts`) - `useAuthFetch()` for authenticated requests with auto-injected Bearer token and automatic 401→refresh→retry logic.

When adding a new feature, follow this flow: define types → create service → create composable → use in page/component.

### API Proxy (Server Middleware)
`server/middleware/api-proxy.ts` proxies two path prefixes:
- `/client-api/**` → `${NUXT_API_BASE_URL}/client-api/**` (main API)
- `/vauth/**` → `${NUXT_API_BASE_URL}/api/vauth/**` (remapped path, used only by `forgotPasswordRestore`)

The proxy forwards method, headers, body and preserves backend status codes (including 4xx/5xx).

A health check endpoint exists at `server/api/health.get.ts` → `GET /api/health`.

### Authentication Flow
- `useAuth()` composable manages tokens via `useState` (SSR-safe) with keys `'auth:accessToken'`, `'auth:refreshToken'`, `'auth:client'`
- Refresh token persisted in cookie `cnx:refreshToken` (30-day max-age)
- `00-auth-init.client.ts` plugin restores session from refresh token cookie on app startup via `tryRestoreSession()`
- `useAuthFetch()` injects `Authorization: Bearer <token>` and auto-retries on 401 after refreshing (with promise deduplication to prevent concurrent refresh calls)
- Route middleware: `auth.ts` redirects to `/login` if unauthenticated; `guest.ts` redirects to `/account/summary` if already authenticated

### Two-Factor Authentication (2FA) Flow
When the backend requires 2FA, the login response returns a `TwoFactorDefinition` instead of `LoginDefinition`. Use the `isTwoFactorResponse()` type guard (in `app/types/api/auth.ts`) to distinguish them.

Flow: login → backend returns `TwoFactorDefinition` with `twoFactorToken` → store token in `useAuth().twoFactorToken` → redirect to `/2fa` → user enters 6-digit code → call `authApi.verifyTwoFactor()` → receive `LoginDefinition` with `accessToken` → `setAuthData()` → redirect to `/account/summary`.

The `/2fa` page guards itself: if `twoFactorToken` is missing on mount, it redirects back to `/login`. Users can also opt into "Trust this device" (`_trusted: 'on'`). Dev shortcut: set `NUXT_PUBLIC_DEV_2FA_CODE` to auto-fill the code.

### Mock Data Fallback
Composables (`useProfile`, `useAccount`) include inline mock data and fall back to it when API calls fail in development. This allows UI development without a running backend.

### Known Inconsistency
`useProfile` and `useAccount` use an inline `authFetch` helper instead of the shared `useAuthFetch()` util. Newer composables like `useCompanyDocuments` correctly use the shared util. New composables should always use `useAuthFetch()`.

### Layout System
Two layouts:
- **`default.vue`** - Authenticated dashboard: responsive mobile-first. Header 64px, sidebar 236px on `md:` breakpoint. Main content: `ml-0 md:ml-[236px] pt-[64px]` with `min-h-[calc(100vh-64px)]`.
- **`auth.vue`** - Unauthenticated pages (login, register, 2fa, forgot-password): full-screen background image, centered content

### Page Routing
| Route | Layout | Middleware | Description |
|---|---|---|---|
| `/` | default | — | Redirects: authenticated→`/account/summary`, guest→`/login` |
| `/login` | auth | guest | Login page |
| `/2fa` | auth | — | Two-factor authentication code entry (guards itself via `twoFactorToken` state) |
| `/register` | auth | guest | Multi-step registration (4 steps) |
| `/forgot-password` | auth | guest | Password recovery |
| `/account/summary` | default | auth | Account dashboard |
| `/account/open-demo` | default | auth | Create demo trading account |
| `/account/open-live` | default | auth | Create live trading account |
| `/funds/deposit` | default | auth | Deposit funds |
| `/funds/withdraw` | default | auth | Withdraw funds |
| `/funds/transfer` | default | auth | Internal transfer between accounts |
| `/funds/history` | default | auth | Transaction history |
| `/profile` | default | auth | User profile management |

### Registration Multi-Step Flow
`register.vue` manages a 4-step flow via a local `step` ref:
1. **Form** (`RegisterFormCard`) - User details, validated client-side + server-side
2. **PIN verification** (`RegisterPinCard`) - Confirms email via PIN
3. **Success/auto-login** (`RegisterSuccessCard`) - Auto-calls `useAuth().login()`
4. **Documents** (`RegisterDocumentsCard`) - Company document acceptance via `useCompanyDocuments()`

State is shared via `formData` reactive object + `useRegistration()` composable (token stored in `useState('registration:token')`).

Dev skip: In dev mode, a fixed-position panel allows jumping to any step with mock data.

### Component Organization
- `app/components/ui/` - shadcn-vue base components (managed by CLI, avoid manual edits)
- `app/components/layout/` - AppHeader, AppSidebar
- `app/components/[feature]/` - Feature-specific components (e.g., `profile/`, `account/`, `auth/`)
- `app/components/icons/` - Custom SVG icon components

### Plugins
Two client-only plugins in `app/plugins/`:
- **`00-auth-init.client.ts`** - Restores session from refresh token cookie on app startup (runs before anything else due to `00-` prefix)
- **`version-log.client.ts`** - Logs the git commit hash to browser console

### Sidebar Navigation
Hard-coded menu array in `AppSidebar.vue` (not yet driven from the `/client-api/menu` API).

## Backend Error Handling Pattern

The FXBO backend returns errors in Symfony format. The codebase parses these consistently:
```
data.errors.children.<field>.errors[0]  →  per-field error
data.errors[0]                          →  top-level array error
data.message                            →  fallback message
```
When handling API errors, check for this structure. See `RegisterFormCard.vue` (`serverErrors`) and `useRegistration.confirmPin()` for reference implementations.

## i18n

- Locale files: `i18n/locales/{en,th,ms,lo,zh}.json`
- `en.json` is the reference (most complete) locale
- `useLanguages()` composable restricts displayed languages via `ENABLED_LOCALES` constant (currently `['en', 'th']`)
- Strategy is `no_prefix` — URLs don't change with locale
- Translation keys are namespaced: `login.*`, `forgotPassword.*`, `register.*`, etc.

## Design System

### Colors (CSS Variables in tailwind.css)
All custom colors use `cnx-` prefix (e.g., `text-cnx-primary-dark`, `bg-cnx-teal`):
- **Primary**: `cnx-primary-dark: #004750` / `cnx-primary-light: #A3E5D9`
- **Accent**: `cnx-teal: #35BEAD`, `cnx-gold: #998442`
- **Neutrals**: `cnx-dark: #092A30`, `cnx-black: #1D1D1F`, `cnx-gray: #C7C7C7`, `cnx-gray-light: #9CA3AF`, `cnx-white: #FFFFFF`
- **Status**: `cnx-success: #22C55E`, `cnx-warning: #F59E0B`, `cnx-error: #EF4444`
- **Gradients**: `cnx-gradient-*`, `cnx-header-*`, `cnx-sidebar-*`, `cnx-card-*`, `cnx-button-*`, `cnx-tab-active-*`, `cnx-auth-*`, `cnx-login-btn-*`, `cnx-profile-card-*`

### Typography
- Font: Montserrat (via Google Fonts), applied globally via `font-montserrat`

### Scrollbar Utility Classes
Defined in `tailwind.css` (not Tailwind utilities — use as regular CSS classes):
- `scrollbar-sidebar` - Always visible, thin, teal-tinted
- `scrollbar-sidebar-auto` - Hidden until hover
- `scrollbar-hide` - Completely hidden, scrolling still works

### Class Merging
Use `cn()` from `app/lib/utils.ts` (standard shadcn `twMerge(clsx(...))` helper) for conditional Tailwind classes.

### Adding shadcn-vue Components
```bash
npx shadcn-vue@latest add <component-name>
```
Components install to `app/components/ui/`. Config is in `components.json`.

## Key Data Files

- `app/data/countries.ts` - Country list with `label`, `value`, `entity`, `dialCode`, `nationality` fields + `getDialCode()` helper. Used by registration forms and phone input.

## Environment Variables

```bash
NUXT_API_BASE_URL=http://localhost:8080          # Backend FXBO API URL (server-only)
NUXT_PUBLIC_DEV_AUTH_EMAIL=                     # Dev auto-login email
NUXT_PUBLIC_DEV_AUTH_PASSWORD=                  # Dev auto-login password
NUXT_PUBLIC_DEV_2FA_CODE=                      # Dev 2FA auto-fill code
NUXT_PUBLIC_APP_COMMIT=dev                     # Git commit hash (injected at build)
```

## Docker

Two-stage build (`Dockerfile`):
- Builder: `node:20-slim` with pnpm, injects `GIT_COMMIT_SHA` build arg
- Production: copies `.output/` only, runs `node .output/server/index.mjs`
- Health check: `GET /api/health` every 30s
- `NUXT_API_BASE_URL` must be provided at runtime

## Backend API Reference

All endpoints are under `/client-api/` (proxied via Nitro) except `forgotPasswordRestore` which uses `/vauth/`. See `app/services/api/` for the implemented subset. The full API covers:

### Profile (โปรไฟล์ผู้ใช้)
| Method | Endpoint | Description |
|---|---|---|
| GET | `/client-api/profile` | ดึงข้อมูลโปรไฟล์ |
| PUT | `/client-api/profile` | แก้ไขโปรไฟล์ |
| GET | `/client-api/profile-extended` | ข้อมูลโปรไฟล์แบบละเอียด |
| POST | `/client-api/profile/change-email` | เปลี่ยน email |
| POST | `/client-api/profile/change-phone` | เปลี่ยนเบอร์โทร |
| POST | `/client-api/profile/change-password` | เปลี่ยนรหัสผ่าน |
| POST | `/client-api/profile/change-language` | เปลี่ยนภาษา |
| POST | `/client-api/profile/verify-email` | ส่ง email ยืนยัน |
| POST | `/client-api/profile/verify-email/validate/{hash}` | ยืนยัน email ด้วย hash |
| POST | `/client-api/profile/phone/verify` | ยืนยันเบอร์โทร |
| POST | `/client-api/profile/update-custom-fields` | อัปเดต custom fields |
| POST | `/client-api/profile/update-custom-fields/file` | อัปโหลดไฟล์ custom field |
| DELETE | `/client-api/profile/custom-fields` | ลบ custom fields |
| GET | `/client-api/profile/contact-manager-details` | ข้อมูลผู้ดูแลบัญชี |

### Profile - Messages
| Method | Endpoint | Description |
|---|---|---|
| POST | `/client-api/profile/messages` | ดึงรายการข้อความ |
| GET | `/client-api/profile/messages/{id}` | ดูข้อความ |
| GET | `/client-api/profile/messages/unread-count` | จำนวนข้อความยังไม่อ่าน |

### Profile - Notification Preferences
| Method | Endpoint | Description |
|---|---|---|
| GET | `/client-api/profile/notification-preferences/options` | ดึงตัวเลือกแจ้งเตือน |
| POST | `/client-api/profile/change/notification-preferences` | แก้ไขตั้งค่าแจ้งเตือน |

### Two-Factor Authentication
| Method | Endpoint | Description |
|---|---|---|
| POST | `/client-api/profile/two-factor/qr-code` | สร้าง QR code สำหรับ 2FA |
| PUT | `/client-api/profile/two-factor/enable` | เปิด 2FA |
| DELETE | `/client-api/profile/two-factor` | ปิด 2FA |
| PATCH | `/client-api/profile/two-factor/clear-trusted` | ลบ trusted devices |
| POST | `/client-api/profile/two-factor/generate-backup-codes` | สร้าง backup codes |

### Funds (ฝาก/ถอน)
| Method | Endpoint | Description |
|---|---|---|
| POST | `/client-api/deposit` | ฝากเงิน |
| POST | `/client-api/deposit/demo` | ฝากเงินบัญชี demo |
| POST | `/client-api/deposit/fees` | ดูค่าธรรมเนียมฝาก |
| GET | `/client-api/payment-systems/deposit` | ช่องทางฝากเงิน |
| GET | `/client-api/payment-systems/deposit/{loginSid}` | ช่องทางฝากของบัญชีนั้น |
| POST | `/client-api/payout` | ถอนเงิน |
| POST | `/client-api/payout/fees` | ดูค่าธรรมเนียมถอน |
| POST | `/client-api/withdrawal/detail` | รายละเอียดการถอน |
| GET | `/client-api/payment-systems/withdrawal` | ช่องทางถอนเงิน |
| GET | `/client-api/payment-systems/withdrawal/{loginSid}` | ช่องทางถอนของบัญชีนั้น |
| POST | `/client-api/convert/amount` | คำนวณจำนวนเงินพร้อมค่าธรรมเนียม |

### Transfers (โอนระหว่างบัญชี)
| Method | Endpoint | Description |
|---|---|---|
| POST | `/client-api/transfers/` | ดึงรายการโอน |
| POST | `/client-api/transfers/new` | โอนเงินระหว่างบัญชี |
| POST | `/client-api/transfers/any/new` | โอนเงินแบบอื่น |
| POST | `/client-api/transfers/check` | ดูตัวอย่างผลการโอน |
| POST | `/client-api/transfers/convert/rate` | อัตราแปลงสกุลเงิน |
| PATCH | `/client-api/transfers/{id}/decline` | ยกเลิกการโอน |

### Transactions
| Method | Endpoint | Description |
|---|---|---|
| POST | `/client-api/transactions` | ดึงรายการธุรกรรม |
| PATCH | `/client-api/transactions/cancel/{id}` | ยกเลิกธุรกรรม |

### IB (Introducing Broker)
| Method | Endpoint | Description |
|---|---|---|
| GET | `/client-api/ib/commission-settings` | ดูตั้งค่าคอมมิชชั่น |
| POST | `/client-api/ib/banners` | ดึงแบนเนอร์ |
| GET | `/client-api/ib/banners/campaigns` | ดึงแคมเปญแบนเนอร์ |
| GET | `/client-api/ib/banners/{id}/get-code/{linkId}` | ดึงโค้ดแบนเนอร์ |
| POST | `/client-api/ib/referrals` | ดึงรายชื่อ referrals |
| POST | `/client-api/ib/referrals/accounts` | บัญชีของ referrals |
| POST | `/client-api/ib/referrals/accounts/trading-history` | ประวัติเทรดของ referral |
| POST | `/client-api/ib/commissions` | ดูคอมมิชชั่น |
| POST | `/client-api/ib/ib-transactions` | ธุรกรรม IB |
| GET | `/client-api/ib/links` | ดึง IB links |
| GET | `/client-api/ib/links/landing-pages` | landing pages |
| POST | `/client-api/ib/links/new` | สร้าง link ใหม่ |
| POST | `/client-api/ib/links/{id}/edit` | แก้ไข link |
| DELETE | `/client-api/ib/links/{id}` | ลบ link |
| POST | `/client-api/ib/tree` | ดู IB tree |
| POST | `/client-api/ib/referral-breakdown/{id}` | รายละเอียด referral |
| GET | `/client-api/ib/tiers/configuration` | ตั้งค่า tiers |
| GET | `/client-api/ib/tiers/current-tier` | tier ปัจจุบัน |
| GET | `/client-api/ib/tiers/configuration/commission-settings` | คอมมิชชั่นตาม tier |
| GET | `/client-api/ib/performance-dashboard` | dashboard IB |

### IB Reports
| Method | Endpoint | Description |
|---|---|---|
| POST | `/client-api/ib/reports/other-network-commissions` | คอมมิชชั่นเครือข่ายอื่น |
| POST | `/client-api/ib/reports/other-network-accounts` | บัญชีเครือข่ายอื่น |
| POST | `/client-api/ib/reports/accounts-commissions` | คอมมิชชั่นตามบัญชี |
| POST | `/client-api/ib/reports/clients-commissions` | คอมมิชชั่นตามลูกค้า |
| POST | `/client-api/ib/reports/cpa-payments` | CPA payments |

### IB / Marketing Public Links
| Method | Endpoint | Description |
|---|---|---|
| GET | `/client-api/ib/public/link-detail/{id}/` | ดูรายละเอียด IB link (public) |
| GET | `/client-api/ib/public/link-detail/{id}/click/` | บันทึกคลิก IB link |
| GET | `/client-api/marketing/public/link-detail/{id}/` | ดูรายละเอียด marketing link |
| GET | `/client-api/marketing/public/link-detail/{id}/click/` | บันทึกคลิก marketing link |

### Documents (เอกสาร KYC)
| Method | Endpoint | Description |
|---|---|---|
| GET | `/client-api/documents` | ดึงรายการเอกสาร |
| POST | `/client-api/documents/upload` | อัปโหลดเอกสาร |
| DELETE | `/client-api/documents/{id}` | ลบเอกสาร |
| GET | `/client-api/documents/configs` | ตั้งค่าเอกสาร |

### Company Documents
| Method | Endpoint | Description |
|---|---|---|
| GET | `/client-api/company-documents/for-accept` | เอกสารที่ต้องยอมรับ |
| GET | `/client-api/company-documents/accepted` | เอกสารที่ยอมรับแล้ว |
| POST | `/client-api/company-documents/all` | เอกสารทั้งหมด |
| PUT | `/client-api/company-documents/accept` | ยอมรับเอกสาร |
| GET | `/client-api/company-documents/{id}` | ดูเอกสารเดี่ยว |

### Applications (ใบสมัคร)
| Method | Endpoint | Description |
|---|---|---|
| GET | `/client-api/applications` | ดึงใบสมัคร |
| POST | `/client-api/applications/upload` | อัปโหลดใบสมัคร |
| GET | `/client-api/applications/configs` | ตั้งค่าฟอร์ม |
| GET | `/client-api/applications/configs/{id}` | ตั้งค่าฟอร์มตาม id |

### Registration (สมัครสมาชิก)
| Method | Endpoint | Description |
|---|---|---|
| GET | `/client-api/registration` | ดึงฟอร์มสมัคร |
| PUT | `/client-api/registration` | สมัครสมาชิก |
| POST | `/client-api/registration/send-pin-by-token` | ส่ง PIN ยืนยัน |
| POST | `/client-api/registration/confirmation-by-token` | ยืนยันด้วย token |

### Help Desk (ระบบ Ticket)
| Method | Endpoint | Description |
|---|---|---|
| GET | `/client-api/help-desk/tickets/open` | ticket ที่เปิดอยู่ |
| GET | `/client-api/help-desk/tickets/closed` | ticket ที่ปิดแล้ว |
| POST | `/client-api/help-desk/tickets/all` | ticket ทั้งหมด |
| POST | `/client-api/help-desk/tickets` | สร้าง ticket ใหม่ |
| GET | `/client-api/help-desk/tickets/{id}` | ดู ticket |
| DELETE | `/client-api/help-desk/tickets/{id}` | ลบ ticket |
| POST | `/client-api/help-desk/tickets/{id}/close` | ปิด ticket |
| GET | `/client-api/help-desk/ticket-categories` | หมวดหมู่ ticket |
| GET | `/client-api/help-desk/unread-tickets-count` | จำนวน ticket ยังไม่อ่าน |
| POST | `/client-api/help-desk/ticket-comments/all` | comments ของ ticket |
| POST | `/client-api/help-desk/ticket-comments` | สร้าง comment |
| PUT | `/client-api/help-desk/ticket-comments/{id}` | แก้ comment |
| DELETE | `/client-api/help-desk/ticket-comments/{id}` | ลบ comment |

### Payment Details
| Method | Endpoint | Description |
|---|---|---|
| GET | `/client-api/payment-details` | ดึงข้อมูลการชำระเงิน |
| GET | `/client-api/payment-details/{paymentSystemId}` | ข้อมูลตามระบบจ่าย |
| POST | `/client-api/payment-details/upload` | อัปโหลด |
| DELETE | `/client-api/payment-details/{id}` | ลบ |
| GET | `/client-api/payment-details/configs` | ตั้งค่า |

### Charts
| Method | Endpoint | Description |
|---|---|---|
| GET | `/client-api/chart/{name}` | ดึงข้อมูลกราฟ |
| GET | `/client-api/charts-info` | รายการกราฟทั้งหมด |

### Cashback
| Method | Endpoint | Description |
|---|---|---|
| POST | `/client-api/cashback-breakdown` | รายละเอียด cashback |

### Loyalty (สะสมแต้ม)
| Method | Endpoint | Description |
|---|---|---|
| GET/POST | `/client-api/loyalty/points` | ดู/ดึงแต้มสะสม |
| POST | `/client-api/loyalty/rewards/list` | รายการรางวัล |
| POST | `/client-api/loyalty/rewards/redeem` | แลกรางวัล |
| GET | `/client-api/loyalty/rewards/redeem-item-attribute-form/{id}` | ฟอร์ม attribute สำหรับแลกรางวัล |
| POST | `/client-api/loyalty/redeem-items-applications` | ใบสมัครแลกรางวัล |

### OAuth (Login ผ่าน Social)
| Method | Endpoint | Description |
|---|---|---|
| POST | `/client-api/oauth/url/{service}` | ดึง URL login social |
| POST | `/client-api/oauth/auth/{service}` | Login ผ่าน social |
| POST | `/client-api/oauth/connect/{service}` | เชื่อม social กับบัญชี |
| POST | `/client-api/oauth/disconnect/{service}` | ยกเลิกเชื่อม social |

### KYC (ยืนยันตัวตน)
| Method | Endpoint | Description |
|---|---|---|
| GET | `/client-api/kyc/global-pass/screening-token` | token สำหรับ GlobalPass |
| GET | `/client-api/kyc/identomat/session-token` | token สำหรับ Identomat |
| GET | `/client-api/kyc/sumsub/access-token` | token สำหรับ SumSub |

### System / Dict / Others
| Method | Endpoint | Description |
|---|---|---|
| GET | `/client-api/configuration` | ดึง config ระบบ |
| GET | `/client-api/ping` | เช็คว่า server ทำงาน |
| GET | `/client-api/menu` | ดึงเมนู |
| GET | `/client-api/downloads` | ดึงไฟล์ดาวน์โหลด |
| GET | `/client-api/custom-alerts` | ดึง custom alerts |
| GET | `/client-api/file` | ดึงไฟล์ |
| GET | `/client-api/dict/currencies` | สกุลเงิน |
| GET | `/client-api/dict/report-currency` | สกุลเงินรายงาน |
| GET | `/client-api/dict/languages` | ภาษาที่รองรับ |
| GET | `/client-api/widgets` | ดึง widgets |
| GET | `/client-api/widgets/{alias}` | ดึง widget ตาม alias |
| POST | `/client-api/notifications/firebase/token` | ลงทะเบียน push notification |
| GET | `/client-api/scoring/accept-form` | ฟอร์ม scoring |
| PUT | `/client-api/scoring/accept-form/{id}` | ส่ง scoring |
| GET/POST | `/client-api/debug/format` | debug (dev only) |
| GET | `/client-api/mobile/translations` | ข้อความแปลภาษา (mobile) |

## Figma Integration

Use the `/figma:implement-design` skill when implementing UI from Figma files.

## Git Workflow

- **main**: Production branch
- **develop**: Development integration
- **feature/***: Feature branches
