
import React from 'react';
import { motion } from 'motion/react';
import { SignalLevel, QualityLevel } from '../../types';

interface SignalMetricProps {
  label: string;
  value: number;
  unit: string;
  level: SignalLevel | QualityLevel;
  min: number;
  max: number;
}

export const SignalMetric: React.FC<SignalMetricProps> = ({ label, value, unit, level, min, max }) => {
  const percentage = Math.min(Math.max(((value - min) / (max - min)) * 100, 0), 100);
  
  const colors: Record<string, string> = {
    STRONG: 'neon-cyan',
    EXCELLENT: 'neon-cyan',
    MEDIUM: 'electric-amber',
    STABLE: 'electric-amber',
    WEAK: 'neon-red',
    MODERATE: 'electric-amber',
    CRITICAL: 'neon-red',
    UNSTABLE: 'neon-red'
  };

  const glowColor = colors[level] || 'neon-cyan';

  return (
    <div className="flex flex-col gap-1">
      <div className="flex justify-between items-end">
        <span className="text-[10px] uppercase opacity-50 font-mono tracking-tighter">{label}</span>
        <div className="flex items-center gap-1">
          <span className={`text-2xl font-bold font-mono text-${glowColor}`}>{value.toFixed(1)}</span>
          <span className="text-[10px] opacity-40">{unit}</span>
        </div>
      </div>
      
      <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden flex gap-0.5">
        {[...Array(20)].map((_, i) => {
          const isActive = (i / 20) * 100 < percentage;
          return (
            <div 
              key={i} 
              className={`flex-1 h-full rounded-sm transition-all duration-500 ${
                isActive ? `bg-${glowColor}` : 'bg-white/5'
              }`}
              style={{ 
                opacity: isActive ? 0.3 + (i / 20) * 0.7 : 1,
                boxShadow: isActive ? `0 0 10px var(--color-${glowColor})` : 'none'
              }}
            />
          );
        })}
      </div>
      
      <div className="flex justify-between items-center mt-1">
        <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border border-${glowColor}/30 bg-${glowColor}/10 text-${glowColor} uppercase tracking-widest`}>
          {level}
        </span>
        <div className="flex gap-0.5">
          {[...Array(4)].map((_, i) => (
            <div 
              key={i} 
              className={`w-1 h-3 rounded-full ${percentage > (i * 25) ? `bg-${glowColor}` : 'bg-white/10'}`} 
            />
          ))}
        </div>
      </div>
    </div>
  );
};

export const ReliabilityRing: React.FC<{ value: number, level: string }> = ({ value, level }) => {
  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (value / 100) * circumference;

  const color = level === 'EXCELLENT' ? '#00f5d4' : level === 'STABLE' ? '#00f5d4' : level === 'MODERATE' ? '#ff9f1c' : '#ef4444';

  return (
    <div className="relative flex flex-col items-center justify-center">
      <svg className="w-32 h-32 transform -rotate-90">
        <circle
          cx="64"
          cy="64"
          r={radius}
          fill="transparent"
          stroke="currentColor"
          strokeWidth="6"
          className="text-white/5"
        />
        <motion.circle
          cx="64"
          cy="64"
          r={radius}
          fill="transparent"
          stroke={color}
          strokeWidth="6"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1.5, ease: "easeOut" }}
          strokeLinecap="round"
          style={{ filter: `drop-shadow(0 0 8px ${color})` }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-bold font-mono" style={{ color }}>{value.toFixed(0)}%</span>
        <span className="text-[9px] uppercase opacity-50 font-mono tracking-tighter">Reliability</span>
      </div>
    </div>
  );
};
