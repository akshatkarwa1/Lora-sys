import React, { useEffect, useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  MapPin, Thermometer, Wifi, Activity, AlertTriangle, 
  BrainCircuit, ShieldCheck, Zap, WifiOff, RefreshCcw, 
  Radar, Fingerprint, Layers, Download, FileText, FileSpreadsheet,
  Trash2
} from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { db, handleFirestoreError } from './lib/firebase';
import { collection, onSnapshot, query, limit, orderBy, addDoc, serverTimestamp, setDoc, doc } from 'firebase/firestore';
import { GoogleGenAI } from "@google/genai";
import { TelemetryData, AnalysisResults, Alert } from './types';
import { analyzeSignal } from './lib/analytics';
import { SignalMetric, ReliabilityRing } from './components/analytics/SignalGauges';
import { RFCharts } from './components/analytics/RFCharts';
import { DecisionEnginePanel, AlertsHistory } from './components/analytics/AppPanels';

let ai: GoogleGenAI | null = null;
const OPENROUTER_API_KEY = ((import.meta as any).env?.VITE_OPENROUTER_API_KEY) || (process.env as any).OPENROUTER_API_KEY;

try {
  const apiKey = ((import.meta as any).env?.VITE_GEMINI_API_KEY1) || (process.env as any).GEMINI_API_KEY1 || (process.env as any).GEMINI_API_KEY;
  if (apiKey && apiKey !== "undefined" && apiKey !== "USER_SPECIFIED_GEMINI_KEY" && apiKey !== "MY_GEMINI_API_KEY") {
    ai = new GoogleGenAI({ apiKey });
  }
} catch (e) {
  console.warn("Gemini API initialization failed:", e);
}

