# AI Face Recognition Attendance Mobile System (ArcFace/InsightFace + React Native)

A production-ready Android Mobile Application and Python FastAPI Backend for automated student attendance tracking using **ArcFace/InsightFace 512-dimensional vector embeddings**, OpenCV face detection, ByteTrack IoU face tracking, SQLite database storage, manual teacher overrides, and native PDF/CSV report exports.

---

## 🌟 System Architecture

```
                    React Native Mobile App (TypeScript)
                                   │
             ┌─────────────────────┴─────────────────────┐
             │                                           │
       Student Photos                              Attendance Video
             │                                           │
             └─────────────────────┬─────────────────────┘
                                   ↓
                         FastAPI Python Backend
                                   ↓
                            Face Detection
                                   ↓
                       Face Tracking (ByteTrack)
                                   ↓
                        ArcFace 512D Embeddings
                                   ↓
                        Compare with Students
                                   ↓
                         Attendance Engine
                                   ↓
                         Database & PDF Report
                                   ↓
                        React Native Mobile App
```

---

## 📁 Repository Structure

```
attendance_system/
├── backend/                    # Python FastAPI ArcFace Backend
│   ├── app/
│   │   ├── main.py             # FastAPI entrypoint & static routes
│   │   ├── api/                # REST Routers (auth, students, attendance, reports, settings)
│   │   ├── core/               # App configuration & thresholds
│   │   ├── database/           # SQLite DB connection & 8 SQLAlchemy models
│   │   ├── schemas/            # Pydantic validation schemas
│   │   └── services/           # Face detection, ArcFace recognizer, tracker, video processor, PDF generator
│   ├── tests/                  # Pytest unit tests suite (100% passing)
│   ├── requirements.txt        # Backend dependencies
│   └── conftest.py
│
├── mobile/                     # React Native Expo TypeScript Mobile App
│   ├── src/
│   │   ├── api/client.ts       # Axios client & network handling
│   │   ├── components/         # UI Header, MetricCard, StudentCard, ProgressBar, ManualReviewModal
│   │   ├── navigation/         # React Navigation Stack
│   │   ├── screens/            # 9 Complete Mobile Screens
│   │   │   ├── Login/
│   │   │   ├── Dashboard/
│   │   │   ├── RegisterStudent/
│   │   │   ├── Students/
│   │   │   ├── TakeAttendance/
│   │   │   ├── AttendanceResult/
│   │   │   ├── History/
│   │   │   ├── Reports/
│   │   │   └── Settings/
│   │   ├── store/              # AttendanceContext state manager
│   │   ├── types/              # TypeScript types index
│   │   └── utils/config.ts     # Default network IP settings
│   ├── App.tsx
│   ├── app.json
│   └── package.json
└── README.md
```

---

## ⚙️ Windows 11 Development Setup

### 1. Start FastAPI Backend Server
Navigate to the `backend` folder and run `uvicorn`:

```bash
cd backend
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

The API documentation will be available at:
- **Interactive OpenAPI Docs**: `http://localhost:8000/docs`

### 2. How to Find Your Computer's LAN IP for Physical Android Phone
1. Open Windows Command Prompt (`cmd`).
2. Type `ipconfig` and hit Enter.
3. Find your **IPv4 Address** under Wi-Fi or Ethernet (e.g. `192.168.1.100`).
4. In the Mobile App -> **Settings Screen**, set the **FastAPI Backend Base URL** to:
   `http://192.168.1.100:8000`

---

## 📱 Mobile App Setup & Execution

1. Open a new terminal and navigate to `mobile`:

```bash
cd mobile
npm install
```

2. Start the Expo development server:

```bash
npx expo start
```

- Press `a` to open in Android Emulator.
- Scan the QR code using the **Expo Go** app on a physical Android phone.

---

## 🤖 Building Android APK / AAB Release

To compile a standalone Android `.apk` binary:

```bash
cd mobile
npx expo run:android --variant release
```

Or using EAS Build:
```bash
npm install -g eas-cli
eas build --platform android --profile preview
```

---

## 🧪 Running Unit Tests

Run the full Python backend test suite:

```bash
cd backend
python -m pytest tests
```

- ✅ **8 / 8 Tests Passing** covering ArcFace vector extraction, cosine similarity, face tracking, authentication, student CRUD, attendance job engine, and API endpoints.
