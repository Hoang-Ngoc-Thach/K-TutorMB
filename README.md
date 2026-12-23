# K-TutorMB: Full-Stack Korean Learning Mobile Application Documentation

**K-TutorMB** is the mobile application for **K-Tutor**, built with **React Native (Expo)** for the frontend and connected to the **K-Tutor** backend (**NestJS + MySQL**) and **Python FastAPI AI Services** (Face Recognition & OCR). It supports Korean learners with vocabulary flashcards, grammar, review games, TOPIK practice, camera object scanning, and auto-scan face login.

---

## Features

### Learner Management & Authentication
* **Account Creation & Login:** Register and sign in with email and password (shared with the K-Tutor web platform), including email verification resend flow.
* **Auto-Scan 1:N Face Login:** Open the front camera directly inside the app (`expo-camera`) with an oval guide; automatically scans and authenticates against `ai-service/face` without needing to press a shutter button or rely on OS face-biometric hardware.
* **Device Biometric Quick Login:** Optional Face ID / Fingerprint login (`expo-local-authentication` + `expo-secure-store`) when supported by the device.
* **Profile & Preferences:** Dark/Light mode toggle, face enrollment management, and account settings.

### Learning & AI Features
* **Structured Learning Path:** Browse Korean levels, topics, vocabulary flashcards, and grammar lessons with Korean TTS pronunciation (`expo-speech`).
* **Personal Flashcards & AI Translate:** Create custom decks/cards, translate Korean words, and save them for review.
* **Camera Object Scan:** Prominent center QR-style scan button on the bottom navigation bar opens the camera immediately to identify objects in Korean and save new words.
* **Review Mini-Games:** Word Rain, Typing Rain, Memory Match, and Syllable Builder.
* **TOPIK Practice & Writing:** Listening/reading exams with audio playback, result breakdown, and TOPIK Writing (53/54) with Won-Go-Ji grid or photo upload.

---

## Technology Stack

### Frontend Libraries (`K-TutorMB`)
* React Native `0.88` & React `19`
* Expo SDK `58` & Expo Router
* Expo Camera (`expo-camera`)
* Expo Image Picker (`expo-image-picker`)
* Expo Local Authentication (`expo-local-authentication`)
* Expo Secure Store (`expo-secure-store`)
* Expo Notifications, Expo Audio, Expo Speech, Expo Symbols
* React Native Reanimated & Gesture Handler

### Backend & AI Libraries (`K-Tutor`)
* Node.js & NestJS `10`
* TypeORM & MySQL (`mysql2`)
* Passport JWT & Bcrypt
* Nodemailer & Google Gemini API
* Python FastAPI & OpenCV (`FaceDetectorYN` YuNet + `FaceRecognizerSF` SFace)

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

> **Note:** Ensure the K-Tutor Backend (port `3000`) and Face AI Service (port `8002`) are running on your machine before testing login, face recognition, or learning features.

---

## Environment & Backend Setup

### Mobile Environment Variables (`.env`)
Copy `.env.example` to `.env`:
```bash
cp .env.example .env   # PowerShell: Copy-Item .env.example .env
```

Ensure the following variable is set in `K-TutorMB/.env`:
* `EXPO_PUBLIC_API_URL` (example in `.env.example`: `http://192.168.1.10:3000/api/v1`)

> **Important Note:**
> * If the backend is running locally and you test on a physical phone, use your computer's **IPv4 address** instead of `localhost` (e.g., `http://192.168.1.45:3000/api/v1`). You can find your IPv4 address by running `ipconfig` (Windows) or `ifconfig` (macOS/Linux).
> * For **Android Emulator**, use `http://10.0.2.2:3000/api/v1`.
> * For **iOS Simulator / Web**, use `http://localhost:3000/api/v1`.

### Backend & AI Service Setup
The mobile app connects to the backend and AI services in the [K-Tutor repository](https://github.com/Hoang-Ngoc-Thach/K-Tutor). Follow the `K-Tutor/README.md` to configure MySQL (`k_tutor`), `backend/.env`, and start:
1. **Backend:** `cd K-Tutor/backend && npm install && npm run start:dev` (port `3000`)
2. **Face AI Service (for Face Login):** `python K-Tutor/ai-service/face/main.py` (port `8002`)

---

## Starting the Mobile Frontend

Navigate to the `K-TutorMB` directory:
```bash
cd K-TutorMB
npm install
cp .env.example .env   # PowerShell: Copy-Item .env.example .env
```

Initiate the application:
```bash
npm start
```
*(Or `npx expo start`. Press `a` for Android Emulator, `i` for iOS Simulator, `w` for Web, or scan the QR code with Expo Go.)*

---

## API Documentation
Backend endpoints consumed by `K-TutorMB` (including `/auth/login`, `/auth/face/enroll`, `/auth/face/login`, `/learning/*`, `/topik/*`, `/ai/*`) are documented in `K-Tutor/docs/architecture/api-contract.md`.

---

## User Manual

### Backend
1. Start MySQL and create the `k_tutor` database.
2. Configure `K-Tutor/backend/.env` (MySQL user/password, `JWT_SECRET`, `FACE_SERVICE_URL=http://localhost:8002`, and `GEMINI_API_KEY`).
3. Start `backend` (`npm run start:dev`) and `ai-service/face` (`python main.py`).

### Mobile Frontend
1. Update `EXPO_PUBLIC_API_URL` in `K-TutorMB/.env` with your machine's IPv4 address.
2. Run `npm start` in `K-TutorMB` and open the app in Expo Go.
3. Log in with your email/password (check the backend console for the verification link if SMTP is not configured).
4. Go to **Tài khoản → Đăng ký khuôn mặt (Camera)** to enroll your face; next time, tap the **Face icon** next to the Login button to auto-scan and sign in.
5. Tap the center **Quét vật** button on the bottom navigation bar anytime to open the camera and learn Korean vocabulary from real-world objects.
