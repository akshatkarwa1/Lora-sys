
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

export const RFCharts: React.FC<HistoryChartsProps> = ({ history }) => {
  const chartData = history.slice().reverse().map(d => ({
    ...d,
    distance: calculateDistance(d.latitude, d.longitude),
    time: new Date(d.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  }));

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {/* RSSI vs Time */}
      <div className="glass rounded-2xl p-4 h-64 border-neon-cyan/10">
        <h4 className="text-[10px] uppercase tracking-widest opacity-50 mb-4 font-mono flex justify-between">
          <span>RSSI History</span>
          <span className="text-neon-cyan">Real-time</span>
        </h4>
        <ResponsiveContainer width="100%" height="80%">
          <AreaChart data={chartData}>
            <defs>
              <linearGradient id="colorRssi" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#00f5d4" stopOpacity={0.3}/>
                <stop offset="95%" stopColor="#00f5d4" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#ffffff05" vertical={false} />
            <XAxis 
              dataKey="time" 
              stroke="#64748b" 
              fontSize={8} 
              tick={{ fill: '#64748b' }}
              minTickGap={20}
            />
            <YAxis domain={[-110, -60]} stroke="#64748b" fontSize={9} tickFormatter={(v) => `${v}`} />
            <Tooltip 
              contentStyle={{ background: '#0a0a0f', border: '1px solid #1e293b', borderRadius: '12px', fontSize: '10px' }}
              itemStyle={{ color: '#00f5d4' }}
            />
            <Area type="monotone" dataKey="rssi" stroke="#00f5d4" fillOpacity={1} fill="url(#colorRssi)" strokeWidth={2} isAnimationActive={false} />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* SNR vs Time */}
      <div className="glass rounded-2xl p-4 h-64 border-soft-lavender/10">
        <h4 className="text-[10px] uppercase tracking-widest opacity-50 mb-4 font-mono">SNR Evolution (dB)</h4>
        <ResponsiveContainer width="100%" height="80%">
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#ffffff05" vertical={false} />
            <XAxis 
              dataKey="time" 
              stroke="#64748b" 
              fontSize={8} 
              tick={{ fill: '#64748b' }}
              minTickGap={20}
            />
            <YAxis domain={[-10, 15]} stroke="#64748b" fontSize={9} />
            <Tooltip 
              contentStyle={{ background: '#0a0a0f', border: '1px solid #1e293b', borderRadius: '12px', fontSize: '10px' }}
            />
            <Line type="stepAfter" dataKey="snr" stroke="#a78bfa" strokeWidth={2} dot={false} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Path Loss Heatmap Correlation (Scatter) */}
      <div className="glass rounded-2xl p-4 h-64 border-neon-cyan/10">
        <h4 className="text-[10px] uppercase tracking-widest opacity-50 mb-4 font-mono">RSSI vs Distance Decay</h4>
        <ResponsiveContainer width="100%" height="80%">
          <ScatterChart>
            <CartesianGrid strokeDasharray="3 3" stroke="#ffffff05" />
            <XAxis type="number" dataKey="distance" name="distance" unit="km" stroke="#64748b" fontSize={9} domain={['auto', 'auto']} />
            <YAxis type="number" dataKey="rssi" name="rssi" unit="dBm" stroke="#64748b" fontSize={9} domain={[-110, -60]} />
            <Tooltip cursor={{ strokeDasharray: '3 3' }} 
              contentStyle={{ background: '#0a0a0f', border: '1px solid #1e293b', borderRadius: '12px', fontSize: '10px' }}
            />
            <Scatter name="Telemetry" data={chartData} fill="#00f5d4" >
              {chartData.map((entry, index) => (
                <circle key={`cell-${index}`} cx={0} cy={0} r={3} fill={entry.rssi > -90 ? '#00f5d4' : '#ef4444'} />
              ))}
            </Scatter>
          </ScatterChart>
        </ResponsiveContainer>
      </div>

      {/* Env Impact */}
      <div className="glass rounded-2xl p-4 h-64 border-electric-amber/10">
        <h4 className="text-[10px] uppercase tracking-widest opacity-50 mb-4 font-mono">Propagation vs Humidity</h4>
        <ResponsiveContainer width="100%" height="80%">
          <ComposedChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#ffffff05" />
            <XAxis dataKey="time" hide />
            <YAxis yAxisId="left" stroke="#00f5d4" fontSize={9} domain={[-110, -60]} />
            <YAxis yAxisId="right" orientation="right" stroke="#ff9f1c" fontSize={9} domain={[0, 100]} />
            <Tooltip 
              contentStyle={{ background: '#0a0a0f', border: '1px solid #1e293b', borderRadius: '12px', fontSize: '10px' }}
            />
            <Line yAxisId="left" type="monotone" dataKey="rssi" stroke="#00f5d4" dot={false} strokeWidth={2} isAnimationActive={false} />
            <Area yAxisId="right" type="step" dataKey="humidity" fill="#ff9f1c" fillOpacity={0.1} stroke="#ff9f1c" strokeWidth={1} isAnimationActive={false} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
