🛰️ LORA-SYS | RF Intelligence & Monitoring Platform

Real-Time LoRa Signal Intelligence, Telemetry Analytics & Environmental Correlation

<p align="center">
  <img src="https://img.shields.io/badge/License-MIT-blue?style=for-the-badge" />
  <img src="https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=white" />
  <img src="https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white" />
  <img src="https://img.shields.io/badge/TailwindCSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white" />
  <img src="https://img.shields.io/badge/Firebase-Firestore-FFCA28?style=for-the-badge&logo=firebase&logoColor=black" />
  <img src="https://img.shields.io/badge/Deployment-Vercel-black?style=for-the-badge&logo=vercel" />
</p><p align="center">
  <b>Turning Invisible RF Signals into Visible Intelligence.</b>
</p><p align="center">
  🌐 <a href="https://lora-sys.vercel.app/"><b>Explore Live Platform</b></a>
  &nbsp; | &nbsp;
  💻 <a href="https://github.com/arnav-rath11/Lora-sys"><b>GitHub Repository</b></a>
</p>---

1. Project Overview

LORA-SYS is an IoT-based RF intelligence and monitoring platform designed to monitor LoRa wireless communication, visualize signal behaviour and study its relationship with surrounding environmental conditions.

The system integrates embedded hardware, wireless communication, cloud infrastructure and an interactive web dashboard to create an end-to-end telemetry monitoring ecosystem.

A transmitter node equipped with an ESP32, LoRa module, GPS receiver and environmental sensor collects telemetry and transmits it wirelessly to a receiver gateway.

The gateway processes the received information and synchronizes telemetry with Google Firebase Firestore, where the web dashboard retrieves and visualizes the data.

Telemetry Parameters

Parameter| Description
RSSI| Received Signal Strength Indicator (dBm)
SNR| Signal-to-Noise Ratio (dB)
Temperature| Ambient temperature measurements
Humidity| Relative humidity measurements
GPS| Geographic coordinates of the transmitter

The platform brings together:

- Real-time RF telemetry monitoring.
- Environmental and signal-quality correlation.
- GPS-based transmitter visualization.
- Signal trend analysis and diagnostics.
- AI-assisted signal interpretation.
- Downloadable telemetry reports.

---

2. System Highlights

Module| Functionality
Real-Time Monitoring| Displays incoming RSSI and SNR telemetry.
Environmental Analytics| Visualizes temperature and humidity alongside RF measurements.
GPS Visualization| Displays transmitter coordinates and location information.
RF Analytics| Presents historical signal trends and telemetry patterns.
AI Diagnostics| Uses Llama 3.3 through OpenRouter for assisted signal analysis.
PDF Reporting| Generates downloadable telemetry reports.
CSV Export| Supports external processing and analysis of collected data.
Cloud Integration| Uses Firestore for cloud-based telemetry synchronization.

---

3. System Architecture

The platform follows a distributed IoT architecture consisting of four primary layers.

Layer 1 — Transmitter Node

Responsible for collecting environmental and geographical information and transmitting telemetry.

Components:

- ESP32 microcontroller.
- SX1280 LoRa transceiver.
- DHT22 temperature and humidity sensor.
- NEO-6M GPS module.

Layer 2 — Wireless Communication

The SX1280 establishes the wireless communication link between the transmitter and receiver.

The receiver obtains the transmitted telemetry and extracts the available signal-quality information.

Layer 3 — Receiver Gateway

The receiver-side ESP32 handles incoming wireless packets and forwards the processed telemetry to the cloud infrastructure.

Layer 4 — Cloud & Intelligence Dashboard

Google Firestore stores the telemetry, while the React-based dashboard provides real-time visualization, analytics and reporting.

       TRANSMITTER NODE
  ┌─────────────────────────┐
  │       ESP32             │
  │                         │
  │  DHT22 Environmental    │
  │  NEO-6M GPS             │
  │  SX1280 LoRa TX         │
  └────────────┬────────────┘
               │
               ▼
       WIRELESS RF LINK
               │
               ▼
  ┌─────────────────────────┐
  │    RECEIVER GATEWAY     │
  │                         │
  │  SX1280 LoRa RX         │
  │  ESP32 Controller       │
  └────────────┬────────────┘
               │
               ▼
       GOOGLE FIRESTORE
               │
               ▼
  ┌─────────────────────────┐
  │     LORA-SYS DASHBOARD  │
  │                         │
  │  Live Telemetry         │
  │  RF Analytics           │
  │  GPS Visualization      │
  │  AI Diagnostics         │
  │  Report Generation      │
  └─────────────────────────┘

---

4. Hardware Architecture

Transmitter Node

Component| Model| Function
Microcontroller| ESP32| Sensor acquisition and transmission control
RF Transceiver| SX1280| Wireless LoRa communication
GPS Receiver| NEO-6M| Geographic coordinate acquisition
Environmental Sensor| DHT22| Temperature and humidity measurement

Receiver Gateway

Component| Model| Function
Microcontroller| ESP32| Packet reception and processing
RF Transceiver| SX1280| Wireless telemetry reception

---

5. Technology Stack

Frontend

Technology| Application
React 18| Component-based dashboard
TypeScript| Type-safe application development
Tailwind CSS| Responsive interface styling
Framer Motion| UI animations and transitions
Recharts| Telemetry and RF analytics visualization

Cloud & AI

