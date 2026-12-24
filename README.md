# K-TutorMB: Full-Stack Korean Learning Mobile Application Documentation

**K-TutorMB** is the mobile application for **K-Tutor**, built with **React Native (Expo SDK 58)** for the frontend and connected to the **K-Tutor** backend (**NestJS + MySQL**) and **Python FastAPI AI Services** (Face Recognition & OCR). It supports Korean learners with vocabulary flashcards, grammar, review games, TOPIK practice, camera object scanning, and auto-scan face login.

---

## Features

### Learner Management & Authentication
* **Account Creation & Login:** Register and sign in with email and password (**8–72 characters**, shared with the K-Tutor web platform), including email verification resend flow.
* **Auto-Scan 1:N Face Login:** Open the front camera directly inside the app (`expo-camera`) with an oval guide; automatically scans and authenticates against `ai-service/face/` without needing to press a shutter button or rely on OS face-biometric hardware.
* **Device Biometric Quick Login:** Optional Face ID / Fingerprint login (`expo-local-authentication` + `expo-secure-store`) when supported by the device.
* **Profile & Preferences:** Dark/Light mode toggle, face enrollment management, notifications, and account settings.

### Learning & AI Features
* **Structured Learning Path:** Browse Korean levels, topics, vocabulary flashcards, and grammar lessons with Korean TTS pronunciation (`expo-speech`).
* **Personal Flashcards & AI Translate:** Create custom decks/cards, translate Korean words via Gemini API, and save them for review.
* **Camera Object Scan:** Prominent center QR-style scan button on the bottom navigation bar opens the camera immediately to identify objects in Korean, ask follow-up questions (Vision Chat), and save new words.
* **Review Mini-Games:** Word Rain, Typing Rain, Memory Match, and Syllable Builder.
* **TOPIK Practice & Writing:** Listening/reading exams with audio playback (`expo-audio`), result breakdown, and TOPIK Writing (53/54) with Won-Go-Ji grid or photo upload.

---

## Project Structure

```text
K-TutorMB/
├── src/
│   ├── api/                    # API client, media URL resolver, dynamic LAN host config
│   │   ├── client.ts
│   │   └── config.ts
│   ├── app/                    # Expo Router file-based routes
│   │   ├── _layout.tsx
│   │   ├── index.tsx
│   │   ├── account.tsx
│   │   ├── explore.tsx
│   │   ├── review.tsx
│   │   ├── topics.tsx
│   │   ├── translate.tsx
│   │   ├── verify-email.tsx
│   │   ├── vision.tsx
│   │   ├── flashcard/[topicId].tsx
│   │   ├── grammar/[topicId].tsx
│   │   ├── my-flashcards/
│   │   └── topik/
│   ├── components/             # Shared UI components
│   ├── constants/              # App constants
│   ├── features/               # Feature modules (14 modules)
│   │   ├── account/
│   │   ├── audio/
│   │   ├── auth/               # Email login, biometric auth, auto-scan face login
│   │   ├── flashcard/
│   │   ├── grammar/
│   │   ├── home/
│   │   ├── notifications/
│   │   ├── personal-flashcards/
│   │   ├── review/
│   │   ├── study/
│   │   ├── theme/
│   │   ├── topics/
│   │   ├── topik/
│   │   └── vision-learn/
│   └── hooks/
├── assets/
├── app.json                    # Expo config & native plugins/permissions
├── .env.example
├── package.json
└── tsconfig.json
```

---

## Technology Stack

### Mobile App (`K-TutorMB`)
* React Native `0.88` & React `19` (TypeScript)
* Expo SDK `58` & Expo Router
* Expo Camera (`expo-camera`)
* Expo Image Picker (`expo-image-picker`)
* Expo Local Authentication (`expo-local-authentication`)
* Expo Secure Store (`expo-secure-store`)
* Expo Notifications, Expo Audio, Expo Speech, Expo Symbols
* React Native Reanimated & Gesture Handler

