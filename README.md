<div align="center">

# 🛰️ LORA-SYS Intelligence Station

### *Real-Time RF Signal Intelligence & Environmental Correlation Platform*

<br/>

<p align="center">
  <img src="https://img.shields.io/badge/License-MIT-3b82f6?style=for-the-badge" />
  <img src="https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=white" />
  <img src="https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white" />
  <img src="https://img.shields.io/badge/TailwindCSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white" />
  <img src="https://img.shields.io/badge/Firebase-Cloud-FFCA28?style=for-the-badge&logo=firebase&logoColor=black" />
  <img src="https://img.shields.io/badge/Vercel-Deployed-000000?style=for-the-badge&logo=vercel&logoColor=white" />
</p>

<br/>

> ### “Turning Invisible RF Signals into Visible Intelligence.”

<br/>

### 🌐 Live Platform  
## **https://lora-sys.vercel.app/**

</div>

---

# 📌 Overview

**LORA-SYS** is a futuristic real-time IoT intelligence platform engineered to monitor, analyze, and visualize **LoRa RF signal propagation** alongside environmental conditions.

The system continuously captures live telemetry data including:

- 📡 **RSSI** *(Received Signal Strength Indicator)*
- 📶 **SNR** *(Signal-to-Noise Ratio)*
- 🌡️ **Temperature**
- 💧 **Humidity**
- 📍 **GPS Coordinates**

This data is streamed into **Google Firestore** and visualized through an advanced cyber-intelligence dashboard capable of detecting:

- Atmospheric fading
- RF propagation anomalies
- Signal degradation patterns
- Environmental impact on wireless communication

LORA-SYS bridges embedded systems, RF engineering, cloud computing, and AI-assisted analytics into a single intelligence ecosystem.

---

# ⚡ Core Features

| Feature | Description |
|---|---|
| 📡 **Real-Time Telemetry** | Live RSSI & SNR updates with Firestore listeners |
| 🌡️ **Environmental Correlation** | Maps temperature & humidity against RF degradation |
| 🗺️ **Propagation Heatmap** | GPS-based transmitter-to-gateway visualization |
| 🤖 **AI Signal Diagnostics** | Llama 3.3 powered anomaly & root-cause analysis |
| 📊 **RF Analytics Dashboard** | Signal trend curves & propagation intelligence |
| 📄 **PDF Intelligence Reports** | Auto-generated professional session summaries |
| 📁 **CSV Data Export** | Export raw telemetry for external analysis |
| ⚡ **Live Cloud Sync** | Instant synchronization between gateway & dashboard |

---

# 🧠 System Architecture

```text
╔══════════════════════════════════╗
║         TRANSMITTER NODE         ║
╠══════════════════════════════════╣
║                                  ║
║  🌡️ DHT22 Sensor                ║
║  📍 NEO-6M GPS Module            ║
║  ⚙️ ESP32 Controller             ║
║  📡 LoRa SX1280 Transmitter      ║
║                                  ║
╚══════════════╤═══════════════════╝
               │
               │   RF Transmission
               ▼
═══════════════════════════════════════
            📶 LoRa Signal
═══════════════════════════════════════
               ▲
               │
╔══════════════╧═══════════════════╗
║          RECEIVER GATEWAY        ║
╠══════════════════════════════════╣
║                                  ║
║  📡 LoRa SX1280 Receiver         ║
║  ⚙️ ESP32 Gateway Controller     ║
║                                  ║
╚══════════════╤═══════════════════╝
               │
               ▼
      ☁️ Google Firestore
               │
               ▼
╔══════════════════════════════════╗
║      LORA-SYS Web Dashboard      ║
║     https://lora-sys.vercel.app  ║
╚══════════════════════════════════╝
```

---

# 📦 Hardware Components

## 📡 Transmitter Node

| Component | Model | Purpose |
|---|---|---|
| Microcontroller | ESP32 | Processes sensor data & controls LoRa TX |
| RF Module | LoRa SX1280 | 2.4GHz long-range RF transmission |
| GPS Module | NEO-6M | Live geolocation tracking |
| Environmental Sensor | DHT22 | Temperature & humidity acquisition |

---

## 📡 Receiver Gateway

| Component | Model | Purpose |
|---|---|---|
| Microcontroller | ESP32 | Parses incoming RF telemetry |
| RF Module | LoRa SX1280 | Receives transmitted LoRa packets |

---

# 🔁 Data Flow Pipeline

