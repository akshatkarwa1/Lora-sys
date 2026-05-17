import React, { useEffect, useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  MapPin, Thermometer, Wifi, Activity, AlertTriangle, 
  BrainCircuit, ShieldCheck, Zap, WifiOff, RefreshCcw, 
  Radar, Fingerprint, Layers, Download, FileText, FileSpreadsheet,
  Trash2, Maximize2, Minimize2, Smartphone, Volume2, VolumeX
} from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { db, handleFirestoreError } from './lib/firebase';
import { collection, onSnapshot, query, limit, orderBy, addDoc, serverTimestamp, setDoc, doc } from 'firebase/firestore';
import { TelemetryData, AnalysisResults, Alert } from './types';
import { analyzeSignal } from './lib/analytics';
import { SignalMetric, ReliabilityRing } from './components/analytics/SignalGauges';
import { RFCharts } from './components/analytics/RFCharts';
import { DecisionEnginePanel, AlertsHistory } from './components/analytics/AppPanels';

export default function App() {
  const [nodeData, setNodeData] = useState<TelemetryData | null>(null);
  const [history, setHistory] = useState<TelemetryData[]>([]);
  const [isInjecting, setIsInjecting] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState<string>('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isPortrait, setIsPortrait] = useState(false);
  const [selectedIssues, setSelectedIssues] = useState<string[]>([]);
  const [mapType, setMapType] = useState<'radar' | 'satellite' | 'terrain'>('radar');
  const [heatIntensity, setHeatIntensity] = useState(1);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isBriefingMode, setIsBriefingMode] = useState(false);

  useEffect(() => {
    return () => {
      window.speechSynthesis.cancel();
    };
  }, []);

  const toggleTTS = () => {
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    } else if (aiAnalysis) {
      const utterance = new SpeechSynthesisUtterance(aiAnalysis);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);
      setIsSpeaking(true);
      window.speechSynthesis.speak(utterance);
    }
  };

  useEffect(() => {
    window.speechSynthesis.cancel();
    setIsSpeaking(false);
    
    // Manual toggle briefing mode: only speak regular insights, not errors
    const isErrorMessage = aiAnalysis.includes('offline') || aiAnalysis.includes('Check your API') || aiAnalysis.includes('AI Error');
    if (isBriefingMode && aiAnalysis && !isErrorMessage && aiAnalysis !== 'No insight available.') {
      const utterance = new SpeechSynthesisUtterance(aiAnalysis);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);
      setIsSpeaking(true);
      window.speechSynthesis.speak(utterance);
    }
  }, [isBriefingMode]);

  useEffect(() => {
    const handleResize = () => {
      setIsPortrait(window.innerHeight > window.innerWidth);
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Sync with body overflow when fullscreen
  useEffect(() => {
    if (isFullscreen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => { document.body.style.overflow = 'unset'; };
  }, [isFullscreen]);

  const analysis = useMemo(() => {
    if (!nodeData) return null;
    return analyzeSignal(nodeData);
  }, [nodeData]);

  // Alert generation logic
  useEffect(() => {
    if (!analysis) return;
    
    if (analysis.isWeakSignal) {
      const newAlert: Alert = {
        id: `alert-${Date.now()}`,
        type: 'danger',
        title: 'WEAK SIGNAL DETECTED',
        message: analysis.reliability < 70 ? 'Communication Stability Reduced' : 'RSSI Critical Drop',
        timestamp: Date.now()
      };
      setAlerts(prev => [...prev.slice(-19), newAlert]);
    } else if (analysis.interferenceWarning) {
      const newAlert: Alert = {
        id: `alert-${Date.now()}`,
        type: 'warning',
        title: 'INTERFERENCE DETECTED',
        message: 'High path loss variance observed',
        timestamp: Date.now()
      };
      setAlerts(prev => [...prev.slice(-19), newAlert]);
    }
  }, [analysis]);

  const runAiAnalysis = async () => {
    if (!nodeData) return;
    
    setIsAnalyzing(true);
    
    // Calculate trends from history
    const recentHistory = history.slice(0, 10);
    const avgRssi = recentHistory.reduce((acc, d) => acc + d.rssi, 0) / (recentHistory.length || 1);
    const avgSnr = recentHistory.reduce((acc, d) => acc + d.snr, 0) / (recentHistory.length || 1);
    const rssiTrend = nodeData.rssi > avgRssi ? 'improving' : 'degrading';
    const snrTrend = nodeData.snr > avgSnr ? 'improving' : 'degrading';
    const rssiDiff = (nodeData.rssi - avgRssi).toFixed(1);
    
    const issuesText = selectedIssues.length > 0 
      ? `User-identified potential issues: ${selectedIssues.join(', ')}`
      : 'No specific issues pre-selected by user.';

    const prompt = `
      Analyze this LoRa RF telemetry data for potential issues and optimization:
      - Current Signal: RSSI ${nodeData.rssi} dBm, SNR ${nodeData.snr} dB
      - Historical Trend (last 10 samples): RSSI is ${rssiTrend} (${rssiDiff} dB vs avg), SNR is ${snrTrend}.
      - Network: Reliability ${(nodeData.packetsReceived/nodeData.packetsSent*100).toFixed(1)}% (${nodeData.packetsReceived}/${nodeData.packetsSent} packets), Reliability Level: ${analysis?.reliabilityLevel || 'Unknown'}
      - Environment: Temp ${nodeData.temperature}°C, Humidity ${nodeData.humidity}%, Heat Index Risk: ${nodeData.humidity > 80 ? 'High' : 'Normal'}
      - Context: Dist ${analysis?.distance?.toFixed(3) || '--'} KM, Path Loss: ${analysis?.pathLoss.toFixed(1)} dB (Expected FSPL: ${analysis?.expectedPathLoss.toFixed(1)} dB)
      - ${issuesText}
      
      Provide a deep technical analysis covering:
      1. Signal Health Classification & Trend Analysis.
      2. Potential causes for any interference or weak signal, referencing the historical trend if relevant.
      3. Specific optimization strategies (e.g., SF/BW tuning, antenna alignment).
      
      Maintain a professional, expert LoRa engineer tone. Keep it under 250 words.
    `;

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt })
      });
      const data = await response.json();
      
      if (!response.ok) {
        setAiAnalysis(data.error || "Intelligent decision engine offline. Check your API credentials in settings.");
      } else {
        const result = data.analysis || 'No insight available.';
        setAiAnalysis(result);
        
        // Briefing Mode check
        if (isBriefingMode && result && result !== 'No insight available.') {
          window.speechSynthesis.cancel();
          const utterance = new SpeechSynthesisUtterance(result);
          utterance.onend = () => setIsSpeaking(false);
          utterance.onerror = () => setIsSpeaking(false);
          setIsSpeaking(true);
          window.speechSynthesis.speak(utterance);
        }
      }
    } catch (error) {
      console.error("AI Analysis failed:", error);
      setAiAnalysis("Intelligent decision engine offline. Check your API credentials in settings.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const injectDummyData = async () => {
    setIsInjecting(true);
    const parentPath = 'nodes1/node1';
    const dataPath = `${parentPath}/data`;
    try {
      if (!db) {
        setAlerts(prev => [...prev.slice(-19), {
          id: `alert-err-${Date.now()}`,
          type: 'danger',
          title: 'DATABASE OFFLINE',
          message: 'Firebase is not connected (Missing API Key).',
          timestamp: Date.now()
        }]);
        setIsInjecting(false);
        return;
      }
      console.log("Attempting to inject data to:", dataPath);
      
      // Calculate new position based on last point to ensure ~100m shift (0.0009 degrees)
      const lastPoint = history[0] || { latitude: 12.9716, longitude: 77.5946 };
      const step = 0.0009; // approx 100m
      
      const dummy = {
        nodeId: 'node1',
        rssi: -Math.floor(Math.random() * 40 + 70), // -70 to -110
        snr: parseFloat((Math.random() * 10).toFixed(2)),
        temperature: parseFloat((20 + Math.random() * 10).toFixed(1)),
        humidity: Math.floor(40 + Math.random() * 30),
        latitude: lastPoint.latitude + (Math.random() > 0.5 ? step : -step),
        longitude: lastPoint.longitude + (Math.random() > 0.5 ? step : -step),
        packetsSent: Math.floor(Math.random() * 1000),
        packetsReceived: Math.floor(Math.random() * 950),
        timestamp: new Date().toISOString(),
        createdAt: serverTimestamp()
      };

      // 1. Ensure the parent node document exists in the console (non-blocking)
      setDoc(doc(db, 'nodes1', 'node1'), { 
        lastSeen: serverTimestamp(),
        status: 'online'
      }, { merge: true }).catch(err => console.log('node update:', err));

      // 2. Add the telemetry point
      if (!db) {
        throw new Error("Firebase database is not connected. API key might be missing.");
      }
      
      const docRef = doc(collection(db, dataPath));
      setDoc(docRef, dummy).catch(error => {
        console.error("Injection error detail:", error);
        const errMsg = error instanceof Error ? error.message : String(error);
        setAlerts(prev => [...prev.slice(-19), {
            id: `alert-fail-${Date.now()}`,
            type: 'danger',
            title: 'INJECTION FAILED',
            message: errMsg,
            timestamp: Date.now()
        }]);
      });

      console.log("Injection initiated! Doc ID:", docRef.id);
      
      const newAlert: Alert = {
        id: `alert-success-${Date.now()}`,
        type: 'info',
        title: 'DATA INJECTED',
        message: `Success! Sent to ${dataPath} [${docRef.id.slice(0, 6)}]`,
        timestamp: Date.now()
      };
      setAlerts(prev => [...prev.slice(-19), newAlert]);
    } catch (error) {
      console.error("Setup error detail:", error);
      const errMsg = error instanceof Error ? error.message : String(error);
      setAlerts(prev => [...prev.slice(-19), {
          id: `alert-fail-${Date.now()}`,
          type: 'danger',
          title: 'INJECTION FAILED',
          message: errMsg,
          timestamp: Date.now()
      }]);
    } finally {
      setIsInjecting(false);
    }
  };

  const exportToCSV = () => {
    if (history.length === 0) return;
    const headers = ['Timestamp', 'RSSI (dBm)', 'SNR (dB)', 'Temp (C)', 'Humidity (%)', 'Lat', 'Lon', 'Pkts Sent', 'Pkts Recv'];
    const rows = history.map(d => [
      new Date(d.timestamp).toISOString(),
      d.rssi,
      d.snr,
      d.temperature,
      d.humidity,
      d.latitude,
      d.longitude,
      d.packetsSent,
      d.packetsReceived
    ]);

    const csvContent = [headers, ...rows].map(e => e.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `lora_sys_report_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportToPDF = () => {
    if (history.length === 0) return;
    const doc = new jsPDF();
    
    // Header
    doc.setFillColor(10, 10, 15);
    doc.rect(0, 0, 210, 40, 'F');
    doc.setTextColor(0, 245, 212); // Neon Cyan
    doc.setFontSize(22);
    doc.text("LORA-SYS INTELLIGENCE REPORT", 14, 25);
    
    doc.setTextColor(100, 100, 100);
    doc.setFontSize(10);
    doc.text(`GENERATED: ${new Date().toLocaleString()}`, 14, 34);
    
    // Stats Summary
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(14);
    doc.text("Session Metadata Summary", 14, 50);
    
    const avgRssi = (history.reduce((acc, d) => acc + d.rssi, 0) / history.length).toFixed(1);
    const avgSnr = (history.reduce((acc, d) => acc + d.snr, 0) / history.length).toFixed(1);
    
    doc.setFontSize(10);
    doc.text(`Total Samples: ${history.length}`, 14, 60);
    doc.text(`Avg Signal (RSSI): ${avgRssi} dBm`, 14, 66);
    doc.text(`Avg Quality (SNR): ${avgSnr} dB`, 14, 72);

    // Table
    autoTable(doc, {
      startY: 85,
      head: [['Timestamp', 'RSSI', 'SNR', 'Temp', 'Status']],
      body: history.map(d => [
        new Date(d.timestamp).toLocaleTimeString(),
        `${d.rssi} dBm`,
        `${d.snr} dB`,
        `${d.temperature} C`,
        d.rssi > -90 ? 'STABLE' : 'CRITICAL'
      ]),
      headStyles: { fillColor: [15, 23, 42] },
      alternateRowStyles: { fillColor: [245, 245, 245] },
    });

    doc.save(`lora_sys_analysis_${Date.now()}.pdf`);
  };

  const clearHistory = () => {
    setHistory([]);
    setNodeData(null);
    setAlerts([]);
    setAiAnalysis('');
  };

  useEffect(() => {
    if (!db) return;
    const path = 'nodes1/node1/data';
    // Latest point for top status
    const qLatest = query(collection(db, path), orderBy('timestamp', 'desc'), limit(1));
    const unsubscribeLatest = onSnapshot(qLatest, (snapshot) => {
      if (!snapshot.empty) {
        setNodeData(snapshot.docs[0].data());
      }
    }, (error) => {
      handleFirestoreError(error, 'get' as any, path);
    });

    // History for heatmap (last 50 points)
    const qHistory = query(collection(db, path), orderBy('timestamp', 'desc'), limit(50));
    const unsubscribeHistory = onSnapshot(qHistory, (snapshot) => {
      setHistory(snapshot.docs.map(doc => doc.data()));
    }, (error) => {
      handleFirestoreError(error, 'list' as any, path);
    });

    return () => {
      unsubscribeLatest();
      unsubscribeHistory();
    };
  }, []);

  return (
    <div className="min-h-screen w-full p-4 flex flex-col gap-4 bg-[#0a0a0f]">
      <header className="flex flex-col md:flex-row items-start md:items-center justify-between px-2 gap-4">
        <div className='flex flex-col'>
            <div className="flex items-center gap-3">
              <Radar className="text-neon-cyan animate-spin-slow" size={24} />
              <h1 className='text-2xl font-black tracking-tighter gradient-text uppercase italic'>LORA-SYS</h1>
            </div>
            <div className='flex items-center gap-2 text-[10px] font-mono opacity-60 uppercase tracking-widest mt-1'>
                <span className={`w-2 h-2 rounded-full ${analysis?.decision.includes('Optimal') ? 'bg-neon-cyan' : 'bg-electric-amber'} animate-pulse`}></span>
                {analysis?.decision || 'Initializing Engine...'}
            </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button 
            onClick={exportToCSV}
            className="flex items-center gap-2 bg-white/5 border border-white/10 px-3 py-2 rounded-xl text-[10px] font-mono uppercase tracking-wider hover:bg-neon-cyan/10 hover:border-neon-cyan/30 transition-all text-white/40 hover:text-neon-cyan group"
            title="Export CSV"
          >
            <FileSpreadsheet size={14} className="group-hover:scale-110 transition-transform" />
            <span>Data.csv</span>
          </button>
          <button 
            onClick={exportToPDF}
            className="flex items-center gap-2 bg-soft-lavender/5 border border-soft-lavender/10 px-3 py-2 rounded-xl text-[10px] font-mono uppercase tracking-wider hover:bg-soft-lavender/20 hover:border-soft-lavender/40 transition-all text-soft-lavender/60 hover:text-soft-lavender group"
            title="Download Report"
          >
            <FileText size={14} className="group-hover:scale-110 transition-transform" />
            <span>Report.pdf</span>
          </button>
          <button 
            onClick={clearHistory}
            className="flex items-center gap-2 bg-white/5 border border-white/10 px-3 py-2 rounded-xl text-[10px] font-mono uppercase tracking-wider hover:bg-neon-red/10 hover:border-neon-red/30 transition-all text-white/40 hover:text-neon-red group"
            title="Clear Current View"
          >
            <Trash2 size={14} className="group-hover:scale-110 transition-transform" />
            <span>Clear</span>
          </button>
          <button 
            onClick={injectDummyData}
            disabled={isInjecting}
            className="group relative overflow-hidden bg-space-purple/40 border border-soft-lavender/30 px-4 py-2 rounded-xl text-[10px] font-bold uppercase tracking-wider hover:bg-neon-cyan/20 transition-all disabled:opacity-50"
          >
            <div className="relative z-10 flex items-center gap-2">
              <RefreshCcw size={12} className={isInjecting ? 'animate-spin' : 'group-hover:rotate-180 transition-transform duration-500'} />
              {isInjecting ? 'STARTING...' : 'START'}
            </div>
            <div className="absolute inset-0 bg-gradient-to-r from-neon-cyan/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
          </button>
        </div>
      </header>

      <main className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:flex-1 lg:overflow-hidden">
        {/* Left Column: Signal Analysis Engine */}
        <div className="lg:col-span-3 flex flex-col gap-4 overflow-y-auto custom-scrollbar">
          <DashboardCard title="RSSI ANALYSIS ENGINE" icon={<Wifi size={14} className="text-neon-cyan" />}>
            <SignalMetric 
              label="Signal Strength" 
              value={nodeData?.rssi ?? -120} 
              unit="dBm" 
              level={analysis?.signalLevel || 'WEAK'} 
              min={-120} 
              max={-40} 
            />
          </DashboardCard>

          <DashboardCard title="SNR ANALYSIS ENGINE" icon={<Activity size={14} className="text-soft-lavender" />}>
            <SignalMetric 
              label="Communication Quality" 
              value={nodeData?.snr ?? -20} 
              unit="dB" 
              level={analysis?.qualityLevel || 'UNSTABLE'} 
              min={-20} 
              max={15} 
            />
          </DashboardCard>

          <DashboardCard title="PATH LOSS EVALUATOR" icon={<Fingerprint size={14} className="text-electric-amber" />}>
            <div className="flex flex-col gap-3">
              <div className="flex justify-between items-end">
                <div className="flex flex-col">
                  <span className="text-[20px] font-mono font-bold text-electric-amber">{analysis?.pathLoss?.toFixed(1) ?? '--'}</span>
                  <span className="text-[8px] uppercase opacity-40">Actual Attenuation (dB)</span>
                </div>
                <div className="text-right">
                  <span className="text-xs font-mono text-white/60">{analysis?.expectedPathLoss?.toFixed(1) ?? '--'}</span>
                  <span className="text-[8px] uppercase opacity-40 block">Expected FSPL (dB)</span>
                </div>
              </div>
              <div className="h-1 bg-white/5 rounded-full overflow-hidden">
                <motion.div 
                  className="h-full bg-electric-amber"
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min((analysis?.pathLoss || 0) / 1.5, 100)}%` }}
                />
              </div>
              <div className="text-[9px] font-mono text-center">
                DIST: <span className="text-neon-cyan">{analysis?.distance?.toFixed(3) ?? '0.000'} KM</span>
              </div>
            </div>
          </DashboardCard>

          <DashboardCard title="NETWORK RELIABILITY" icon={<ShieldCheck size={14} className="text-neon-cyan" />}>
            <div className="flex justify-around items-center">
              <ReliabilityRing value={analysis?.reliability ?? 0} level={analysis?.reliabilityLevel || 'UNSTABLE'} />
              <div className="flex flex-col gap-2">
                <div className="text-center">
                  <div className="text-lg font-bold font-mono text-neon-cyan">{nodeData?.packetsReceived ?? 0}</div>
                  <div className="text-[8px] uppercase opacity-40">Recv</div>
                </div>
                <div className="text-center">
                  <div className="text-lg font-bold font-mono text-white/50">{nodeData?.packetsSent ?? 0}</div>
                  <div className="text-[8px] uppercase opacity-40">Sent</div>
                </div>
              </div>
            </div>
          </DashboardCard>
        </div>

        {/* Center: Intelligence Heatmap & Stats */}
        <div className="lg:col-span-6 flex flex-col gap-4 min-h-[500px] lg:min-h-0">
          <div className={isFullscreen 
            ? "fixed inset-0 z-[100] bg-[#050510] flex flex-col items-stretch overflow-hidden" 
            : "flex-1 min-h-[300px] sm:min-h-[400px] glass rounded-3xl relative overflow-hidden flex flex-col items-stretch border-neon-cyan/20"
          }>
            {isFullscreen && isPortrait && (
              <div className="absolute inset-0 z-[110] bg-black/90 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center">
                <Smartphone className="w-12 h-12 text-neon-cyan animate-pulse mb-4 rotate-90" />
                <h2 className="text-xl font-bold text-white mb-2 tracking-wide uppercase">Rotate Device</h2>
                <p className="text-white/60 font-mono text-sm max-w-[250px] leading-relaxed">
                  Please tilt your device to landscape mode for the best fullscreen telemetry view.
                </p>
                <button 
                  onClick={() => setIsFullscreen(false)}
                  className="mt-8 px-6 py-2 border border-white/20 rounded-lg text-white/80 uppercase font-mono text-xs tracking-widest hover:bg-white/10"
                >
                  Exit Fullscreen
                </button>
              </div>
            )}
            <div className='absolute top-4 left-4 z-20 flex flex-col gap-2'>
              <div className='flex gap-2'>
                <div className='px-3 py-1 bg-black/80 rounded-full text-[10px] uppercase font-bold tracking-widest border border-white/10 flex items-center gap-2'>
                  <Layers size={12} className="text-neon-cyan" />
                  Tactical RF Grid v2.4
                </div>
                <div className='px-3 py-1 bg-neon-cyan/20 text-neon-cyan rounded-full text-[10px] uppercase font-bold tracking-widest border border-neon-cyan/30 animate-pulse'>
                  Live Coverage Mapping
                </div>
              </div>
              {analysis?.isWeakSignal && (
                 <motion.div 
                  initial={{ x: -20, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  className='px-3 py-1 bg-neon-red/20 text-neon-red rounded-full text-[10px] uppercase font-bold tracking-widest border border-neon-red/30'
                 >
                   Critical Zone Detection
                 </motion.div>
              )}
            </div>
            
            <div className="flex-1 relative bg-[#050508]">
              {/* Scanline Effect */}
              <div className="absolute inset-0 pointer-events-none z-10 opacity-5 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%),linear-gradient(90deg,rgba(255,0,0,0.06),rgba(0,255,0,0.02),rgba(0,0,255,0.06))] bg-[length:100%_2px,3px_100%]"></div>
              
              <div className="absolute inset-0 opacity-10" style={{ backgroundImage: 'radial-gradient(#1e293b 1px, transparent 1px)', backgroundSize: '40px 40px' }}></div>
              <div className="absolute inset-x-0 top-1/2 h-px bg-white/5"></div>
              <div className="absolute inset-y-0 left-1/2 w-px bg-white/5"></div>

              <SignalHeatmap data={history} mapType={mapType} intensity={heatIntensity} />
              <MapControls 
                mapType={mapType} 
                setMapType={setMapType} 
                intensity={heatIntensity} 
                setIntensity={setHeatIntensity} 
              />

              {/* Crosshair */}
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none opacity-40">
                 <div className="w-12 h-12 border border-neon-cyan/20 rounded-full flex items-center justify-center">
                    <div className="w-6 h-6 border border-neon-cyan/40 rounded-full flex items-center justify-center">
                      <div className="w-0.5 h-0.5 bg-neon-cyan rounded-full"></div>
                    </div>
                 </div>
              </div>
            </div>

            <div className='absolute bottom-4 left-2 right-2 sm:left-4 sm:right-4 glass rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between px-4 sm:px-6 py-3 z-20 border-white/5 gap-3 sm:gap-0'>
                <div className='flex gap-4 sm:gap-8 w-full sm:w-auto justify-between sm:justify-start'>
                  <div className='text-left'>
                      <div className='text-[8px] opacity-40 uppercase font-bold tracking-widest'>Lat-Coord</div>
                      <div className='font-mono text-xs text-neon-cyan'>{nodeData?.latitude?.toFixed(6) ?? '0.000000'}</div>
                  </div>
                  <div className='text-left'>
                      <div className='text-[8px] opacity-40 uppercase font-bold tracking-widest'>Long-Coord</div>
                      <div className='font-mono text-xs text-neon-cyan'>{nodeData?.longitude?.toFixed(6) ?? '0.000000'}</div>
                  </div>
                </div>
                <div className='flex gap-4 sm:gap-6 items-center w-full sm:w-auto justify-between sm:justify-end'>
                  <div className='text-left sm:text-right hidden sm:block'>
                      <div className='text-[8px] opacity-40 uppercase font-bold tracking-widest'>Active Propagation</div>
                      <div className='font-mono text-xs text-soft-lavender'>{history.length} Clusters</div>
                  </div>
                  <div className='text-left sm:text-right'>
                      <div className='text-[8px] opacity-40 uppercase font-bold tracking-widest'>Gtw Node</div>
                      <div className='font-mono text-xs text-electric-amber'>UHF-X1</div>
                  </div>
                  <button
                    onClick={() => setIsFullscreen(!isFullscreen)}
                    className="p-2 ml-2 bg-white/5 hover:bg-white/10 rounded-lg transition-colors border border-white/10 flex items-center justify-center backdrop-blur-md cursor-pointer"
                    title={isFullscreen ? "Minimize View" : "Fullscreen View"}
                  >
                    {isFullscreen ? <Minimize2 size={16} className="text-white opacity-80" /> : <Maximize2 size={16} className="text-white opacity-80" />}
                  </button>
                </div>
            </div>
          </div>
          
          <div className="glass rounded-3xl p-6 border-white/5 overflow-hidden">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-[10px] uppercase font-bold tracking-[0.2em] text-white/60">Correlation Analysis Engine</h3>
              <div className="flex gap-3 text-[10px] font-mono">
                <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-neon-cyan" /> RSSI</span>
                <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-soft-lavender" /> SNR</span>
                <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-electric-amber" /> HUM</span>
              </div>
            </div>
            <RFCharts history={history} />
          </div>
        </div>

        {/* Right Column: AI & Alerts */}
        <div className="lg:col-span-3 flex flex-col gap-4 overflow-y-auto custom-scrollbar">
          {analysis && <DecisionEnginePanel analysis={analysis} />}

          <DashboardCard title="AI SIGNAL INTERPRETER" icon={<BrainCircuit size={14} className="text-neon-cyan" />}>
            <div className="flex items-center justify-between mb-4 px-1">
              <div className="flex flex-wrap gap-1.5">
                {['Fresnel Zone', 'EMI/RFI', 'Multipath', 'Weather', 'Hardware'].map(issue => (
                  <button
                    key={issue}
                    onClick={() => setSelectedIssues(prev => 
                      prev.includes(issue) ? prev.filter(i => i !== issue) : [...prev, issue]
                    )}
                    className={`px-2 py-1 rounded-md text-[8px] font-bold uppercase tracking-tighter transition-all border ${
                      selectedIssues.includes(issue)
                        ? 'bg-neon-cyan/20 border-neon-cyan text-neon-cyan'
                        : 'bg-white/5 border-white/10 text-white/40 hover:border-white/20'
                    }`}
                  >
                    {issue}
                  </button>
                ))}
              </div>
              
              <button
                onClick={() => setIsBriefingMode(!isBriefingMode)}
                className={`flex items-center gap-2 px-2 py-1 rounded-lg border transition-all ${
                  isBriefingMode 
                    ? 'bg-neon-cyan/10 border-neon-cyan text-neon-cyan' 
                    : 'bg-white/5 border-white/10 text-white/20 hover:text-white/40'
                }`}
                title="Toggle Briefing Mode (Auto-TTS)"
              >
                <div className={`w-1.5 h-1.5 rounded-full ${isBriefingMode ? 'bg-neon-cyan animate-pulse' : 'bg-white/20'}`} />
                <span className="text-[8px] font-bold uppercase tracking-widest">Briefing</span>
              </button>
            </div>

            {aiAnalysis ? (
              <div className="relative group/ai">
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="text-[11px] font-mono text-neon-cyan bg-neon-cyan/5 p-3 rounded-xl border border-neon-cyan/20 mb-3 leading-relaxed"
                >
                  <div className="absolute top-2 right-2 p-1 opacity-20 group-hover/ai:opacity-100 transition-opacity flex gap-1 items-center">
                    {isSpeaking && (
                      <motion.div 
                        animate={{ scale: [1, 1.2, 1] }} 
                        transition={{ repeat: Infinity, duration: 1 }}
                        className="w-1.5 h-1.5 bg-neon-cyan rounded-full"
                      />
                    )}
                    <button 
                      onClick={toggleTTS}
                      className={`p-1.5 rounded-lg transition-all ${isSpeaking ? 'bg-neon-cyan/20 text-neon-cyan' : 'hover:bg-white/10 text-white/40'}`}
                      title={isSpeaking ? "Stop System Voice" : "Briefing Summary"}
                    >
                      {isSpeaking ? <VolumeX size={12} /> : <Volume2 size={12} />}
                    </button>
                    <BrainCircuit size={10} className="ml-1" />
                  </div>
                  "{aiAnalysis}"
                </motion.div>
              </div>
            ) : (
              <div className="text-[10px] opacity-40 mb-3 italic text-center py-4 bg-white/5 rounded-xl border border-dashed border-white/10">
                Ready for intelligent signal classification...
              </div>
            )}
            <button 
              onClick={runAiAnalysis}
              disabled={isAnalyzing || !nodeData}
              className="w-full py-3 bg-neon-cyan/10 border border-neon-cyan/30 text-neon-cyan text-[10px] uppercase font-black tracking-[0.2em] rounded-xl hover:bg-neon-cyan/20 active:scale-95 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {isAnalyzing ? (
                <> <RefreshCcw size={12} className="animate-spin" /> Analyzing Waves... </>
              ) : (
                <> <Zap size={12} /> Run Decision AI </>
              )}
            </button>
          </DashboardCard>

          <DashboardCard title="ENVIRONMENTAL IMPACT" icon={<Thermometer size={14} className="text-soft-lavender" />}>
             <div className="grid grid-cols-2 gap-3">
                <div className="bg-white/5 p-3 rounded-xl border border-white/5 flex flex-col items-center">
                  <span className="text-[18px] font-black font-mono text-neon-cyan">{nodeData?.temperature ?? '--'}<span className="text-[10px] font-normal ml-0.5">°C</span></span>
                  <span className="text-[8px] uppercase opacity-40 font-bold mt-1">Temperature</span>
                </div>
                <div className="bg-white/5 p-3 rounded-xl border border-white/5 flex flex-col items-center">
                  <span className="text-[18px] font-black font-mono text-soft-lavender">{nodeData?.humidity ?? '--'}<span className="text-[10px] font-normal ml-0.5">%</span></span>
                  <span className="text-[8px] uppercase opacity-40 font-bold mt-1">Humidity</span>
                </div>
             </div>
             <div className="mt-3 text-[9px] opacity-40 text-center uppercase tracking-tighter">
                Impact Analysis: <span className={nodeData && nodeData.humidity > 80 ? 'text-electric-amber' : 'text-neon-cyan'}>
                  {nodeData && nodeData.humidity > 80 ? 'HIGH ATTENUATION RISK' : 'NORMAL PROPAGATION'}
                </span>
             </div>
          </DashboardCard>

          <div className="flex-1 glass rounded-3xl p-5 flex flex-col overflow-hidden border-neon-red/10">
            <h3 className="text-[10px] uppercase font-black tracking-[0.2em] opacity-60 mb-4 flex items-center gap-2">
              <AlertTriangle size={14} className="text-neon-red animate-pulse" />
              Intelligence Alerts
            </h3>
            <AlertsHistory alerts={alerts} />
          </div>
        </div>
      </main>

      {/* Connection Status Footer */}
      <footer className="mt-auto flex flex-col md:flex-row items-center justify-between border-t border-white/5 px-4 py-3 bg-black/40 backdrop-blur-md gap-3">
        <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-4 w-full md:w-auto">
          <div className="flex items-center gap-2 w-full justify-center sm:justify-start">
            <div className="relative flex items-center justify-center">
              <div className="w-2 h-2 bg-neon-cyan rounded-full animate-pulse shadow-[0_0_10px_rgba(0,245,212,0.8)]" />
              <div className="absolute w-4 h-4 border border-neon-cyan/50 rounded-full animate-ping" />
            </div>
            <span className="text-[10px] font-black tracking-[0.25em] text-neon-cyan uppercase text-center">LoRa Successfully Connected</span>
          </div>
          <div className="hidden sm:block h-3 w-px bg-white/10" />
          <div className="flex items-center gap-3 text-[9px] font-mono justify-center w-full sm:w-auto">
            <span className="text-white/40 uppercase">Mode:</span>
            <span className="text-neon-cyan">Real-time Stream</span>
          </div>
        </div>

        <div className="flex items-center justify-center gap-4 opacity-40 w-full md:w-auto mt-2 md:mt-0">
           <div className="flex items-center gap-1.5">
             <div className="w-1 h-1 rounded-full bg-neon-cyan"></div>
             <span className="text-[8px] font-mono text-white tracking-widest uppercase truncate">Encryption: AES-128</span>
           </div>
           <div className="text-[8px] font-mono text-white tracking-widest uppercase italic whitespace-nowrap">v2.4.9-Stable</div>
        </div>
      </footer>

      {/* Background Ambience */}
      <div className="fixed inset-0 pointer-events-none -z-10">
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-neon-cyan/5 rounded-full blur-[120px]" />
        <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-space-purple/10 rounded-full blur-[120px]" />
      </div>
    </div>
  );
}

