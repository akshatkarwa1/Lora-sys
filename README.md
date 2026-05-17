<div align="center">
🛰️ LORA-SYS Intelligence Station
Real-Time RF Signal Intelligence & Environmental Correlation Platform
<br/>
Show Image
Show Image
Show Image
Show Image
Show Image
Show Image
<br/>

"Turning invisible signals into visible intelligence."

</div>
<br/>
📌 What is LORA-SYS?
LORA-SYS is a futuristic, real-time IoT intelligence dashboard built to monitor, map, and analyze LoRa signal propagation and its environmental dependencies. The system captures live RF telemetry — RSSI (Received Signal Strength Indicator) and SNR (Signal-to-Noise Ratio) — from a custom-built hardware node pair and correlates it with temperature and humidity readings to detect atmospheric fading, signal degradation, and propagation anomalies.
Designed for RF engineers, IoT researchers, and network operators who need signal-level visibility with real environmental context — deployed live at lora-sys.vercel.app.
<br/>

⚡ Key Features
FeatureDescription📡Live Telemetry StreamSub-second RSSI & SNR updates via Firestore real-time listeners🌡️Environmental CorrelationTemperature & humidity mapped directly against signal decay curves🗺️Signal HeatmapDynamic propagation blobs with GPS-based Node-to-Gateway visualization🤖AI Link AnalysisLlama 3.3 70B powered root-cause analysis for signal anomalies📄PDF Intelligence ReportsAuto-generated post-session professional summaries via jsPDF📊CSV Data ExportRaw telemetry archiving for offline mapping & external analysis
<br/>

🔧 Hardware Setup
System Overview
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
<br/>
📦 Transmitter Node — Components
ComponentModelRoleMicrocontrollerESP32Collects sensor data & drives the LoRa TX moduleRF TransceiverLoRa SX12802.4 GHz long-range wireless signal transmitterGPS ModuleNEO-6MCaptures real-time GPS coordinates of the TX nodeEnvironmental SensorDHT22Measures ambient temperature (°C) and humidity (%)
📦 Receiver Gateway — Components
ComponentModelRoleMicrocontrollerESP32Parses received RF data & pushes telemetry to FirestoreRF TransceiverLoRa SX12802.4 GHz long-range wireless signal receiver
<br/>
🔁 Full Data Flow
  DHT22  ──┐
            ├──► ESP32 (TX) ──► LoRa SX1280 (TX) ══[ RF Signal ]══► LoRa SX1280 (RX) ──► ESP32 (RX) ──► Firestore ──► Dashboard
  NEO-6M ──┘
<br/>

🛠️ Tech Stack & Tools
🖥️ Frontend
ToolPurposeReact 18 + TypeScriptCore UI framework with full type safetyTailwind CSSCustom Cyber-Grid dark theme & responsive layoutsFramer MotionRadar scan animations & live propagation blob effectsRechartsRF signal decay curves & humidity-RSSI correlation graphs
☁️ Backend & AI
ToolPurposeGoogle Cloud FirestoreServerless NoSQL real-time database for telemetry ingestionLlama 3.3 70B — OpenRouterAI-powered signal root-cause detection & link quality analysisjsPDF + jspdf-autotableAutomated professional intelligence report generation
🔌 Embedded / Firmware
ToolPurposeArduino IDEPrimary firmware development environment for ESP32 nodesESP32 Arduino CoreBoard support package for ESP32 TX & RX microcontrollersLoRa SX1280 LibraryLow-level driver for 2.4 GHz RF transceiver communicationTinyGPS++NMEA sentence parsing for NEO-6M GPS moduleDHT Sensor LibraryTemperature & humidity data acquisition from DHT22
<br/>

📡 Signal Quality Index (SQI)
StatusRSSI RangeSNR RangeIndicatorOptimal> -70 dBm> 5 dB🟢 CyanStable-70 to -85 dBm0 to 5 dB🔵 LavenderModerate-85 to -100 dBm-5 to 0 dB🟡 AmberCritical< -100 dBm< -5 dB🔴 Red
<br/>

📂 Project Structure
src/
├── components/
│   ├── analytics/          # Recharts-based RF trend & decay visualizations
│   └── ui/                 # Reusable cyberpunk UI components
├── lib/
│   ├── analytics.ts        # Haversine distance & RF propagation math
│   └── firebase.ts         # Cloud Firestore connector & listener logic
├── App.tsx                 # Intelligence Hub — main application entry point
└── types.ts                # Telemetry & analysis TypeScript interfaces
<br/>

🚦 Getting Started
1. Clone the repository
bashgit clone https://github.com/your-username/lora-sys.git
cd lora-sys
2. Install dependencies
bashnpm install
3. Firebase Setup
Place your Firestore credentials in:
src/lib/firebase-applet-config.json
4. Configure AI API Key
envVITE_OPENROUTER_API_KEY=your_api_key_here
5. Run Development Server
bashnpm run dev
6. Flash Firmware
Open Arduino IDE, install required board packages and libraries, then flash the TX and RX firmware to their respective ESP32 boards.
<br/>

👥 Collaborators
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

<div align="center">
Built with ⚡ for the next generation of IoT Connectivity
<br/>
Show Image
</div>
