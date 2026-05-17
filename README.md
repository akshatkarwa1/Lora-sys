<div align="center">
# 🛰️ LORA-SYS Intelligence Station
 
### *Real-Time RF Signal Intelligence & Environmental Correlation Platform*
 
<br/>
[![License](https://img.shields.io/badge/license-MIT-blue.svg?style=flat-square)](LICENSE)
[![React](https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react&logoColor=white)](https://reactjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind](https://img.shields.io/badge/Tailwind-CSS-38B2AC?style=flat-square&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Firebase](https://img.shields.io/badge/Cloud-Firestore-FFCA28?style=flat-square&logo=firebase&logoColor=black)](https://firebase.google.com/)
[![Vercel](https://img.shields.io/badge/Deployed-Vercel-000000?style=flat-square&logo=vercel&logoColor=white)](https://lora-sys.vercel.app/)
 
<br/>
> **"Turning invisible signals into visible intelligence."**
 
 
</div>
<br/>
## 📌 What is LORA-SYS?
 
**LORA-SYS** is a futuristic, real-time IoT intelligence dashboard built to monitor, map, and analyze **LoRa signal propagation** and its environmental dependencies. The system captures live RF telemetry — **RSSI** (Received Signal Strength Indicator) and **SNR** (Signal-to-Noise Ratio) — from a custom-built hardware node pair and correlates it with **temperature** and **humidity** readings to detect atmospheric fading, signal degradation, and propagation anomalies.
 
Designed for RF engineers, IoT researchers, and network operators who need **signal-level visibility** with real environmental context — deployed live at **[lora-sys.vercel.app](https://lora-sys.vercel.app/)**.
 
<br/>
---
 
## ⚡ Key Features
 
|  | Feature | Description |
|:---:|:---|:---|
| 📡 | **Live Telemetry Stream** | Sub-second RSSI & SNR updates via Firestore real-time listeners |
| 🌡️ | **Environmental Correlation** | Temperature & humidity mapped directly against signal decay curves |
| 🗺️ | **Signal Heatmap** | Dynamic propagation blobs with GPS-based Node-to-Gateway visualization |
| 🤖 | **AI Link Analysis** | Llama 3.3 70B powered root-cause analysis for signal anomalies |
| 📄 | **PDF Intelligence Reports** | Auto-generated post-session professional summaries via jsPDF |
| 📊 | **CSV Data Export** | Raw telemetry archiving for offline mapping & external analysis |
 
<br/>
---
 
## 🔧 Hardware Setup
 
### System Overview
 
```
╔══════════════════════════════════╗                  ╔══════════════════════════╗
║         TRANSMITTER END          ║                  ║       RECEIVER END       ║
║                                  ║                  ║                          ║
║   [ DHT22 ]  ──┐                 ║                  ║   [ LoRa SX1280 RX ]     ║
║                ├──► [ ESP32 TX ] ──► [LoRa SX1280]  ║         │                ║
║   [ NEO-6M ] ──┘                 ║   ══════[RF]════════►      ▼                ║
║                                  ║                  ║   [ ESP32 RX ]           ║
║   (Remote / Field Deployed)      ║                  ║   (Monitoring Station)   ║
╚══════════════════════════════════╝                  ╚══════════════════════════╝
                                                                │
                                                                ▼
                                                    ┌─────────────────────┐
                                                    │  Google Firestore   │
                                                    │     (Cloud DB)      │
                                                    └─────────────────────┘
                                                                │
                                                                ▼
                                                    ┌─────────────────────┐
                                                    │   LORA-SYS Dashboard│
                                                    │  lora-sys.vercel.app│
                                                    └─────────────────────┘
```
 
<br/>
### 📦 Transmitter Node — Components
 
| Component | Model | Role |
|:---|:---|:---|
| **Microcontroller** | ESP32 | Collects sensor data & drives the LoRa TX module |
| **RF Transceiver** | LoRa SX1280 | 2.4 GHz long-range wireless signal transmitter |
| **GPS Module** | NEO-6M | Captures real-time GPS coordinates of the TX node |
| **Environmental Sensor** | DHT22 | Measures ambient temperature (°C) and humidity (%) |
 
### 📦 Receiver Gateway — Components
 
| Component | Model | Role |
|:---|:---|:---|
| **Microcontroller** | ESP32 | Parses received RF data & pushes telemetry to Firestore |
| **RF Transceiver** | LoRa SX1280 | 2.4 GHz long-range wireless signal receiver |
 
<br/>
### 🔁 Full Data Flow
 
```
  DHT22  ──┐
            ├──► ESP32 (TX) ──► LoRa SX1280 (TX) ══[ RF Signal ]══► LoRa SX1280 (RX) ──► ESP32 (RX) ──► Firestore ──► Dashboard
  NEO-6M ──┘
```
 
<br/>
---
 
## 🛠️ Tech Stack & Tools
 
### 🖥️ Frontend
 
| Tool | Purpose |
|:---|:---|
| **React 18 + TypeScript** | Core UI framework with full type safety |
| **Tailwind CSS** | Custom Cyber-Grid dark theme & responsive layouts |
| **Framer Motion** | Radar scan animations & live propagation blob effects |
| **Recharts** | RF signal decay curves & humidity-RSSI correlation graphs |
 
### ☁️ Backend & AI
 
| Tool | Purpose |
|:---|:---|
| **Google Cloud Firestore** | Serverless NoSQL real-time database for telemetry ingestion |
| **Llama 3.3 70B — OpenRouter** | AI-powered signal root-cause detection & link quality analysis |
| **jsPDF + jspdf-autotable** | Automated professional intelligence report generation |
 
### 🔌 Embedded / Firmware
 
| Tool | Purpose |
|:---|:---|
| **Arduino IDE** | Primary firmware development environment for ESP32 nodes |
| **ESP32 Arduino Core** | Board support package for ESP32 TX & RX microcontrollers |
| **LoRa SX1280 Library** | Low-level driver for 2.4 GHz RF transceiver communication |
| **TinyGPS++** | NMEA sentence parsing for NEO-6M GPS module |
| **DHT Sensor Library** | Temperature & humidity data acquisition from DHT22 |
 
<br/>
---
 
## 📡 Signal Quality Index (SQI)
 
| Status | RSSI Range | SNR Range | Indicator |
|:---|:---|:---|:---:|
| **Optimal** | > -70 dBm | > 5 dB | 🟢 Cyan |
| **Stable** | -70 to -85 dBm | 0 to 5 dB | 🔵 Lavender |
| **Moderate** | -85 to -100 dBm | -5 to 0 dB | 🟡 Amber |
| **Critical** | < -100 dBm | < -5 dB | 🔴 Red |
 
<br/>
---
 
## 📂 Project Structure
 
```
src/
├── components/
│   ├── analytics/          # Recharts-based RF trend & decay visualizations
│   └── ui/                 # Reusable cyberpunk UI components
├── lib/
│   ├── analytics.ts        # Haversine distance & RF propagation math
│   └── firebase.ts         # Cloud Firestore connector & listener logic
├── App.tsx                 # Intelligence Hub — main application entry point
└── types.ts                # Telemetry & analysis TypeScript interfaces
```
 
<br/>
---
 
## 🚦 Getting Started
 
**1. Clone the repository**
```bash
git clone https://github.com/your-username/lora-sys.git
cd lora-sys
```
 
**2. Install dependencies**
```bash
npm install
```
 
**3. Firebase Setup**
 
Place your Firestore credentials in:
```
src/lib/firebase-applet-config.json
```
 
**4. Configure AI API Key**
```env
VITE_OPENROUTER_API_KEY=your_api_key_here
```
 
**5. Run Development Server**
```bash
npm run dev
```
 
**6. Flash Firmware**
 
Open Arduino IDE, install required board packages and libraries, then flash the TX and RX firmware to their respective ESP32 boards.
 
<br/>
---
 
## 👥 Collaborators
 
<br/>
<table>
  <tr>
    <td align="center">
      <a href="https://github.com/arnav-rath11">
        <img src="https://github.com/arnav-rath11.png" width="80" height="80" style="border-radius:50%;" alt="arnav-rath11"/>
        <br/>
        <sub><b>arnav-rath11</b></sub>
      </a>
    </td>
    <td align="center">
      <a href="https://github.com/akshatkarwa1">
        <img src="https://github.com/akshatkarwa1.png" width="80" height="80" style="border-radius:50%;" alt="akshatkarwa1"/>
        <br/>
        <sub><b>akshatkarwa1</b></sub>
      </a>
    </td>
    <td align="center">
      <a href="https://github.com/Pxlanq">
        <img src="https://github.com/Pxlanq.png" width="80" height="80" style="border-radius:50%;" alt="Pxlanq"/>
        <br/>
        <sub><b>Pxlanq</b></sub>
      </a>
    </td>
  </tr>
</table>
<br/>
---
 
<div align="center">
*Built with ⚡ for the next generation of IoT Connectivity*
 
<br/>
[![Live Demo](https://img.shields.io/badge/🌐%20Live%20Demo-lora--sys.vercel.app-00FFFF?style=for-the-badge&labelColor=0a0a0a)](https://lora-sys.vercel.app/)
 
</div>
