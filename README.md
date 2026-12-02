# ⏱️ Time Tracker — Smart Active Session Chrome Extension

A lightweight, privacy-first **Chrome Extension (Manifest V3)** designed to accurately track active working time on your laptop. Unlike standard stopwatches that keep running while your laptop is closed or disconnected, **Time Tracker** automatically pauses when your system sleeps, locks, or loses internet connectivity—and resumes the moment you get back to work.

---

## ✨ Features

- **Sleep & Lid-Close Detection:** Automatically discards frozen time gaps when your laptop goes to sleep or the lid is closed.
- **OS Screen Lock & AFK Detection:** Uses Chrome's native `chrome.idle` API to pause immediately when you lock your screen (`Win + L` / `Ctrl + Cmd + Q`) or step away from your desk.
- **Network-Aware Auto-Pause:** Monitors connectivity and pauses tracking when your internet drops, resuming once reconnected.
- **Persistent State Across Restarts:** Saves elapsed time locally via `chrome.storage.local` so accidental browser closures never wipe your progress.
- **Live Toolbar Badge:** Displays your active minutes/hours directly on the extension icon with color-coded status indicators (green for active, red for paused).
- **100% Local & Private:** Zero external servers, zero analytics, and zero data collection—all session data stays strictly on your device.

---

## 🛠️ Tech Stack

- **Manifest V3** (`service_worker`, `chrome.storage`, `chrome.idle`, `chrome.alarms`, `chrome.action`)
- **Vanilla JavaScript (ES6+)**
- **HTML5 / CSS3**

---

## 🚀 Installation (Developer Mode)

1. Clone this repository:
   ```bash
   git clone [https://github.com/your-username/time-tracker.git](https://github.com/your-username/time-tracker.git)
