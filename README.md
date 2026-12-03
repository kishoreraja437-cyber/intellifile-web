# IntelliFile Web Application

Modern React + TypeScript + Vite web companion for **IntelliFile**, sharing the existing PHP backend (`C:\xampp\htdocs\intellifile_backend`) and MySQL database (`intellifile`) with the IntelliFile Android application.

---

## 1. Project Overview
IntelliFile is an intelligent document workspace enabling users to upload, categorize, prioritize (**High / Medium / Low**), preview, share, and analyze documents (PDF, Word, PowerPoint, spreadsheets, and text files) using a built-in RAG/SLM AI assistant, Duplicate File Detective, ZIP Archive Extractor, and Smart Reminders.

---

## 2. Technology Stack
- **Frontend**: React `19.1.0`, TypeScript `~5.8.3`, Vite `6.3.5`
- **Styling & Icons**: Tailwind CSS `4.1.7`, Lucide React `0.511.0`, `Inter` font
- **Routing & HTTP**: React Router DOM `7.6.0` (with `React.lazy` route splitting), Axios `1.9.0`
- **Client-Side Utilities**: `fflate` `0.8.3` (ZIP unpacking), Web Crypto API (`SHA-256` local duplicate detection), Web Speech API (optional voice command dictation), Browser `Notification` API
- **Backend & Database (Shared)**: PHP 8+ (XAMPP Apache), MySQL (`intellifile` database), LibreOffice headless conversion (`convert_word.php`, `convert_ppt.php`), optional Python AI microservice (`ai_service/app.py` on `127.0.0.1:5000`)

---

## 3. System Architecture
```text
+---------------------------+        /api/* (Vite Proxy)        +-------------------------------+
|  React + Vite Web App     | --------------------------------> |  XAMPP Apache / PHP Backend   |
|  http://localhost:5173    |   Stateless Bearer Auth + CORS    |  /intellifile_backend/        |
+---------------------------+                                   +---------------+---------------+
                                                                                |
+---------------------------+        HTTPS / DevTunnel                          | mysqli / SQL
|  IntelliFile Android App  | --------------------------------------------------+
+---------------------------+                                                   |
                                                                +---------------v---------------+
                                                                |  MySQL Database (intellifile) |
                                                                +-------------------------------+
                                                                                ^
                                                                                | HTTP (127.0.0.1:5000)
                                                                +---------------+---------------+
                                                                |  Optional Python SLM / RAG    |
                                                                |  ai_service/app.py            |
                                                                +-------------------------------+
```

---

## 4. Folder Structure (`web-app/`)
```text
web-app/
├── public/assets/           # Brand logo, format icons, priority badges
├── src/
│   ├── components/
│   │   ├── ai/              # AiMessageContent markdown/priority formatter
│   │   ├── documents/       # UploadDocumentModal, ShareDocumentModal
│   │   ├── security/        # AppLockOverlay (4-digit PIN)
│   │   ├── ui/              # Button, Input, Card, Badge, Table, Dialog, Skeleton, Tabs, Toast
│   │   ├── BrandLogo.tsx
│   │   └── RouteGuards.tsx  # ProtectedRoute (role USER + App Lock), PublicOnlyRoute
│   ├── hooks/               # useBackendHealth (30s TTL + deduplication)
│   ├── layouts/             # MainLayout (sidebar, topbar, mobile 5-tab bar), AuthLayout
│   ├── pages/
│   │   ├── ai/              # AiAssistantPage, AiChatHistoryPage
│   │   ├── auth/            # WelcomePage, LoginPage, SignUpPage, ForgotPasswordPage
│   │   ├── profile/         # ProfilePage (single-screen account + photo lightbox + logout)
│   │   ├── settings/        # NotificationsSettingsPage, ThemeSettingsPage, SecuritySettingsPage, StorageAnalyticsPage
│   │   ├── support/         # SupportPage, ContactSupportPage, FeedbackPage, AboutPage
│   │   ├── tools/           # DuplicateFilesPage, ZipExtractorPage, RemindersPage
│   │   ├── workspace/       # HomePage, MyFilesPage, RecentFilesPage, SavedPage, FileDetailsPage, DocumentViewerPage
│   │   └── DesignSystemPage.tsx
│   ├── routes/              # AppRoutes.tsx (lazy-loaded route splitting)
│   ├── services/            # apiClient.ts, authService.ts, documentService.ts, aiService.ts, supportService.ts
│   ├── store/               # AuthContext.tsx, ThemeContext.tsx, ToastContext.tsx
│   ├── types/               # TypeScript DTO definitions
│   └── utilities/           # constants.ts, navigation.ts, mediaUrl.ts, appLock.ts, fileFormatting.ts
├── .env
├── .env.example
├── package.json
└── vite.config.ts
```

---

## 5. Android & Web Feature Comparison

