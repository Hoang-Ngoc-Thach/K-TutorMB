# K-TutorMB (K-Tutor Mobile)

Mobile client for **K-Tutor** built with **Expo (React Native)** and **Expo Router**. It shares the same accounts, learning progress, flashcards, and TOPIK exams with the K-Tutor web app, plus mobile-first features:

* **Auto-Scan Face Login** (`expo-camera` + K-Tutor `ai-service/face`) — works on any phone with a front camera, even when the device OS does not expose face biometrics.
* **Device Biometric Quick Login** (`expo-local-authentication` + `expo-secure-store`).
* **Camera Object Scan & Vocabulary Learning** (center scan button on the bottom bar).
* **Flashcards, Personal Decks, Review Games, TOPIK Practice & Writing**.

---

## Prerequisites

* **Node.js** `>= 20` and **npm**
* **Expo Go** installed on your iOS or Android phone (or Android Studio Emulator / Xcode Simulator)
* **K-Tutor Backend** running (see the [K-Tutor repository](https://github.com/Hoang-Ngoc-Thach/K-Tutor))
  * Also run `K-Tutor/ai-service/face/main.py` (port `8002`) if you want to use **Face Login**.
  * Set `GEMINI_API_KEY` in `K-Tutor/backend/.env` if you want to use **Camera Object Scan / AI Translate**.

---

## Setup & Run

### 1. Clone & Install Dependencies

```bash
git clone https://github.com/Hoang-Ngoc-Thach/K-TutorMB.git
cd K-TutorMB
npm install
```

### 2. Configure Environment Variables (`.env`)

Copy `.env.example` to `.env`:

```bash
cp .env.example .env   # PowerShell: Copy-Item .env.example .env
```

`.env.example` contains:

```env
EXPO_PUBLIC_API_URL=http://192.168.1.10:3000/api/v1
```

Update `EXPO_PUBLIC_API_URL` according to where you run the app:

* **Physical phone via Expo Go (same Wi-Fi as your PC):** replace `192.168.1.10` with your computer's local IPv4 address (`ipconfig` on Windows, `ifconfig` on macOS/Linux), e.g. `http://192.168.1.45:3000/api/v1`.
* **Android Emulator:** `http://10.0.2.2:3000/api/v1`
* **iOS Simulator / Web:** `http://localhost:3000/api/v1`

### 3. Start the App

```bash
npx expo start
```

From the Expo CLI menu:
* Scan the QR code with **Expo Go** (Android) or the **Camera** app (iOS).
* Or press `a` (Android Emulator), `i` (iOS Simulator), or `w` (Web).

---

## Useful Scripts

| Command | Description |
| --- | --- |
| `npm start` | Start Expo dev server (`expo start`) |
| `npm run android` | Start on Android |
| `npm run ios` | Start on iOS |
| `npm run web` | Start on Web |
| `npm run lint` | Run ESLint (`expo lint`) |
| `npx tsc --noEmit` | Run TypeScript typecheck |