```text
DHT22 Sensor ──┐
               │
NEO-6M GPS ────┼──► ESP32 TX
               │
               ▼
      LoRa SX1280 (TX)
               │
══════════ RF SIGNAL ══════════
               │
      LoRa SX1280 (RX)
               ▼
           ESP32 RX
               ▼
       Google Firestore
               ▼
      LORA-SYS Dashboard
```

---

# 🛠️ Technology Stack

# 🖥️ Frontend

| Technology | Role |
|---|---|
| React 18 + TypeScript | Core frontend framework |
| Tailwind CSS | Cyber-grid UI styling |
| Framer Motion | Animations & signal effects |
| Recharts | RF analytics visualizations |

---

# ☁️ Backend & AI

| Technology | Role |
|---|---|
| Google Firestore | Real-time telemetry database |
| OpenRouter + Llama 3.3 70B | AI anomaly diagnostics |
| jsPDF | Automated PDF report generation |
| jspdf-autotable | Structured telemetry reports |

---

# 🔌 Embedded Systems

| Technology | Role |
|---|---|
| Arduino IDE | Firmware development |
| ESP32 Arduino Core | ESP32 board support |
| SX1280 Library | LoRa communication driver |
| TinyGPS++ | GPS NMEA parsing |
| DHT Sensor Library | Environmental data acquisition |

---

# 📊 Signal Quality Index (SQI)

| Signal Status | RSSI Range | SNR Range | Indicator |
|---|---|---|---|
| 🟢 **Optimal** | > -70 dBm | > 5 dB | Excellent |
| 🔵 **Stable** | -70 to -85 dBm | 0 to 5 dB | Good |
| 🟡 **Moderate** | -85 to -100 dBm | -5 to 0 dB | Average |
| 🔴 **Critical** | < -100 dBm | < -5 dB | Poor |

---

# 📂 Project Structure

```bash
src/
├── components/
│   ├── analytics/        # RF charts & telemetry visualizations
│   └── ui/               # Reusable futuristic UI components
│
├── lib/
│   ├── analytics.ts      # RF propagation & distance calculations
│   └── firebase.ts       # Firestore configuration & listeners
│
├── App.tsx               # Main dashboard application
├── types.ts              # Shared telemetry interfaces
└── main.tsx              # Application entry point
```

---

# 🚀 Getting Started

## 1️⃣ Clone Repository

```bash
git clone https://github.com/your-username/lora-sys.git
cd lora-sys
```

---

## 2️⃣ Install Dependencies

```bash
npm install
```

---

## 3️⃣ Configure Firebase

Place your Firebase configuration inside:

```bash
src/lib/firebase-applet-config.json
```

---

## 4️⃣ Configure OpenRouter API

Create a `.env` file:

```env
VITE_OPENROUTER_API_KEY=your_api_key_here
```

---

## 5️⃣ Run Development Server

```bash
npm run dev
```

---

## 6️⃣ Flash ESP32 Firmware

1. Open Arduino IDE  
2. Install ESP32 board package  
3. Install required libraries  
4. Flash TX firmware to transmitter ESP32  
5. Flash RX firmware to receiver ESP32  

---

# 🧪 Future Enhancements

- 📡 Multi-node mesh intelligence
- 🛰️ Satellite-assisted telemetry uplink
- 📈 Predictive RF degradation forecasting
- 🤖 ML-based propagation prediction
- 🌍 3D terrain-aware signal mapping
- 📱 Native mobile intelligence app

---

# 👥 Collaborators

<div align="center">

<table>
<tr>

<td align="center">
<a href="https://github.com/arnav-rath11">
<img src="https://github.com/arnav-rath11.png" width="100px;" alt="arnav-rath11"/>
<br/>
<b>Arnav Rath</b>
</a>
</td>

<td align="center">
<a href="https://github.com/akshatkarwa1">
<img src="https://github.com/akshatkarwa1.png" width="100px;" alt="akshatkarwa1"/>
<br/>
<b>Akshat Karwa</b>
</a>
</td>

<td align="center">
<a href="https://github.com/Pxlanq">
<img src="https://github.com/Pxlanq.png" width="100px;" alt="Pxlanq"/>
<br/>
<b>Pxlanq</b>
</a>
</td>

</tr>
</table>

</div>

---

# 🌐 Live Deployment

<div align="center">

[![Live Demo](https://img.shields.io/badge/🚀%20Launch-LORA--SYS-00FFFF?style=for-the-badge&labelColor=0a0a0a)](https://lora-sys.vercel.app/)

<br/><br/>

### ⚡ Built for the Next Generation of IoT Connectivity

</div>
