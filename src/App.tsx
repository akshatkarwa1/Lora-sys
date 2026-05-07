import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { MapPin, Thermometer, Wifi, Activity, AlertTriangle, BrainCircuit } from 'lucide-react';
import { db, handleFirestoreError } from './lib/firebase';
import { collection, onSnapshot, query, limit, orderBy, addDoc } from 'firebase/firestore';
import { GoogleGenAI } from "@google/genai";

let ai: GoogleGenAI | null = null;
try {
  // Use a combination of possible ways to access the key
  const apiKey = ((import.meta as any).env?.VITE_GEMINI_API_KEY1) || (process.env as any).GEMINI_API_KEY1;
  if (apiKey && apiKey !== "undefined" && apiKey !== "USER_SPECIFIED_GEMINI_KEY") {
    ai = new GoogleGenAI({ apiKey });
  }
} catch (e) {
  console.warn("Gemini API initialization failed:", e);
}

export default function App() {
  const [nodeData, setNodeData] = useState<any>(null);
  const [isInjecting, setIsInjecting] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState<string>('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const runAiAnalysis = async () => {
    if (!nodeData) return;
    if (!ai) {
      setAiAnalysis("AI Error: GEMINI_API_KEY1 is missing. Please add it to your environment variables (e.g. Vercel Secrets).");
      return;
    }
    setIsAnalyzing(true);
    try {
      const response = await ai.models.generateContent({
        model: "gemini-2.0-flash",
        contents: [{
          parts: [{ text: `Latest telemetry: RSSI: ${nodeData.rssi} dBm, SNR: ${nodeData.snr} dB, Temp: ${nodeData.temperature}°C, Packets Sent: ${nodeData.packetsSent}, Packets Received: ${nodeData.packetsReceived}` }]
        }],
        config: {
          systemInstruction: "You are a professional LoRa network engineer. Analyze the provided telemetry and give a concise, expert insight (max 2 sentences). Focus on signal health and possible range improvements.",
        }
      });

      setAiAnalysis(response.text || 'No insight available.');
    } catch (error) {
      console.error("AI Analysis failed:", error);
      setAiAnalysis("Network guru unavailable. Check connection or API key.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const injectDummyData = async () => {
    setIsInjecting(true);
    try {
      const dummy = {
        nodeId: 'node1',
        rssi: -Math.floor(Math.random() * 40 + 70), // -70 to -110
        snr: parseFloat((Math.random() * 10).toFixed(2)),
        temperature: parseFloat((20 + Math.random() * 10).toFixed(1)),
        humidity: Math.floor(40 + Math.random() * 30),
        latitude: 12.9716 + (Math.random() - 0.5) * 0.01,
        longitude: 77.5946 + (Math.random() - 0.5) * 0.01,
        packetsSent: Math.floor(Math.random() * 1000),
        packetsReceived: Math.floor(Math.random() * 950),
        timestamp: new Date().toISOString()
      };
      await addDoc(collection(db, 'nodes', 'node1', 'data'), dummy);
    } catch (error) {
      console.error("Injection failed:", error);
    } finally {
      setIsInjecting(false);
    }
  };

  const [history, setHistory] = useState<any[]>([]);

  useEffect(() => {
    // Latest point for top status
    const qLatest = query(collection(db, 'nodes', 'node1', 'data'), orderBy('timestamp', 'desc'), limit(1));
    const unsubscribeLatest = onSnapshot(qLatest, (snapshot) => {
      if (!snapshot.empty) {
        setNodeData(snapshot.docs[0].data());
      }
    });

    // History for heatmap (last 50 points)
    const qHistory = query(collection(db, 'nodes', 'node1', 'data'), orderBy('timestamp', 'desc'), limit(50));
    const unsubscribeHistory = onSnapshot(qHistory, (snapshot) => {
      setHistory(snapshot.docs.map(doc => doc.data()));
    });

    return () => {
      unsubscribeLatest();
      unsubscribeHistory();
    };
  }, []);

  return (
    <div className="min-h-screen w-full p-4 flex flex-col gap-4">
      <header className="flex items-center justify-between px-2">
        <div className='flex flex-col'>
            <h1 className='text-xl font-bold tracking-tight gradient-text uppercase'>LoRa-SYS Explorer</h1>
            <div className='flex items-center gap-2 text-[10px] font-mono opacity-60 uppercase tracking-widest'>
                <span className='w-2 h-2 rounded-full bg-neon-cyan animate-pulse'></span>
                System Active
            </div>
        </div>
        <button 
          onClick={injectDummyData}
          disabled={isInjecting}
          className="bg-space-purple/40 border border-soft-lavender/30 px-3 py-1.5 rounded-xl text-[10px] font-bold uppercase tracking-wider hover:bg-neon-cyan/20 hover:border-neon-cyan/50 transition-all disabled:opacity-50"
        >
          {isInjecting ? 'Injecting...' : 'Inject Test Data'}
        </button>
      </header>

      <main className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:flex-1 lg:overflow-hidden">
        {/* Left Column: Signal & Env */}
        <div className="lg:col-span-3 flex flex-col gap-4">
          <DashboardCard title="Signal Monitoring" icon={<Wifi size={14} />}>
            <div className='flex justify-between items-end'>
                <div className='flex flex-col'>
                    <span className='text-xs opacity-70'>RSSI</span>
                    <span className='text-4xl font-bold neon-cyan font-mono'>{nodeData?.rssi ?? '--'}</span>
                </div>
                <div className='text-xs ml-1 opacity-70'>dBm</div>
            </div>
            <div className="mt-4 flex justify-between items-center text-[10px] font-mono opacity-60">
              <span>SNR: {nodeData?.snr ?? '--'} dB</span>
              <span className="text-neon-cyan">STRONG</span>
            </div>
          </DashboardCard>
          
          <DashboardCard title="Env Analysis" icon={<Thermometer size={14} />}>
              <div className='grid grid-cols-1 gap-3'>
                  <div className='flex justify-between items-center p-2 rounded-xl bg-white/5'>
                      <span className='text-[10px] uppercase opacity-60'>Temperature</span>
                      <div className='text-lg font-bold neon-cyan font-mono'>{nodeData?.temperature ?? '--'}°C</div>
                  </div>
                  <div className='flex justify-between items-center p-2 rounded-xl bg-white/5'>
                      <span className='text-[10px] uppercase opacity-60'>Humidity</span>
                      <div className='text-lg font-bold text-soft-lavender font-mono'>{nodeData?.humidity ?? '--'}%</div>
                  </div>
              </div>
          </DashboardCard>

          <DashboardCard title="Network Reliability" icon={<Activity size={14} />}>
            <div className="flex flex-col gap-2">
              <div className="flex justify-between text-[10px] font-mono opacity-70">
                <span>Packets OK</span>
                <span className="text-neon-cyan">{nodeData?.packetsReceived ?? '0'}</span>
              </div>
              <div className="h-1 bg-white/5 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-neon-cyan transition-all duration-500" 
                  style={{ width: `${nodeData && nodeData.packetsSent > 0 ? (nodeData.packetsReceived / nodeData.packetsSent * 100) : 0}%` }}
                />
              </div>
              <div className="text-[9px] font-mono opacity-40 text-right uppercase">
                Loss: {nodeData ? (nodeData.packetsSent - nodeData.packetsReceived) : 0}
              </div>
            </div>
          </DashboardCard>
        </div>

        {/* Center: Map/Heatmap Area */}
        <div className="lg:col-span-6 flex flex-col gap-4 min-h-[400px] lg:min-h-0">
          <div className="flex-1 glass rounded-3xl relative overflow-hidden flex flex-col items-stretch border-neon-cyan/20">
            <div className='absolute top-4 left-4 z-20 flex gap-2'>
              <div className='px-3 py-1 bg-black/60 rounded-full text-[10px] uppercase font-bold tracking-widest border border-white/10'>Tactical Grid v1.0</div>
              <div className='px-3 py-1 bg-neon-cyan/20 text-neon-cyan rounded-full text-[10px] uppercase font-bold tracking-widest border border-neon-cyan/30 animate-pulse'>Live RF Heatmap</div>
            </div>
            
            <div className="flex-1 relative bg-[#0f172a]">
              {/* Background Grid */}
              <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'radial-gradient(#1e293b 1px, transparent 1px)', backgroundSize: '30px 30px' }}></div>
              <div className="absolute inset-x-0 top-1/2 h-px bg-white/5"></div>
              <div className="absolute inset-y-0 left-1/2 w-px bg-white/5"></div>

              <SignalHeatmap data={history} />

              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none">
                 <div className="w-4 h-4 border border-neon-cyan/40 rounded-full flex items-center justify-center">
                    <div className="w-1 h-1 bg-neon-cyan rounded-full animate-ping"></div>
                 </div>
              </div>
            </div>

            <div className='absolute bottom-4 left-4 right-4 h-12 glass rounded-xl flex items-center justify-around px-6 z-20'>
                <div className='text-center'>
                    <div className='text-[10px] opacity-50 uppercase'>Lat</div>
                    <div className='font-mono text-xs text-neon-cyan'>{nodeData?.latitude?.toFixed(4) ?? '0.0000'}</div>
                </div>
                <div className='text-center border-x border-white/10 px-6'>
                    <div className='text-[10px] opacity-50 uppercase'>Long</div>
                    <div className='font-mono text-xs text-neon-cyan'>{nodeData?.longitude?.toFixed(4) ?? '0.0000'}</div>
                </div>
                <div className='text-center'>
                    <div className='text-[10px] opacity-50 uppercase'>Active Pts</div>
                    <div className='font-mono text-xs text-soft-lavender'>{history.length}</div>
                </div>
            </div>
          </div>
        </div>

        {/* Right Column: Parameters & Alerts */}
        <div className="lg:col-span-3 flex flex-col gap-4">
          <DashboardCard title="Comm Parameters" icon={<Activity size={14} />}>
            <div className='space-y-2'>
                {[
                  { l: 'Freq', v: '868.0 MHz', c: 'neon-cyan' },
                  { l: 'SF', v: 'SF7', c: 'soft-lavender' },
                  { l: 'BW', v: '125 kHz', c: 'neon-cyan' },
                  { l: 'Power', v: '14 dBm', c: 'soft-lavender' }
                ].map((p, i) => (
                  <div key={i} className='flex justify-between text-[10px] font-mono border-b border-white/5 pb-1'>
                    <span className="opacity-60">{p.l}</span>
                    <span className={`text-${p.c}`}>{p.v}</span>
                  </div>
                ))}
            </div>
          </DashboardCard>

          <div className="flex-1 glass rounded-2xl p-4 flex flex-col overflow-hidden">
            <h3 className="text-[10px] uppercase tracking-widest opacity-50 mb-3 flex items-center gap-2">
              <AlertTriangle size={12} className="text-electric-amber" />
              Real-Time Alerts
            </h3>
            <div className='space-y-2 overflow-y-auto pr-1 flex-1'>
              <AlertItem type="warning" title="interference detected" msg="Noise floor shift observed" />
              <AlertItem type="success" title="mesh node added" msg="Node ESP32-02 identified" />
              {nodeData?.rssi < -100 && <AlertItem type="danger" title="WEAK SIGNAL" msg="RSSI critical drop" />}
            </div>
          </div>
          
          <div className='glass rounded-2xl p-4'>
            <h3 className='text-[10px] uppercase tracking-widest opacity-50 mb-2 underline decoration-neon-cyan/30'>Relay Diagnostics</h3>
            <div className="flex justify-between items-end">
              <div className="flex flex-col">
                <span className="text-xl font-bold neon-amber mono">
                  {nodeData ? (147.5 - Math.abs(nodeData.rssi)).toFixed(1) : '--'}
                  <span className="text-[10px] ml-1 opacity-50">Lp</span>
                </span>
                <span className="text-[9px] opacity-40 uppercase">Path Loss (Est. dB)</span>
              </div>
              <div className="text-right">
                <div className="text-[10px] opacity-60">Status</div>
                <div className="text-xs font-bold text-neon-cyan uppercase">Nominal</div>
              </div>
            </div>
          </div>

          <div className='glass rounded-2xl p-4'>
            <h3 className='text-[10px] uppercase tracking-widest opacity-50 mb-2 flex items-center gap-2'>
              <BrainCircuit size={12} className="text-neon-cyan" />
              AI Network Guru
            </h3>
            {aiAnalysis ? (
              <div className="text-[10px] font-mono text-neon-cyan bg-neon-cyan/5 p-2 rounded-lg border border-neon-cyan/20 mb-2 italic">
                "{aiAnalysis}"
              </div>
            ) : (
              <div className="text-[9px] opacity-40 mb-2 italic">
                Ready for signal diagnostics...
              </div>
            )}
            <button 
              onClick={runAiAnalysis}
              disabled={isAnalyzing || !nodeData}
              className="w-full py-2 bg-space-purple/40 border border-neon-cyan/30 text-neon-cyan text-[10px] uppercase font-bold tracking-widest rounded-lg hover:bg-neon-cyan/20 transition-all disabled:opacity-50"
            >
              {isAnalyzing ? 'Processing...' : 'Run AI Diagnostic'}
            </button>
          </div>

          <div className='glass rounded-2xl p-4'>
            <h3 className='text-[10px] uppercase tracking-widest opacity-50 mb-2'>Exporter</h3>
            <button className="w-full py-2 bg-neon-cyan/10 border border-neon-cyan/30 text-neon-cyan text-[10px] uppercase font-bold tracking-widest rounded-lg hover:bg-neon-cyan/20 transition-all">
              Export Research PDF
            </button>
          </div>
        </div>
      </main>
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

function AlertItem({ type, title, msg }: { type: 'warning' | 'success' | 'danger', title: string, msg: string }) {
  const colors = {
    warning: 'border-electric-amber bg-electric-amber/10 text-electric-amber',
    success: 'border-neon-cyan bg-neon-cyan/10 text-neon-cyan',
    danger: 'border-red-500 bg-red-500/10 text-red-100'
  };
  
  return (
    <div className={`p-2 border-l-2 rounded flex gap-2 items-start ${colors[type]}`}>
      <div className={`w-1.5 h-1.5 mt-1 rounded-full bg-current shadow-[0_0_5px_currentColor]`} />
      <div className='flex-1'>
        <p className='text-[10px] font-bold uppercase tracking-tight'>{title}</p>
        <p className='text-[9px] opacity-80 leading-tight'>{msg}</p>
      </div>
    </div>
  );
}

function SignalHeatmap({ data }: { data: any[] }) {
  if (data.length === 0) return null;

  // Calculate bounds
  const lats = data.map(d => d.latitude);
  const lons = data.map(d => d.longitude);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLon = Math.min(...lons);
  const maxLon = Math.max(...lons);

  // Add some padding to bounds
  const pad = 0.002;
  const latRange = (maxLat - minLat) || pad;
  const lonRange = (maxLon - minLon) || pad;

  const getHeatColor = (rssi: number) => {
    if (rssi > -80) return '#00F5D4'; // Strong
    if (rssi > -100) return '#FF9F1C'; // Medium
    return '#ef4444'; // Weak (red-500)
  };

  return (
    <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
      <defs>
        {data.map((d, i) => (
          <radialGradient key={`grad-${i}`} id={`heat-${i}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={getHeatColor(d.rssi)} stopOpacity="0.4" />
            <stop offset="100%" stopColor={getHeatColor(d.rssi)} stopOpacity="0" />
          </radialGradient>
        ))}
      </defs>
      
      {data.map((d, i) => {
        // Map GPS to 0-100 coordinates
        const x = ((d.longitude - (minLon - pad/2)) / (lonRange + pad)) * 100;
        const y = 100 - (((d.latitude - (minLat - pad/2)) / (latRange + pad)) * 100);
        
        return (
          <motion.circle
            key={`point-${i}`}
            initial={{ r: 0, opacity: 0 }}
            animate={{ r: 8, opacity: 1 }}
            cx={x}
            cy={y}
            fill={`url(#heat-${i})`}
          />
        );
      })}

      {/* Current point highlight */}
      {data[0] && (
        <motion.circle
          cx={((data[0].longitude - (minLon - pad/2)) / (lonRange + pad)) * 100}
          cy={100 - (((data[0].latitude - (minLat - pad/2)) / (latRange + pad)) * 100)}
          r="1.5"
          fill="#fff"
          initial={{ scale: 0 }}
          animate={{ scale: [1, 1.5, 1] }}
          transition={{ repeat: Infinity, duration: 2 }}
        />
      )}
    </svg>
  );
}
