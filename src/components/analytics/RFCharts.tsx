
import React from 'react';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  AreaChart, Area, ScatterChart, Scatter, ComposedChart
} from 'recharts';
import { TelemetryData } from '../../types';
import { calculateDistance } from '../../lib/analytics';

interface HistoryChartsProps {
  history: TelemetryData[];
}

import React from 'react';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  AreaChart, Area, ScatterChart, Scatter, ComposedChart, ReferenceArea, Cell
} from 'recharts';
import { TelemetryData } from '../../types';
import { calculateDistance } from '../../lib/analytics';

interface HistoryChartsProps {
  history: TelemetryData[];
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="bg-[#0a0a0f]/95 backdrop-blur-xl border border-white/10 p-3 rounded-xl shadow-2xl font-mono min-w-[180px]">
        <div className="text-[9px] text-white/40 mb-2 border-b border-white/5 pb-1 flex justify-between items-center">
          <span>{label}</span>
          <span className="flex items-center gap-1">
            <div className="w-1 h-1 bg-neon-cyan rounded-full animate-pulse" />
            LIVE
          </span>
        </div>
        {payload.map((p: any, i: number) => (
          <div key={i} className="flex justify-between items-center gap-4 mb-1">
            <span className="text-[10px] text-white/60 uppercase">{p.name}:</span>
            <span className="text-[10px] font-bold" style={{ color: p.color || p.stroke }}>
              {p.value} {p.unit}
            </span>
          </div>
        ))}
        {data.snr !== undefined && (
          <div className="mt-2 pt-2 border-t border-white/5 flex flex-col gap-1">
            <div className="flex justify-between text-[8px] text-white/30 uppercase">
              <span>Path Dist:</span>
              <span className="text-white/60">{data.distance?.toFixed(3)} KM</span>
            </div>
          </div>
        )}
      </div>
    );
  }
  return null;
};