### Backend & AI Services (`K-Tutor`)
* Node.js & NestJS `10`
* TypeORM & MySQL (`mysql2`)
* Passport JWT & Bcrypt
* Nodemailer & Google Gemini API
* Python FastAPI & OpenCV (`FaceDetectorYN` YuNet + `FaceRecognizerSF` SFace)

---

## Environment & Backend Setup

### Prerequisites
* **Node.js** 18+ (20+ recommended) & **npm**
* Running **K-Tutor** backend (`3000`) and MySQL (`k_tutor`)
* Running **Face AI Service** (`8002`) if testing auto-scan Face Login

### Backend & AI Service Setup
The mobile app connects to the backend and AI services in the [K-Tutor repository](https://github.com/Hoang-Ngoc-Thach/K-Tutor). Follow `K-Tutor/README.md` to configure MySQL (`k_tutor`), `backend/.env`, and start:
1. **Backend:** `cd K-Tutor/backend && npm install && npm run start:dev` (port `3000`)
2. **Face AI Service (for Face Login):** `python K-Tutor/ai-service/face/main.py` (port `8002`)
3. **OCR Service (optional for Won-Go-Ji handwriting OCR):** `python K-Tutor/ai-service/ocr/main.py` (port `8001`)

### Mobile Environment Variables (`.env`)
Copy `.env.example` to `.env`:
```bash
cp .env.example .env   # PowerShell: Copy-Item .env.example .env
```

Ensure the following variable is set in `K-TutorMB/.env`:
* `EXPO_PUBLIC_API_URL` (example in `.env.example`: `http://192.168.1.10:3000/api/v1`)

> **Important Note:**
> * If the backend is running locally and you test on a physical phone, use your computer's **IPv4 address** instead of `localhost` (e.g., `http://192.168.1.45:3000/api/v1`). Find your IPv4 address by running `ipconfig` (Windows) or `ifconfig` (macOS/Linux).
> * In native dev mode (`__DEV__` on Android/iOS), `src/api/config.ts` automatically extracts the Metro bundle host when `EXPO_PUBLIC_API_URL` is not an `https://` URL, reusing its port/path (default `:3000/api/v1`). Switching Wi-Fi networks usually works without editing `.env`.
> * For **Android Emulator**, use `http://10.0.2.2:3000/api/v1`.
> * For **iOS Simulator / Web**, use `http://localhost:3000/api/v1`.

---

## Starting the Mobile Frontend

Navigate to the `K-TutorMB` directory:
```bash
cd K-TutorMB
npm install
cp .env.example .env   # PowerShell: Copy-Item .env.example .env
```

Start the application:
```bash
npm start
```
*(Or `npx expo start`. Press `a` for Android Emulator, `i` for iOS Simulator, `w` for Web, or scan the QR code with Expo Go.)*

### Available Scripts
```powershell
npm start          # Start Expo dev server (npx expo start)
npm run android    # Start on Android
npm run ios        # Start on iOS
npm run web        # Start on Web
npm run lint       # Run ESLint (expo lint)
npx tsc --noEmit   # TypeScript typecheck
npx expo-doctor    # Diagnose dependency/config issues
```

> **Warning:** Do **not** run `npm run reset-project` unless you intentionally want to wipe/move the existing `src/app/` code back to an empty starter project.
>
> **Adding Packages:** Always use `npx expo install <package>` instead of `npm install <package>` so Expo resolves SDK 58-compatible versions.

---

## Testing Instructions

To test the mobile application on a real device:

* **For Android Users:**
  * Download **Expo Go** on your Android smartphone from Google Play.
  * Make sure your phone and computer are on the same Wi-Fi network.
  * Scan the QR code shown in the terminal after running `npx expo start` within **Expo Go**.
* **For iOS Users:**
  * Download **Expo Go** on your Apple smartphone from the App Store.
  * Make sure your phone and computer are on the same Wi-Fi network.
  * Scan the QR code shown in the terminal after running `npx expo start` using the **Camera** app.

> **Expo Go vs Development Build:** If any native plugin (`expo-notifications`, `expo-local-authentication`, `expo-audio`, `expo-camera`, `expo-image-picker`, `expo-secure-store`) behaves differently inside Expo Go, run a development build (`npx expo run:android`, `npx expo run:ios`, or EAS Build).
>
> **Ensure** the K-Tutor Backend (port `3000`) and Face AI Service (port `8002`) are running before testing login, face recognition, or learning features.

---

## Test Accounts (User / Password)

This repository does **not** ship hardcoded credentials or seed passwords. Accounts are shared with the **K-Tutor** backend database (`k_tutor.users`):

1. Register a new account inside the app or at `http://localhost:5173/auth` (password **8–72 characters**).
2. Learner accounts must verify their email before logging in:
   * If SMTP (`MAIL_HOST`) is configured on the backend, click the emailed link.
   * If `MAIL_HOST` is **not** configured in local development, copy the verification URL from the backend terminal log, **or** verify directly in MySQL:
   ```sql
   USE k_tutor;
   UPDATE users
   SET emailVerifiedAt = NOW()
   WHERE email = 'learner@example.com';
   ```
3. To create the first **Admin** account (for the **K-Tutor** web panel at `/admin`), promote a registered user via SQL on the backend database:
   ```sql
   USE k_tutor;
   UPDATE users
   SET role = 'admin',
       emailVerifiedAt = NOW()
   WHERE email = 'admin@example.com';
   ```

---

## API Documentation
Backend endpoints consumed by `K-TutorMB` (including `/auth/login`, `/auth/face/enroll`, `/auth/face/login`, `/learning/*`, `/topik/*`, `/ai/*`) are documented in `K-Tutor/docs/architecture/api-contract.md`.

---

## User Manual

### Backend
1. Start MySQL and create the `k_tutor` database.
2. Configure `K-Tutor/backend/.env` (MySQL user/password, `JWT_SECRET`, `FACE_SERVICE_URL=http://localhost:8002`, and optional `GEMINI_API_KEY` / `MAIL_*`).
3. Start `backend` (`npm run start:dev`) and `ai-service/face` (`python main.py`).

### Mobile Frontend
1. Update `EXPO_PUBLIC_API_URL` in `K-TutorMB/.env` with your machine's IPv4 address.
2. Run `npm start` in `K-TutorMB` and open the app in Expo Go.
3. Log in with your email/password (check the backend console for the verification link or verify via SQL if SMTP is not configured).
4. Go to **Tài khoản → Đăng ký khuôn mặt (Camera)** to enroll your face; next time, tap the **Face icon** next to the Login button to auto-scan and sign in.
5. Tap the center **Quét vật** button on the bottom navigation bar anytime to open the camera and learn Korean vocabulary from real-world objects.

---

## Troubleshooting

* **Phone cannot reach backend API:** Confirm phone and PC share the same Wi-Fi, backend is running on port `3000`, Windows Firewall allows inbound TCP `3000`, and `EXPO_PUBLIC_API_URL` uses your PC's LAN IPv4 address (not `localhost`).
* **Email not verified on login:** Verify via email link, backend console log (when `MAIL_HOST` is empty), or SQL `UPDATE users SET emailVerifiedAt = NOW() ...`.
* **AI/Face errors (`AI_NOT_CONFIGURED`, `FACE_MODEL_UNAVAILABLE`, `AI_OCR_UNAVAILABLE`):** Set `GEMINI_API_KEY` in `K-Tutor/backend/.env` and ensure `ai-service/face/main.py` (port `8002`) / `ai-service/ocr/main.py` (port `8001`) are running.

## License

This project is developed for educational purposes as part of the K-Tutor project.
