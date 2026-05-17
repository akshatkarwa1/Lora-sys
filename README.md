# LORA-SYS Intelligence Station 🛰️

**LORA-SYS** is a futuristic, real-time IoT intelligence dashboard designed for monitoring, mapping, and analyzing LoRaWAN network telemetry. It provides RF engineers and network operators with a high-fidelity interface to visualize signal propagation and environmental impacts on long-range communication.

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react)
![Tailwind](https://img.shields.io/badge/Tailwind-CSS-38B2AC?logo=tailwind-css)
![Firebase](https://img.shields.io/badge/Cloud-Firestore-FFCA28?logo=firebase)

---

## 🚀 Key Features

### 1. Real-Time Telemetry Stream
*   **Live Monitoring**: Sub-second updates for critical RF metrics including **RSSI** (Signal Strength) and **SNR** (Signal-to-Noise Ratio).
*   **Environmental Context**: Correlates signal data with humidity and temperature to detect atmospheric fading patterns.

### 2. Intelligent Signal Heatmap
*   **Node-to-Gateway Mapping**: Visualizes the active link between the Transmitter (Node_TX) and the Receiver (Gateway_RX).
*   **Dynamic Propagation Blobs**: Uses radial gradients to represent signal coverage density and quality (Cyan = Optimal, Lavender = Stable, Amber = Moderate, Red = Poor).
*   **Radar Scanning Effects**: Built with advanced `framer-motion` animations to signify live data acquisition.

### 3. AI-Powered Link Analysis
*   **Llama 3.3 Integration**: Leverages the Llama 3.3 70B model to perform deep-packet inspection of signal quality.
*   **Actionable Insights**: Automatically identifies root causes such as Fresnel zone obstruction, EMI interference, or antenna polarization issues.

### 4. Data Export & Governance
*   **Intelligence Reports (PDF)**: Generates professional post-session summaries.
*   **Data Archiving (CSV)**: Raw telemetry export for external mapping or spreadsheets.

---

## 🛠️ Technical Architecture

### Frontend
- **Framework**: React 18+ with TypeScript
- **State Management**: React Hooks + Firestore Real-time Listeners
- **Animations**: `motion` (Framer Motion)
- **Visualizations**: `recharts` for RF decay and humidity correlation graphs.
- **Styling**: Tailwind CSS with custom "Cyber-Grid" theme.

### Backend & AI
- **Database**: Google Cloud Firestore (Serverless NoSQL)
- **AI Core**: Llama 3.3 70B (Instruct) via OpenRouter/Proxy
- **PDF Generation**: `jspdf` & `jspdf-autotable`

---

## 📂 Project Structure

```text
src/
├── components/
│   ├── analytics/      # Recharts-based RF trends
│   └── ui/             # Reusable cyberpunk components
├── lib/
│   ├── analytics.ts    # Haversine distance & RF math
│   └── firebase.ts     # Cloud connector logic
├── App.tsx             # Intelligence Hub (Main Entry)
└── types.ts            # Telemetry & Analysis interfaces
```

---

## 🚦 Getting Started

1.  **Firebase Setup**: 
    - Copy `firebase-applet-config.example.json` to `firebase-applet-config.json` in the root directory.
    - Fill in your actual Firestore credentials. This file is gitignored to protect your API keys.
2.  **API Keys**: Configure your LLM API secret in the environment variables (e.g., via `.env`).
3.  **Run Development**:
    ```bash
    npm run dev
    ```

## 📡 Signal Quality Index (SQI)

| Logic | RSSI Range | SNR Range | Status |
| :--- | :--- | :--- | :--- |
| **Optimal** | > -70 dBm | > 5 dB | Cyan |
| **Stable** | -70 to -85 dBm | 0 to 5 dB | Lavender |
| **Moderate** | -85 to -100 dBm | -5 to 0 dB | Amber |
| **Critical** | < -100 dBm | < -5 dB | Red |

---

Developed with ⚡ for the next generation of IoT Connectivity.
