
import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { AlertCircle, ShieldCheck, Zap, WifiOff, AlertTriangle } from 'lucide-react';
import { AnalysisResults, Alert } from '../../types';

export const DecisionEnginePanel: React.FC<{ analysis: AnalysisResults }> = ({ analysis }) => {
  const getDecisionIcon = () => {
    if (analysis.decision === "Optimal Communication State") return <ShieldCheck className="text-neon-cyan" />;
    if (analysis.decision === "Moderate Network Stability") return <Zap className="text-electric-amber" />;
    return <WifiOff className="text-neon-red" />;
  };

  const getStatusColor = () => {
    if (analysis.decision === "Optimal Communication State") return "neon-cyan";
    if (analysis.decision === "Moderate Network Stability") return "electric-amber";
    return "neon-red";
  };

  return (
    <motion.div 
      key={analysis.decision}
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className={`glass rounded-2xl p-4 border border-${getStatusColor()}/20 flex flex-col gap-3`}
    >
      <div className="flex items-center gap-3">
        <div className={`p-2 rounded-xl bg-${getStatusColor()}/10 border border-${getStatusColor()}/30`}>
          {getDecisionIcon()}
        </div>
        <div className="flex flex-col">
          <span className="text-[10px] uppercase font-mono opacity-50 tracking-tighter text-white">Decision Engine</span>
          <h3 className={`text-sm font-bold uppercase tracking-tight text-${getStatusColor()}`}>{analysis.decision}</h3>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="bg-white/5 p-2 rounded-lg border border-white/5">
          <span className="text-[9px] uppercase opacity-40 block">Path Loss Dev.</span>
          <span className={`text-xs font-mono ${(analysis.pathLoss - analysis.expectedPathLoss) > 15 ? 'text-neon-red' : 'text-white'}`}>
            {(analysis.pathLoss - analysis.expectedPathLoss).toFixed(1)} dB
          </span>
        </div>
        <div className="bg-white/5 p-2 rounded-lg border border-white/5">
          <span className="text-[9px] uppercase opacity-40 block">Signal Drift</span>
          <span className="text-xs font-mono text-white">NOMINAL</span>
        </div>
      </div>

      {analysis.interferenceWarning && (
        <div className="bg-neon-red/10 border border-neon-red/30 p-2 rounded-lg flex items-center gap-2 animate-pulse">
          <AlertTriangle size={12} className="text-neon-red" />
          <span className="text-[9px] font-bold text-neon-red uppercase">Severe RF Attenuation / Interference Zone</span>
        </div>
      )}
    </motion.div>
  );
};

export const AlertsHistory: React.FC<{ alerts: Alert[] }> = ({ alerts }) => {
  return (
    <div className="flex flex-col gap-2 max-h-[300px] overflow-y-auto pr-1">
      <AnimatePresence initial={false}>
        {alerts.slice().reverse().map((alert) => (
          <motion.div
            key={alert.id}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className={`p-3 rounded-xl border border-white/5 bg-white/5 flex gap-3 relative overflow-hidden`}
          >
            <div className={`p-2 rounded-lg h-fit ${
              alert.type === 'danger' ? 'bg-neon-red/20 text-neon-red' :
              alert.type === 'warning' ? 'bg-amber-500/20 text-amber-500' :
              'bg-neon-cyan/20 text-neon-cyan'
            }`}>
              <AlertCircle size={14} />
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="text-[10px] font-bold uppercase tracking-tight text-white">{alert.title}</span>
              <p className="text-[10px] opacity-60 leading-tight">{alert.message}</p>
              <span className="text-[8px] opacity-30 font-mono mt-1">
                {new Date(alert.timestamp).toLocaleTimeString()}
              </span>
            </div>
            {alert.type === 'danger' && (
              <div className="absolute top-0 right-0 p-1">
                <div className="w-1.5 h-1.5 bg-neon-red rounded-full animate-ping" />
              </div>
            )}
          </motion.div>
        ))}
      </AnimatePresence>
      {alerts.length === 0 && (
        <div className="flex flex-col items-center justify-center py-8 opacity-20">
          <ShieldCheck size={24} />
          <span className="text-[10px] uppercase mt-2">All systems nominal</span>
        </div>
      )}
    </div>
  );
};