Technology| Application
Google Firebase Firestore| Cloud telemetry database
OpenRouter| AI model integration
Llama 3.3 70B| AI-assisted signal diagnostics
jsPDF| PDF report generation
jspdf-autotable| Structured report tables

Embedded Development

Technology| Application
Arduino IDE| Firmware development
ESP32 Arduino Core| Microcontroller support
SX1280 Library| RF communication interface
TinyGPS++| GPS data parsing
DHT Sensor Library| Environmental data acquisition

---

6. Signal Quality Analysis

LORA-SYS uses RSSI and SNR as primary indicators for understanding received wireless signal conditions.

RSSI — Received Signal Strength Indicator

Measures the received signal power, expressed in dBm.

A less negative RSSI generally indicates a stronger received signal.

SNR — Signal-to-Noise Ratio

Represents the relationship between received signal power and background noise, expressed in dB.

Higher SNR generally indicates better signal quality.

Signal Quality Index

The dashboard uses configurable signal-quality categories to simplify the interpretation of RF telemetry.

Status| RSSI| SNR
🟢 Optimal| Above -70 dBm| Above 5 dB
🔵 Stable| -70 to -85 dBm| 0 to 5 dB
🟡 Moderate| -85 to -100 dBm| -5 to 0 dB
🔴 Critical| Below -100 dBm| Below -5 dB

These are application-level classification thresholds, not universal LoRa performance standards.

---

7. Data Processing Pipeline

The complete telemetry pipeline follows this sequence:

1. Data Acquisition: DHT22 and NEO-6M collect environmental and GPS information.
2. Embedded Processing: ESP32 processes the acquired telemetry.
3. RF Transmission: SX1280 transmits the telemetry over the wireless link.
4. Signal Reception: Receiver gateway obtains the wireless packets and signal measurements.
5. Cloud Synchronization: Processed telemetry is forwarded to Firestore.
6. Dashboard Visualization: React retrieves and presents the available telemetry.
7. Intelligence & Reporting: Analytics, AI-assisted diagnostics and downloadable reports provide additional insights.

---

8. Repository Structure

Lora-sys/
│
├── src/
│   ├── components/
│   │   ├── analytics/
│   │   │   └── RF visualization components
│   │   │
│   │   └── ui/
│   │       └── Reusable interface components
│   │
│   ├── lib/
│   │   ├── analytics.ts
│   │   └── firebase.ts
│   │
│   ├── App.tsx
│   ├── types.ts
│   └── main.tsx
│
├── public/
├── package.json
├── tsconfig.json
└── README.md

The structure above represents the documented application organization; additional firmware directories can be included if firmware source is maintained in this repository.

---

9. Getting Started

Prerequisites

- Node.js and npm.
- Git.
- Firebase project with Firestore configured.
- OpenRouter API access for AI diagnostics.
- Arduino IDE for embedded firmware development.

Step 1 — Clone Repository

git clone https://github.com/arnav-rath11/Lora-sys.git
cd Lora-sys

Step 2 — Install Dependencies

npm install

Step 3 — Configure Firebase

Configure the Firebase project credentials using the application's expected configuration structure.

Ensure that credentials and private configuration files are not committed to the public repository.

Step 4 — Configure AI Integration

Configure the OpenRouter integration through a secure server-side environment.

Avoid exposing private API keys through publicly accessible frontend environment variables.

Step 5 — Start Development Server

npm run dev

Open the local development URL provided by Vite.

Step 6 — Configure Embedded Hardware

1. Open Arduino IDE.
2. Install the ESP32 board package.
3. Install the required sensor, GPS and SX1280 libraries.
4. Configure the transmitter firmware.
5. Configure the receiver gateway firmware.
6. Connect the hardware and verify telemetry transmission.

---

10. Future Development

The platform provides a foundation for further development in RF monitoring and intelligent IoT communication.

Potential enhancements include:

- Multi-node wireless monitoring.
- Predictive RF signal degradation analysis.
- Machine-learning-based propagation modelling.
- Terrain-aware signal visualization.
- Extended environmental correlation analysis.
- Mobile application integration.
- Advanced gateway monitoring and diagnostics.

---

11. Contributors

<p align="center">
  <a href="https://github.com/arnav-rath11">
    <img src="https://github.com/arnav-rath11.png" width="90" alt="Arnav Rath"/>
    <br/><b>Arnav Rath</b>
  </a>
  &nbsp;&nbsp;&nbsp;
  <a href="https://github.com/akshatkarwa1">
    <img src="https://github.com/akshatkarwa1.png" width="90" alt="Akshat Karwa"/>
    <br/><b>Akshat Karwa</b>
  </a>
  &nbsp;&nbsp;&nbsp;
  <a href="https://github.com/Pxlanq">
    <img src="https://github.com/Pxlanq.png" width="90" alt="Pxlanq"/>
    <br/><b>Pxlanq</b>
  </a>
</p>---

12. Live Deployment

<p align="center">
  <a href="https://lora-sys.vercel.app/">
    <img src="https://img.shields.io/badge/OPEN%20LIVE%20PLATFORM-LORA--SYS-00CED1?style=for-the-badge&logo=vercel&logoColor=white" />
  </a>
</p><p align="center">
  <b>Built at the intersection of Embedded Systems, RF Engineering, IoT and Cloud Intelligence.</b>
</p>---

<p align="center">
  ⭐ If you find this project interesting, consider starring the repository!
</p>