export const RFCharts: React.FC<HistoryChartsProps> = ({ history }) => {
  const chartData = history.slice().reverse().map(d => ({
    ...d,
    distance: calculateDistance(d.latitude, d.longitude),
    time: new Date(d.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  }));

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {/* RSSI vs Time with Zones */}
      <div className="glass rounded-2xl p-4 h-64 border-neon-cyan/10 relative overflow-hidden group">
        <div className="absolute top-0 right-0 w-32 h-32 bg-neon-cyan/5 blur-3xl -mr-16 -mt-16 pointer-events-none" />
        <h4 className="text-[10px] uppercase tracking-widest opacity-50 mb-4 font-mono flex justify-between items-center relative z-10">
          <div className="flex items-center gap-2">
            <div className="w-1 h-3 bg-neon-cyan rounded-full" />
            <span>RSSI Signal Propagation</span>
          </div>
          <span className="text-[8px] text-neon-cyan px-2 py-0.5 bg-neon-cyan/10 rounded-full">ACTIVE SCAN</span>
        </h4>
        <ResponsiveContainer width="100%" height="80%">
          <AreaChart data={chartData} syncId="rf-sync" margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="colorRssi" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#00f5d4" stopOpacity={0.4}/>
                <stop offset="95%" stopColor="#00f5d4" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#ffffff05" vertical={false} />
            <ReferenceArea y1={-70} y2={-50} fill="#00f5d4" fillOpacity={0.03} />
            <ReferenceArea y1={-100} y2={-70} fill="#ffb703" fillOpacity={0.03} />
            <ReferenceArea y1={-120} y2={-100} fill="#ef4444" fillOpacity={0.03} />
            
            <XAxis 
              dataKey="time" 
              stroke="#64748b" 
              fontSize={8} 
              tick={{ fill: '#64748b' }}
              minTickGap={40}
              axisLine={false}
              tickLine={false}
            />
            <YAxis 
              domain={[-115, -50]} 
              stroke="#64748b" 
              fontSize={9} 
              axisLine={false}
              tickLine={false}
              ticks={[-110, -90, -70, -50]}
            />
            <Tooltip content={<CustomTooltip />} />
            <Area 
              type="monotone" 
              dataKey="rssi" 
              name="RSSI"
              unit="dBm"
              stroke="#00f5d4" 
              fillOpacity={1} 
              fill="url(#colorRssi)" 
              strokeWidth={2} 
              dot={{ r: 1.5, fill: '#00f5d4', strokeWidth: 0, fillOpacity: 0.5 }}
              activeDot={{ r: 4, fill: '#fff', stroke: '#00f5d4', strokeWidth: 2 }}
              isAnimationActive={true}
              animationDuration={500}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* SNR vs Time */}
      <div className="glass rounded-2xl p-4 h-64 border-soft-lavender/10 relative overflow-hidden group">
        <div className="absolute top-0 right-0 w-32 h-32 bg-soft-lavender/5 blur-3xl -mr-16 -mt-16 pointer-events-none" />
        <h4 className="text-[10px] uppercase tracking-widest opacity-50 mb-4 font-mono flex items-center gap-2 relative z-10">
          <div className="w-1 h-3 bg-soft-lavender rounded-full" />
          <span>SNR Signal Variation</span>
        </h4>
        <ResponsiveContainer width="100%" height="80%">
          <AreaChart data={chartData} syncId="rf-sync" margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="colorSnr" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#a78bfa" stopOpacity={0.4}/>
                <stop offset="95%" stopColor="#a78bfa" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#ffffff05" vertical={false} />
            <ReferenceArea y1={0} y2={15} fill="#00f5d4" fillOpacity={0.03} />
            <XAxis 
              dataKey="time" 
              stroke="#64748b" 
              fontSize={8} 
              minTickGap={40}
              axisLine={false}
              tickLine={false}
            />
            <YAxis 
              domain={[-15, 15]} 
              stroke="#64748b" 
              fontSize={9} 
              axisLine={false}
              tickLine={false}
              ticks={[-15, -7.5, 0, 7.5, 15]}
            />
            <Tooltip content={<CustomTooltip />} />
            <Area 
              type="monotone" 
              dataKey="snr" 
              name="SNR"
              unit="dB"
              stroke="#a78bfa" 
              fill="url(#colorSnr)"
              strokeWidth={2} 
              dot={{ r: 1.5, fill: '#a78bfa', strokeWidth: 0, fillOpacity: 0.5 }}
              activeDot={{ r: 4, fill: '#fff', stroke: '#a78bfa', strokeWidth: 2 }}
              isAnimationActive={true}
              animationDuration={500}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* RSSI vs Distance Scatter */}
      <div className="glass rounded-2xl p-4 h-64 border-neon-cyan/5 group hover:border-neon-cyan/20 transition-colors">
        <h4 className="text-[10px] uppercase tracking-widest opacity-50 mb-4 font-mono flex items-center gap-2">
          <div className="w-1 h-3 bg-white/40 rounded-full" />
          <span>Inverse Square Decay Profile</span>
        </h4>
        <ResponsiveContainer width="100%" height="80%">
          <ScatterChart margin={{ top: 10, right: 15, bottom: 0, left: -20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#ffffff05" strokeOpacity={0.5} />
            <XAxis 
              type="number" 
              dataKey="distance" 
              name="distance" 
              unit="km" 
              stroke="#64748b" 
              fontSize={8} 
              domain={['auto', 'auto']}
              axisLine={false}
              tickLine={false}
            />
            <YAxis 
              type="number" 
              dataKey="rssi" 
              name="rssi" 
              unit="dBm" 
              stroke="#64748b" 
              fontSize={8} 
              domain={[-115, -50]}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip content={<CustomTooltip />} />
            <Scatter name="Telemetry" data={chartData} isAnimationActive={true}>
              {chartData.map((entry, index) => (
                <Cell 
                  key={`cell-${index}`} 
                  fill={entry.rssi > -95 ? '#00f5d4' : '#ef4444'} 
                  fillOpacity={index === 0 ? 1 : 0.6}
                  stroke={index === 0 ? '#fff' : 'none'}
                  strokeWidth={index === 0 ? 2 : 0}
                />
              ))}
            </Scatter>
          </ScatterChart>
        </ResponsiveContainer>
      </div>

      {/* Propagation Composed */}
      <div className="glass rounded-2xl p-4 h-64 border-electric-amber/5 group hover:border-electric-amber/20 transition-colors">
        <h4 className="text-[10px] uppercase tracking-widest opacity-50 mb-4 font-mono flex items-center gap-2">
          <div className="w-1 h-3 bg-electric-amber rounded-full" />
          <span>RF Environment Matrix</span>
        </h4>
        <ResponsiveContainer width="100%" height="80%">
          <ComposedChart data={chartData} syncId="rf-sync" margin={{ top: 5, right: -20, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#ffffff05" vertical={false} />
            <XAxis dataKey="time" hide />
            <YAxis yAxisId="left" stroke="#64748b" fontSize={8} axisLine={false} tickLine={false} domain={[-115, -50]} />
            <YAxis yAxisId="right" orientation="right" stroke="#64748b" fontSize={8} axisLine={false} tickLine={false} domain={[0, 100]} />
            <Tooltip content={<CustomTooltip />} />
            <Area yAxisId="right" type="step" dataKey="humidity" name="Hum" unit="%" fill="#ff9f1c" fillOpacity={0.03} stroke="#ff9f1c" strokeWidth={1} strokeOpacity={0.3} />
            <Line 
              yAxisId="left" 
              type="monotone" 
              dataKey="rssi" 
              name="RSSI"
              unit="dBm"
              stroke="#00f5d4" 
              dot={false} 
              strokeWidth={2} 
              activeDot={{ r: 4, fill: '#fff', strokeWidth: 0 }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
