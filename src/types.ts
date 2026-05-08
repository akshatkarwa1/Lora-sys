
import { Timestamp } from 'firebase/firestore';

export interface TelemetryData {
  nodeId: string;
  rssi: number;
  snr: number;
  temperature: number;
  humidity: number;
  latitude: number;
  longitude: number;
  packetsSent: number;
  packetsReceived: number;
  timestamp: string; // ISO string
  createdAt?: any; // Firestore serverTimestamp
}

export type SignalLevel = 'STRONG' | 'MEDIUM' | 'WEAK' | 'CRITICAL';
export type QualityLevel = 'EXCELLENT' | 'STABLE' | 'MODERATE' | 'UNSTABLE';
export type ReliabilityLevel = 'EXCELLENT' | 'STABLE' | 'MODERATE' | 'UNSTABLE';

export interface AnalysisResults {
  signalLevel: SignalLevel;
  qualityLevel: QualityLevel;
  pathLoss: number;
  expectedPathLoss: number;
  packetLoss: number;
  reliability: number;
  reliabilityLevel: ReliabilityLevel;
  decision: string;
  interferenceWarning: boolean;
  isWeakSignal: boolean;
  distance: number; // km from gateway
}

export interface Alert {
  id: string;
  type: 'info' | 'warning' | 'danger' | 'success';
  title: string;
  message: string;
  timestamp: number;
  expire?: number;
}