function DashboardCard({ title, icon, children }: { title: string, icon: React.ReactNode, children: React.ReactNode }) {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass rounded-2xl p-4"
    >
      <h3 className="text-[10px] uppercase tracking-widest opacity-50 mb-4 flex items-center gap-2">
        {icon}
        {title}
      </h3>
      {children}
    </motion.div>
  );
}

function MapControls({ 
  mapType, 
  setMapType, 
  intensity, 
  setIntensity 
}: { 
  mapType: 'radar' | 'satellite' | 'terrain', 
  setMapType: (t: 'radar' | 'satellite' | 'terrain') => void,
  intensity: number,
  setIntensity: (i: number) => void
}) {
  return (
    <div className="absolute top-4 right-4 z-30 flex flex-col gap-3">
      <div className="flex gap-1 bg-black/60 p-1 rounded-xl border border-white/10 backdrop-blur-md">
        {(['radar', 'satellite', 'terrain'] as const).map(type => (
          <button
            key={type}
            onClick={() => setMapType(type)}
            className={`px-3 py-1.5 rounded-lg text-[9px] font-bold uppercase tracking-widest transition-all ${
              mapType === type 
                ? 'bg-neon-cyan text-black shadow-[0_0_15px_rgba(0,245,212,0.5)]' 
                : 'text-white/40 hover:text-white/80'
            }`}
          >
            {type}
          </button>
        ))}
      </div>
      
      <div className="bg-black/60 p-3 rounded-xl border border-white/10 backdrop-blur-md flex flex-col gap-2">
        <div className="flex justify-between items-center gap-4">
          <span className="text-[8px] uppercase font-bold tracking-widest text-white/40">Heat Intensity</span>
          <span className="text-[9px] font-mono text-neon-cyan">{Math.round(intensity * 100)}%</span>
        </div>
        <input 
          type="range" 
          min="0.2" 
          max="2" 
          step="0.1" 
          value={intensity} 
          onChange={(e) => setIntensity(parseFloat(e.target.value))}
          className="w-full accent-neon-cyan h-1 bg-white/10 rounded-lg appearance-none cursor-pointer"
        />
      </div>
    </div>
  );
}