| Feature | Android | Web | Notes |
| :--- | :--- | :--- | :--- |
| Login / Sign Up / Reset Password | `LoginScreen`, `SignUpScreen`, `ForgotPasswordScreen` | `LoginPage`, `SignUpPage`, `ForgotPasswordPage` | Direct email + password reset (`forgotpassword.php`); no OTP step in either app |
| Role & Session Management | `SessionManager` (`USER`) | `AuthContext` + `ProtectedRoute` | Single standard `USER` role; 401 auto-logout & cross-tab sync |
| Dashboard & Priority Charts | `HomeScreen` | `HomePage` | Live KPIs, SVG Donut & format bar charts, recent table |
| My Files, Saved & Recent | `MyFilesScreen`, `SavedScreen`, `RecentFilesScreen` | `MyFilesPage`, `SavedPage`, `RecentFilesPage` | High/Medium/Low tabs, category/format/sort filters, upload, bookmark, share, delete |
| Document Details & Viewer | `FileDetailScreen`, `DocumentViewerScreen`, `PPTViewerScreen` | `FileDetailsPage`, `DocumentViewerPage` | 6-section AI insight, inline PDF, LibreOffice Word/PPT conversion |
| AI Assistant & History | `AiScreen`, `AiChatHistoryScreen` | `AiAssistantPage`, `AiChatHistoryPage` | Multi-turn RAG chat, priority commands, summarize modal, history |
| Duplicate File Detective | `DuplicateFilesScreen` | `DuplicateFilesPage` | White Dusky Aqua theme (no Excel/Other pills); cloud + browser SHA-256 scan |
| ZIP Extractor & Reminders | `ZipExtractionDialog`, `ReminderDashboardScreen` | `ZipExtractorPage`, `RemindersPage` | Client-side `fflate` ZIP extraction & preview; local/AI-detected reminders |
| Profile, Lock & Support | `ProfileScreen`, `AppLockSettingsScreen`, `Support` | `ProfilePage`, `SecuritySettingsPage`, `SupportPages` | Single-screen profile, avatar upload/lightbox, 4-digit PIN lock, tickets & feedback |

---

## 6. API Integration Documentation
All requests flow through `src/services/apiClient.ts` (`Authorization: Bearer <token>`):
- **Auth (`authService.ts`)**: `POST /auth/login.php`, `POST /auth/signup.php`, `POST /auth/forgotpassword.php`, `GET /auth/profile.php`, `POST /auth/edit_profile.php`, `POST /auth/upload_profile.php`, `POST /auth/remove_profile_photo.php`, `POST /auth/change_password.php`, `POST /auth/logout.php`, `GET /auth/get_settings.php`, `POST /auth/update_settings.php`
- **Documents (`documentService.ts`)**: `GET /documents/list.php`, `GET /documents/recent.php`, `GET /documents/saved.php`, `GET /documents/statistics.php`, `GET /documents/detail.php?document_id=`, `POST /documents/upload.php`, `POST /documents/set_priority.php`, `POST /documents/bookmark.php`, `POST /documents/delete.php`, `POST /documents/share.php`, `GET /documents/get_insight.php`, `POST /documents/convert_word.php`, `POST /documents/convert_ppt.php`
- **AI (`aiService.ts`)**: `POST /ai/chat.php`, `GET /ai/history.php`, `GET /ai/messages.php`, `POST /ai/clear_history.php`, `GET /ai/search.php`, `POST /ai/summarize.php`, `POST /ai/predict.php`
- **Support (`supportService.ts`)**: `POST /support/contact.php`, `POST /support/feedback.php`

---

## 7. Database Integration Overview
Uses the shared `intellifile` MySQL database managed by `C:\xampp\htdocs\intellifile_backend\config\db.php`:
- `users`, `user_settings`, `documents`, `document_shares`, `ai_conversations`, `ai_chat_messages`, `support_messages`, `feedbacks`.
- Priority values stored in MySQL as `IMPORTANT` / `NORMAL` / `LOW` are rendered uniformly across the web UI as **High / Medium / Low**.

---

## 8. AI, SLM & RAG Integration
- `config/ai_helper.php` fast-probes `http://127.0.0.1:5000` (`ai_service/app.py` hosting `RAGPipeline`, `HybridAIAssistant`, `SLMEngine`, embeddings, and vector store) and falls back to PHP semantic analysis when port `5000` is inactive.
- No separate AI model, duplicate knowledge base, or client-side API key exists in `web-app`.

---

## 9. Installation, Environment & Execution

### Environment Variables (`.env`)
```env
VITE_APP_NAME=IntelliFile
VITE_API_BASE_URL=/api
VITE_BACKEND_TARGET=http://localhost/intellifile_backend
```

### Run Locally
1. Ensure **XAMPP Apache** and **MySQL** (`intellifile`) are running.
2. Install dependencies & start Vite:
   ```powershell
   cd "C:\intellifile web\web-app"
   npm.cmd install
   npm.cmd run dev
   ```
3. Open `http://localhost:5173/`.

---

## 10. Production Deployment
1. Build the optimized bundle:
   ```powershell
   npm.cmd run build
   ```
2. Deploy `dist/` to your static host or Apache virtual host.
3. Configure `VITE_API_BASE_URL` (e.g. `https://your-domain/intellifile_backend`) before building, or configure your reverse proxy to forward `/api/*` to `/intellifile_backend/*`.

---

## 11. Testing & Verification Report
- **TypeScript & Production Build**: `npx.cmd tsc --noEmit` and `npm.cmd run build` passed (`0` errors, `25` lazy route chunks, main chunk `238.26 kB` / `74.46 kB` gzip).
- **Route Serving**: Verified all `25` application routes and `7` static assets return HTTP `200` on `http://localhost:5173/`.
- **API & Cross-Platform Integration**: Verified Auth lifecycle (`signup`, `login`, `401` invalid login, `409` duplicate signup, `forgotpassword`, `change_password`, `logout`), Document CRUD + multipart upload + priority/bookmark/share/delete, AI chat/search/summarize/predict/history, and Web → Android → Web database round-trip sync.

---

## 12. Known Limitations
- **Native Android Permissions & Background Services**: Browsers cannot silently scan local device storage or run AlarmManager background jobs; local duplicate/storage/ZIP tools operate on user-selected files via standard browser File APIs.
- **Push Notifications (`update_fcm_token.php`)**: Native Android FCM registration is not wired on web; active desktop alerts use the browser `Notification` API.
- **Biometrics**: App Lock enforces a 4-digit PIN on web rather than Android hardware fingerprint prompts.
- **Python SLM Service**: `ai_service/app.py` (port `5000`) is stopped by default; start it manually when Python SLM/embedding inference is desired.
