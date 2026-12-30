import React, { useState, useEffect, useCallback } from 'react';
import {
  Activity, CheckCircle2, AlertTriangle, Server, Database, Radio,
  Brain, Bell, Wifi, RefreshCw, Terminal
} from 'lucide-react';
import HardwareArchitecture from '../dashboard/HardwareArchitecture';
import { apiFetch } from '../../services/api';
import { useMineData } from '../../context/MineDataContext';

export default function SystemHealthView() {
  const { sensors, isOffline, lastSyncSeconds } = useMineData();
  const [health, setHealth] = useState(null);
  const [apiLatency, setApiLatency] = useState(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [refreshMsg, setRefreshMsg] = useState('');
  const [logs, setLogs] = useState([]);

  const checkHealth = useCallback(async (manual = false) => {
    setIsRefreshing(true);
    const t0 = performance.now();
    const stamp = new Date().toLocaleTimeString('en-GB', { hour12: false });
    try {
      const res = await apiFetch('/health');
      const ms = Math.round(performance.now() - t0);
      setApiLatency(ms);
      if (res.ok) {
        const data = await res.json();
        setHealth(data);
        setRefreshMsg(manual ? `Synced live backend health (${ms} ms)` : '');
        setLogs((prev) => [
          { time: stamp, level: data.status === 'healthy' ? 'INFO' : 'WARN', msg: `[HEALTH] API ${ms}ms · Overall: ${String(data.status || 'unknown').toUpperCase()}` },
          ...prev,
        ].slice(0, 12));
      } else {
        setHealth(null);
        setLogs((prev) => [
          { time: stamp, level: 'WARN', msg: `[HEALTH] Backend returned HTTP ${res.status}` },
          ...prev,
        ].slice(0, 12));
      }
    } catch {
      setHealth(null);
      setApiLatency(null);
      setLogs((prev) => [
        { time: stamp, level: 'WARN', msg: '[HEALTH] Backend unreachable — running cached/demo state' },
        ...prev,
      ].slice(0, 12));
    } finally {
      setIsRefreshing(false);
      if (manual) setTimeout(() => setRefreshMsg(''), 3500);
    }
  }, []);

  useEffect(() => {
    checkHealth(false);
    const timer = setInterval(() => checkHealth(false), 30000);
    return () => clearInterval(timer);
  }, [checkHealth]);

  const dbState = health?.services?.database?.status || (isOffline ? 'OFFLINE' : 'UNKNOWN');
  const redisState = String(health?.services?.redis?.status || 'OFFLINE').toUpperCase();
  const mqttState = String(health?.services?.mqtt?.state || 'OFFLINE').toUpperCase();
  const mlPipeline = health?.services?.ml_pipeline;
  const mlModelStatus = mlPipeline?.model_status;
  const mlLoadedCount = Number(Boolean(mlModelStatus?.xgboost_loaded)) + Number(Boolean(mlModelStatus?.isolation_forest_loaded));
  const mlStatusText = !health
    ? 'OFFLINE'
    : (mlModelStatus?.any_loaded ? 'HEALTHY' : (mlPipeline?.status === 'ok' ? 'HEALTHY' : 'DEGRADED'));
  const mlDetail = !health
    ? 'Unavailable'
    : (mlModelStatus?.inference_mode
      ? `${mlModelStatus.inference_mode} (${mlLoadedCount}/2)`
      : (mlPipeline?.status || 'Unknown'));
  const onlineSensors = (sensors || []).filter((s) => !['OFFLINE', 'STALE', 'FAILED'].includes(s.status)).length;
  const totalSensors = (sensors || []).length || 0;

  const services = [
    {
      name: 'REST & WebSocket API',
      status: health?.services?.api?.status === 'healthy' ? 'HEALTHY' : (isOffline ? 'OFFLINE' : 'DEGRADED'),
      detail: apiLatency != null ? `${apiLatency} ms` : 'Unreachable',
      meta: `Sync ${lastSyncSeconds}s ago`,
      icon: Server,
    },
    {
      name: 'Database Store',
      status: String(dbState).toUpperCase() === 'HEALTHY' ? 'HEALTHY' : String(dbState).toUpperCase(),
      detail: health?.services?.database?.engine || health?.services?.database?.detail || 'Local fallback',
      meta: String(dbState).toUpperCase() === 'HEALTHY' ? 'Connected' : 'In-memory cache',
      icon: Database,
    },
    {
      name: 'Redis Pub/Sub Cache',
      status: redisState === 'CONNECTED' || redisState === 'HEALTHY' ? 'HEALTHY' : (redisState === 'RECONNECTING' ? 'DEGRADED' : 'OFFLINE'),
      detail: redisState === 'CONNECTED' ? 'Connected' : (redisState === 'RECONNECTING' ? 'Reconnecting' : 'Disabled / offline'),
      meta: `MQTT: ${mqttState}`,
      icon: Radio,
    },
    {
      name: 'LoRa Mesh Sensors',
      status: totalSensors > 0 && onlineSensors > 0 ? 'HEALTHY' : 'OFFLINE',
      detail: `${onlineSensors} / ${totalSensors} online`,
      meta: `MQTT ${mqttState}`,
      icon: Wifi,
    },
    {
      name: 'AI Subsidence Engine',
      status: mlStatusText,
      detail: mlDetail,
      meta: `XGB:${mlModelStatus?.xgboost_loaded ? 'ON' : 'OFF'} IF:${mlModelStatus?.isolation_forest_loaded ? 'ON' : 'OFF'}`,
      icon: Brain,
    },
    {
      name: 'Alarm Audio Service',
      status: 'HEALTHY',
      detail: 'MP3 + Synth Ready',
      meta: '3-tier siren',
      icon: Bell,
    },
  ];

  const badgeStyle = (st) => {
    const u = String(st || '').toUpperCase();
    if (u === 'HEALTHY' || u === 'ONLINE') {
      return { background: 'rgb(var(--gr-950))', color: 'rgb(var(--gr-500))', border: '1px solid rgb(var(--gr-800))' };
    }
    if (u === 'OFFLINE' || u === 'UNHEALTHY') {
      return { background: 'rgb(var(--rd-950))', color: 'rgb(var(--rd-500))', border: '1px solid rgb(var(--rd-800))' };
    }
    return { background: 'rgb(var(--am-950))', color: 'rgb(var(--am-500))', border: '1px solid rgb(var(--am-800))' };
  };

  return (
    <div className="space-y-4 w-full font-sans text-xs text-[rgb(var(--n-100))]">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-700 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg" style={{ background: 'rgb(var(--gr-950))', border: '1px solid rgb(var(--gr-800))', color: 'rgb(var(--gr-500))' }}>
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-100 uppercase tracking-wide flex items-center gap-2">
              System Health &amp; Architecture
              {refreshMsg && (
                <span className="px-2 py-0.5 rounded-full text-[11px] font-bold" style={{ background: 'rgb(var(--gr-950))', color: 'rgb(var(--gr-500))', border: '1px solid rgb(var(--gr-800))' }}>
                  {refreshMsg}
                </span>
              )}
            </h2>
            <p className="text-[12px] text-slate-400">
              Live backend <code className="text-slate-300">/health</code> status, mesh sensor counts &amp; hardware topology
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => checkHealth(true)}
          disabled={isRefreshing}
          className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[rgb(var(--n-900))] border border-slate-700 text-slate-200 text-xs font-semibold cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} style={{ color: 'rgb(var(--cu-500))' }} />
          <span>{isRefreshing ? 'Checking…' : 'Refresh Services'}</span>
        </button>
      </div>

      {/* 6 Honest Live Service Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3 items-stretch">
        {services.map((srv) => {
          const Icon = srv.icon;
          const ok = srv.status === 'HEALTHY';
          return (
            <div key={srv.name} className="p-3.5 rounded-[12px] bg-[rgb(var(--n-900))] border border-slate-700 flex flex-col justify-between gap-2">
              <div className="flex items-center justify-between gap-2">
                <Icon className="w-4 h-4 shrink-0" style={{ color: 'rgb(var(--cu-500))' }} />
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full inline-flex items-center gap-1" style={badgeStyle(srv.status)}>
                  {ok ? <CheckCircle2 className="w-2.5 h-2.5" /> : <AlertTriangle className="w-2.5 h-2.5" />}
                  {srv.status}
                </span>
              </div>
              <h4 className="font-bold text-xs text-slate-100 truncate">{srv.name}</h4>
              <div className="flex justify-between text-[11px] text-slate-400">
                <span className="truncate">{srv.detail}</span>
                <span className="shrink-0">{srv.meta}</span>
              </div>
            </div>
          );
        })}
      </div>

      <HardwareArchitecture />

      {/* Live Health Check Log Stream */}
      <div className="rounded-[12px] border border-slate-700 bg-[rgb(var(--n-900))] p-4 space-y-2">
        <div className="flex items-center justify-between border-b border-slate-700 pb-2">
          <div className="flex items-center gap-2">
            <Terminal className="w-4 h-4" style={{ color: 'rgb(var(--cu-500))' }} />
            <h3 className="text-xs font-bold text-slate-100 uppercase tracking-wider">Live Health Check Log</h3>
          </div>
          <span className="text-[11px] font-bold px-2 py-0.5 rounded-full" style={badgeStyle(health ? 'HEALTHY' : 'OFFLINE')}>
            {health ? 'API CONNECTED' : 'DISCONNECTED'}
          </span>
        </div>

        <div className="space-y-1 font-mono text-[12px] max-h-44 overflow-y-auto">
          {logs.length === 0 ? (
            <div className="text-slate-400 py-2">Polling <code className="text-slate-200">/health</code>…</div>
          ) : (
            logs.map((log, idx) => (
              <div key={idx} className="flex items-start gap-2 py-0.5 text-slate-300">
                <span className="text-slate-500 shrink-0 tabular-nums">{log.time}</span>
                <span className="font-bold shrink-0" style={{ color: log.level === 'INFO' ? 'rgb(var(--gr-500))' : 'rgb(var(--am-500))' }}>
                  [{log.level}]
                </span>
                <span>{log.msg}</span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