const GATEWAY_LAT = 12.9716;
const GATEWAY_LON = 77.5946;

function SignalHeatmap({ data, mapType, intensity }: { data: TelemetryData[], mapType: 'radar' | 'satellite' | 'terrain', intensity: number }) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  if (data.length === 0) return null;

  // Current transmitter position
  const tx = data[0];
  
  // Calculate bounds including Gateway and all data points
  const lats = [...data.map(d => d.latitude), GATEWAY_LAT];
  const lons = [...data.map(d => d.longitude), GATEWAY_LON];
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLon = Math.min(...lons);
  const maxLon = Math.max(...lons);

  // Add padding
  const pad = 0.003;
  const latRange = (maxLat - minLat) || pad;
  const lonRange = (maxLon - minLon) || pad;

  const getPos = (lat: number, lon: number) => {
    const x = ((lon - (minLon - pad/2)) / (lonRange + pad)) * 100;
    const y = 100 - (((lat - (minLat - pad/2)) / (latRange + pad)) * 100);
    return { x, y };
  };

  const getHeatColor = (rssi: number) => {
    if (rssi > -70) return '#00F5D4'; 
    if (rssi > -85) return '#a78bfa'; 
    if (rssi > -100) return '#FF9F1C'; 
    return '#ef4444'; 
  };

  const rxPos = getPos(GATEWAY_LAT, GATEWAY_LON);
  const txPos = getPos(tx.latitude, tx.longitude);

  return (
    <div className="relative w-full h-full group overflow-hidden bg-[#050510]">
      {/* Base Map Layers */}
      <div className="absolute inset-0 transition-opacity duration-1000">
        {mapType === 'satellite' && (
          <div 
            className="absolute inset-0 opacity-40 bg-cover bg-center mix-blend-luminosity grayscale"
            style={{ backgroundImage: 'url(https://images.unsplash.com/photo-1543857778-c4a1a3e0b2eb?auto=format&fit=crop&q=60)' }}
          />
        )}
        {mapType === 'terrain' && (
          <div 
            className="absolute inset-0 opacity-30 bg-cover bg-center mix-blend-overlay"
            style={{ backgroundImage: 'url(https://images.unsplash.com/photo-1504151932400-72d4384f04b3?auto=format&fit=crop&q=60)' }}
          />
        )}
      </div>

      <svg className="w-full h-full absolute inset-0 mix-blend-screen" viewBox="0 0 100 100" preserveAspectRatio="none">
        <defs>
          {data.map((d, i) => (
            <radialGradient key={`grad-${i}`} id={`heat-${i}`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={getHeatColor(d.rssi)} stopOpacity={i === 0 ? 0.6 * intensity : 0.25 * intensity} />
              <stop offset="50%" stopColor={getHeatColor(d.rssi)} stopOpacity={i === 0 ? 0.3 * intensity : 0.1 * intensity} />
              <stop offset="100%" stopColor={getHeatColor(d.rssi)} stopOpacity="0" />
            </radialGradient>
          ))}
          <linearGradient id="scan-line" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#00F5D4" stopOpacity="0" />
            <stop offset="90%" stopColor="#00F5D4" stopOpacity="0.1" />
            <stop offset="100%" stopColor="#00F5D4" stopOpacity="0.8" />
          </linearGradient>
        </defs>
        
        {/* Radar Scanner Background Grid */}
        {mapType === 'radar' && [...Array(20)].map((_, i) => (
          <React.Fragment key={`grid-${i}`}>
            <line x1="0" y1={i * 5} x2="100" y2={i * 5} stroke="#00f5d4" strokeOpacity="0.03" strokeWidth="0.1" />
            <line x1={i * 5} y1="0" x2={i * 5} y2="100" stroke="#00f5d4" strokeOpacity="0.03" strokeWidth="0.1" />
          </React.Fragment>
        ))}

        {/* Heatmap intensity blobs */}
        {data.map((d, i) => {
          const p = getPos(d.latitude, d.longitude);
          const baseRadius = i === 0 ? 18 : 9;
          return (
            <circle 
              key={`blob-${i}`}
              cx={p.x} cy={p.y} r={baseRadius * intensity}
              fill={`url(#heat-${i})`}
              className="pointer-events-none transition-all duration-300"
              style={{ mixBlendMode: 'screen' }}
            />
          );
        })}

        {/* Path tracking lines */}
        {data.length > 1 && (
          <polyline
            points={data.map(d => {
              const p = getPos(d.latitude, d.longitude);
              return `${p.x},${p.y}`;
            }).join(' ')}
            fill="none"
            stroke="#ffffff"
            strokeOpacity="0.15"
            strokeWidth="0.2"
            strokeDasharray="0.5 1"
          />
        )}

        {/* Link Line to Gateway */}
        <motion.line 
          x1={rxPos.x} y1={rxPos.y} x2={txPos.x} y2={txPos.y}
          stroke={getHeatColor(tx.rssi)}
          strokeWidth="0.15"
          strokeDasharray="0.5 0.5"
          opacity="0.6"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1, ease: "linear" }}
        />

        {/* Link Line to Gateway Ping effect */}
        <motion.circle
          cx={rxPos.x} cy={rxPos.y} r="0.5"
          fill={getHeatColor(tx.rssi)}
          animate={{ 
            cx: [rxPos.x, txPos.x], 
            cy: [rxPos.y, txPos.y] 
          }}
          transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
        />

        {/* Historical breadcrumbs */}
        {data.slice(1).map((d, i) => {
          const p = getPos(d.latitude, d.longitude);
          const isHovered = hoveredIndex === i + 1;
          return (
            <g key={`hist-${i}`} 
               onMouseEnter={() => setHoveredIndex(i + 1)}
               onMouseLeave={() => setHoveredIndex(null)}
               className="cursor-crosshair cursor-pointer"
            >
              <circle 
                cx={p.x} cy={p.y} r={isHovered ? "1" : "0.4"} 
                fill={getHeatColor(d.rssi)} 
                opacity={isHovered ? "1" : "0.5"} 
                stroke={isHovered ? "#fff" : "none"}
                strokeWidth="0.1"
              />
              {isHovered && (
                <text x={p.x + 1.5} y={p.y - 1} fontSize="1.8" fill="#fff" opacity="0.8" className="pointer-events-none">
                  RSSI: {d.rssi}
                </text>
              )}
            </g>
          );
        })}

        {/* Receiver (Gateway) Node */}
        <g className="drop-shadow-[0_0_8px_rgba(0,245,212,0.5)]">
          <circle cx={rxPos.x} cy={rxPos.y} r="3" fill="#00f5d4" opacity="0.1" />
          <circle cx={rxPos.x} cy={rxPos.y} r="0.8" fill="#00f5d4" />
          <text x={rxPos.x} y={rxPos.y - 4} fontSize="2.5" fill="#00f5d4" textAnchor="middle" fontWeight="bold" opacity="0.8">GW_ALPHA</text>
        </g>

        {/* Transmitter Node */}
        <g className="drop-shadow-[0_0_12px_rgba(0,245,212,0.8)]">
          <motion.circle
            cx={txPos.x}
            cy={txPos.y}
            r="4"
            stroke={getHeatColor(tx.rssi)}
            strokeWidth="0.3"
            fill="none"
            animate={{ r: [4, 12], opacity: [0.8, 0] }}
            transition={{ repeat: Infinity, duration: 1.5 }}
          />
          <circle cx={txPos.x} cy={txPos.y} r="1.2" fill="#fff" />
          <text x={txPos.x} y={txPos.y + 5} fontSize="2.5" fill="#fff" textAnchor="middle" opacity="0.9" fontWeight="bold">TX_NODE_01</text>
        </g>

        {/* Radar Scanner Sweep */}
        <motion.rect
          x="0" width="100%" height="20"
          fill="url(#scan-line)"
          animate={{ y: [-20, 100] }}
          transition={{ repeat: Infinity, duration: 4, ease: "linear" }}
          style={{ mixBlendMode: 'overlay', opacity: 0.3 }}
          className="pointer-events-none"
        />
      </svg>

      {/* Grid Coordinates (Corner Info) */}
      <div className="absolute bottom-2 left-2 flex flex-col gap-0.5 text-[#00f5d4] opacity-30 text-[8px] font-mono pointer-events-none">
        <div>Lat: {minLat.toFixed(4)} - {maxLat.toFixed(4)}</div>
        <div>Lon: {minLon.toFixed(4)} - {maxLon.toFixed(4)}</div>
      </div>

      {/* Stats Overlay */}
      <div className="absolute top-4 right-4 flex flex-col gap-1 p-2 bg-black/60 rounded-xl border border-white/10 font-mono shadow-2xl backdrop-blur-xl">
        <div className="text-[10px] text-white flex items-center gap-2 font-bold tracking-wider">
          <div className="w-1.5 h-1.5 rounded-full bg-neon-cyan animate-pulse shadow-[0_0_8px_rgba(0,245,212,1)]" />
          LINK QUALITY
        </div>
        <div className="flex items-end gap-1 mt-1">
          <span className="text-xl leading-none font-black" style={{ color: getHeatColor(tx.rssi) }}>{tx.rssi}</span>
          <span className="text-[9px] text-white/50 mb-0.5">dBm</span>
        </div>
        <div className="text-[8px] opacity-40 uppercase tracking-widest mt-1">
          Dist: {Math.round(Math.sqrt(Math.pow(tx.latitude - GATEWAY_LAT, 2) + Math.pow(tx.longitude - GATEWAY_LON, 2)) * 111000)}m
        </div>
      </div>
    </div>
  );
}
