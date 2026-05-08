
import { TelemetryData, AnalysisResults, SignalLevel, QualityLevel, ReliabilityLevel } from '../types';

// Gateway location (e.g., center of some workspace)
const GATEWAY_LAT = 12.9716;
const GATEWAY_LON = 77.5946;
const FREQUENCY_MHZ = 868.0;

export function calculateDistance(lat1: number, lon1: number, lat2: number = GATEWAY_LAT, lon2: number = GATEWAY_LON): number {
  const R = 6371; // km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = 
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
    Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}

export function calculateFSPL(distanceKm: number, frequencyMhz: number = FREQUENCY_MHZ): number {
  if (distanceKm <= 0) return 0;
  // FSPL(dB) = 20log10(d) + 20log10(f) + 32.44
  return 20 * Math.log10(distanceKm) + 20 * Math.log10(frequencyMhz) + 32.44;
}

export function analyzeSignal(data: TelemetryData): AnalysisResults {
  const distance = calculateDistance(data.latitude, data.longitude);
  const expectedPathLoss = calculateFSPL(distance);
  
  // Actually, LoRa path loss is often compared as (Transmitter Power - RSSI)
  // But the formula gives the attenuation.
  // Tx Power is usually ~14dBm. 
  const actualPathLoss = 14 - data.rssi;

  // Signal Level Classification
  let signalLevel: SignalLevel = 'STRONG';
  if (data.rssi <= -70 && data.rssi > -90) signalLevel = 'MEDIUM';
  else if (data.rssi <= -90 && data.rssi > -105) signalLevel = 'WEAK';
  else if (data.rssi <= -105) signalLevel = 'CRITICAL';

  // Quality Level Classification (SNR)
  let qualityLevel: QualityLevel = 'EXCELLENT';
  if (data.snr < 10 && data.snr >= 5) qualityLevel = 'STABLE';
  else if (data.snr < 5 && data.snr >= 0) qualityLevel = 'MODERATE';
  else if (data.snr < 0) qualityLevel = 'UNSTABLE';

  // Reliability (Packet Loss)
  const packetLoss = data.packetsSent > 0 
    ? ((data.packetsSent - data.packetsReceived) / data.packetsSent) * 100 
    : 0;
  
  const reliability = 100 - packetLoss;
  let reliabilityLevel: ReliabilityLevel = 'EXCELLENT';
  if (reliability < 95 && reliability >= 85) reliabilityLevel = 'STABLE';
  else if (reliability < 85 && reliability >= 70) reliabilityLevel = 'MODERATE';
  else if (reliability < 70) reliabilityLevel = 'UNSTABLE';

  // Decision Engine Logic
  let decision = "Optimal Communication State";
  if (signalLevel === 'MEDIUM' || qualityLevel === 'MODERATE') {
    decision = "Moderate Network Stability";
  }
  if (signalLevel === 'WEAK' || signalLevel === 'CRITICAL' || packetLoss > 15 || qualityLevel === 'UNSTABLE') {
    decision = "High Interference / Weak Coverage Zone";
  }

  const isWeakSignal = data.rssi < -90 || data.snr < 3 || packetLoss > 15;
  const interferenceWarning = data.snr < 0 || (actualPathLoss > expectedPathLoss + 20);

  return {
    signalLevel,
    qualityLevel,
    pathLoss: actualPathLoss,
    expectedPathLoss,
    packetLoss,
    reliability,
    reliabilityLevel,
    decision,
    interferenceWarning,
    isWeakSignal,
    distance
  };
}