export default function App() {
  const [nodeData, setNodeData] = useState<TelemetryData | null>(null);
  const [history, setHistory] = useState<TelemetryData[]>([]);
  const [isInjecting, setIsInjecting] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState<string>('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [alerts, setAlerts] = useState<Alert[]>([]);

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
    const prompt = `
      Analyze this LoRa RF telemetry data for potential issues and optimization:
      - Signal: RSSI ${nodeData.rssi} dBm, SNR ${nodeData.snr} dB
      - Network: Reliability ${(nodeData.packetsReceived/nodeData.packetsSent*100).toFixed(1)}% (${nodeData.packetsReceived}/${nodeData.packetsSent} packets)
      - Environment: Temp ${nodeData.temperature}°C, Humidity ${nodeData.humidity}%
      - Path Loss: ${analysis?.pathLoss.toFixed(1)} dB (Expected FSPL: ${analysis?.expectedPathLoss.toFixed(1)} dB)
      
      Provide a deep technical analysis covering:
      1. Signal Health Classification.
      2. Potential causes for any interference or weak signal (e.g., Fresnel zone blockage, multi-path fading, weather attenuation).
      3. Specific optimization strategies (e.g., Antenna gain adjustments, Spreading Factor changes, placement optimization).
      
      Maintain a professional, expert LoRa engineer tone. Keep it under 250 words.
    `;

    try {
      if (OPENROUTER_API_KEY && OPENROUTER_API_KEY !== "undefined") {
        const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${OPENROUTER_API_KEY}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            "model": "meta-llama/llama-3.3-70b-instruct",
            "messages": [
              {"role": "system", "content": "You are an elite RF Signal Processing Engineer and LoRaWAN optimization specialist. Analyze telemetry data to identify root causes of signal degradation (Fresnel zone issues, RFI, multi-path) and suggest specific hardware/software tuning (SF, BW, Antenna polarity)."},
              {"role": "user", "content": prompt}
            ]
          })
        });
        const data = await response.json();
        setAiAnalysis(data.choices?.[0]?.message?.content || 'No OpenRouter insight available.');
      } else if (ai) {
        const response = await ai.models.generateContent({
          model: "gemini-2.0-flash",
          contents: [{
            parts: [{ text: prompt }]
          }],
          config: {
            systemInstruction: "You are a professional RF and LoRa network intelligence system. Analyze telemetry and provide actionable optimization strategies and root cause analysis.",
          }
        });
        setAiAnalysis(response.text || 'No Gemini insight available.');
      } else {
        setAiAnalysis("AI Error: Both OPENROUTER_API_KEY and GEMINI_API_KEY are missing. Please add them to your settings.");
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

      // 1. Ensure the parent node document exists in the console
      await setDoc(doc(db, 'nodes1', 'node1'), { 
        lastSeen: serverTimestamp(),
        status: 'online'
      }, { merge: true });

      // 2. Add the telemetry point
      const docRef = await addDoc(collection(db, dataPath), dummy);
      console.log("Injection successful! Doc ID:", docRef.id);
      alert(`Success! Data sent to ${dataPath}\nDocument ID: ${docRef.id}`);
    } catch (error) {
      console.error("Injection error detail:", error);
      alert(`Injection FAILED! Check if you are looking at the correct database: ai-studio-006b1d10-8cbd-44bd-b2da-b396e5b206d4\nError: ${error instanceof Error ? error.message : String(error)}`);
      handleFirestoreError(error, 'write' as any, dataPath);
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
          <div className="flex-1 min-h-[300px] sm:min-h-[400px] glass rounded-3xl relative overflow-hidden flex flex-col items-stretch border-neon-cyan/20">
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

              <SignalHeatmap data={history} />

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
                <div className='flex gap-4 sm:gap-8 w-full sm:w-auto justify-between sm:justify-end'>
                  <div className='text-left sm:text-right'>
                      <div className='text-[8px] opacity-40 uppercase font-bold tracking-widest'>Active Propagation</div>
                      <div className='font-mono text-xs text-soft-lavender'>{history.length} Clusters</div>
                  </div>
                  <div className='text-left sm:text-right'>
                      <div className='text-[8px] opacity-40 uppercase font-bold tracking-widest'>Gtw Node</div>
                      <div className='font-mono text-xs text-electric-amber'>UHF-X1</div>
                  </div>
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
            {aiAnalysis ? (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-[11px] font-mono text-neon-cyan bg-neon-cyan/5 p-3 rounded-xl border border-neon-cyan/20 mb-3 leading-relaxed relative"
              >
                <div className="absolute top-0 right-0 p-1 opacity-20"><BrainCircuit size={10} /></div>
                "{aiAnalysis}"
              </motion.div>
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

const GATEWAY_LAT = 12.9716;
const GATEWAY_LON = 77.5946;

function SignalHeatmap({ data }: { data: TelemetryData[] }) {
  if (data.length === 0) return null;

  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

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
    <div className="relative w-full h-full group overflow-hidden">
      <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
        <defs>
          <filter id="heatmap-glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="1.5" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
          {data.map((d, i) => (
            <radialGradient key={`grad-${i}`} id={`heat-${i}`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={getHeatColor(d.rssi)} stopOpacity="0.3" />
              <stop offset="100%" stopColor={getHeatColor(d.rssi)} stopOpacity="0" />
            </radialGradient>
          ))}
        </defs>
        
        {/* Grid */}
        {[...Array(10)].map((_, i) => (
          <React.Fragment key={i}>
            <line x1="0" y1={i * 10} x2="100" y2={i * 10} stroke="#ffffff03" strokeWidth="0.1" />
            <line x1={i * 10} y1="0" x2={i * 10} y2="100" stroke="#ffffff03" strokeWidth="0.1" />
          </React.Fragment>
        ))}

        {/* Link Line */}
        <motion.line 
          x1={rxPos.x} y1={rxPos.y} x2={txPos.x} y2={txPos.y}
          stroke={getHeatColor(tx.rssi)}
          strokeWidth="0.2"
          strokeDasharray="1 1"
          opacity="0.3"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
        />

        {/* Historical breadcrumbs */}
        {data.slice(1).map((d, i) => {
          const p = getPos(d.latitude, d.longitude);
          return (
            <circle 
              key={`hist-${i}`} 
              cx={p.x} cy={p.y} r="0.4" 
              fill={getHeatColor(d.rssi)} 
              opacity="0.2" 
            />
          );
        })}

        {/* Receiver (Gateway) Node */}
        <g>
          <circle cx={rxPos.x} cy={rxPos.y} r="2.5" fill="#00f5d4" opacity="0.1" />
          <circle cx={rxPos.x} cy={rxPos.y} r="0.8" fill="#00f5d4" />
          <text x={rxPos.x} y={rxPos.y - 3} fontSize="2.5" fill="#00f5d4" textAnchor="middle" fontWeight="bold" opacity="0.6">GATEWAY_RX</text>
        </g>

        {/* Transmitter Node */}
        <g filter="url(#heatmap-glow)">
          <motion.circle
            cx={txPos.x}
            cy={txPos.y}
            r="3"
            stroke={getHeatColor(tx.rssi)}
            strokeWidth="0.3"
            fill="none"
            animate={{ r: [3, 10], opacity: [0.6, 0] }}
            transition={{ repeat: Infinity, duration: 2 }}
          />
          <circle cx={txPos.x} cy={txPos.y} r="1" fill="#fff" />
          <text x={txPos.x} y={txPos.y + 5} fontSize="2.5" fill="#fff" textAnchor="middle" opacity="0.6">NODE_TX</text>
        </g>

        {/* Heatmap intensity blobs for context */}
        {data.map((d, i) => {
          const p = getPos(d.latitude, d.longitude);
          return (
            <circle 
              key={`blob-${i}`}
              cx={p.x} cy={p.y} r={i === 0 ? 12 : 6}
              fill={`url(#heat-${i})`}
              className="pointer-events-none"
            />
          );
        })}
      </svg>

      {/* Stats Overlay */}
      <div className="absolute top-4 right-4 flex flex-col gap-1 p-2 glass rounded-xl border border-white/5 font-mono shadow-2xl backdrop-blur-md">
        <div className="text-[10px] text-neon-cyan flex items-center gap-2">
          <div className="w-1.5 h-1.5 rounded-full bg-neon-cyan animate-pulse" />
          LINK: {tx.rssi} dBm
        </div>
      </div>
    </div>
  );
}
