import React, { useState } from 'react';
import {
  ShieldAlert, Mail, Lock, ChevronRight, AlertCircle,
  Eye, EyeOff, CheckCircle2, ShieldCheck
} from 'lucide-react';
import { useAuth, ADMIN_ACCOUNTS } from '../../context/AuthContext';

const DEMO_ROLES = [
  { label: 'Safety Controller', email: 'admin@terramesh.gov.in', pass: 'admin', role: 'Chief Mine Safety Controller' },
  { label: 'Geotech Engineer', email: 'geotech@terramesh.gov.in', pass: 'admin', role: 'Principal Geotechnical Engineer' },
  { label: 'Operations Lead', email: 'admin@coalindia.in', pass: 'admin', role: 'Chief Mine Safety Controller' },
  { label: 'Safety Auditor', email: 'inspector@dgms.gov.in', pass: 'admin', role: 'Safety Auditor' },
];

export default function LoginView() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('Chief Mine Safety Controller');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setIsLoading(true);
    const matched = ADMIN_ACCOUNTS.find((a) => a.email.toLowerCase() === email.trim().toLowerCase());
    const result = await login(email, password, matched?.role || role);
    if (result.success) {
      setIsSuccess(true);
    } else {
      setErrorMessage(result.error || 'Invalid email or password. Access Denied.');
    }
    setIsLoading(false);
  };

  const handleSelectRole = (item) => {
    setEmail(item.email);
    setPassword(item.pass);
    setRole(item.role);
    setErrorMessage('');
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden font-sans bg-[rgb(var(--n-950))]">
      <div className="w-full max-w-[420px] relative z-10">

        {/* Header brand block */}
        <div className="text-center mb-7 animate-fade-in-up">
          <div className="relative inline-flex items-center justify-center mb-4">
            <img
              src="/favicon.svg"
              alt="TerraMesh AI"
              className="w-14 h-14 rounded-[12px]"
            />
          </div>

          <h1 className="text-3xl font-black tracking-tight" style={{ letterSpacing: '-0.02em', color: 'rgb(var(--n-100))' }}>
            TERRA<span style={{ color: 'rgb(var(--rd-500))' }}>MESH</span> <span style={{ color: 'rgb(var(--cu-500))' }}>AI</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1.5 font-medium leading-relaxed">
            Mine Subsidence Early Warning &amp; Safety Command Center
          </p>

          {/* SIH badge */}
          <div className="inline-flex items-center gap-2 mt-3 px-3 py-1.5 rounded-full text-[12px] font-bold"
            style={{
              background: 'rgb(var(--cu-500) / 0.06)',
              border: '1px solid rgb(var(--cu-500) / 0.2)',
              color: 'rgb(var(--n-400))'
            }}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-soft-pulse" />
            <span style={{ color: 'rgb(var(--cu-500))' }}>SMART INDIA HACKATHON 2026</span>
            <span className="text-slate-600">•</span>
            <span style={{ color: 'rgb(var(--am-500))' }}>SIH26025</span>
          </div>
        </div>

        {/* Login card */}
        <div className="relative rounded-[12px] overflow-hidden animate-fade-in-up stagger-1 bg-[rgb(var(--n-900))] border border-slate-700">
          <div className="p-6">
            {/* Card header */}
            <div className="flex items-center justify-between pb-3.5 mb-4"
              style={{ borderBottom: '1px solid rgb(var(--n-800) / 0.8)' }}
            >
              <span className="text-xs font-bold tracking-wider uppercase text-slate-200 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4" style={{ color: 'rgb(var(--cu-500))' }} />
                Secure Admin Portal
              </span>
              <span className="flex items-center gap-1.5 text-[12px] font-bold" style={{ color: 'rgb(var(--gr-500))' }}>
                <span className="live-dot bg-emerald-400" style={{ width: 7, height: 7 }} />
                PORTAL ACTIVE
              </span>
            </div>

            {/* Error */}
            {errorMessage && (
              <div className="mb-4 p-3 rounded-xl flex items-start gap-2.5 animate-fade-in-down text-xs"
                style={{
                  background: 'rgb(var(--rd-500) / 0.08)',
                  border: '1px solid rgb(var(--rd-500) / 0.3)',
                  color: 'rgb(var(--rd-500))'
                }}
              >
                <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-red-300 text-[12px]">Authentication Failed</p>
                  <p className="text-[12px] text-red-300/80 mt-0.5">{errorMessage}</p>
                </div>
              </div>
            )}

            {/* Success */}
            {isSuccess && (
              <div className="mb-4 p-3 rounded-xl flex items-center gap-2.5 animate-fade-in-scale text-xs"
                style={{
                  background: 'rgb(var(--gr-500) / 0.08)',
                  border: '1px solid rgb(var(--gr-500) / 0.3)',
                  color: 'rgb(var(--gr-500))'
                }}
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span className="font-bold text-[12px]">Authorization confirmed — entering command center...</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Email */}
              <div className="animate-fade-in-up stagger-2">
                <label className="block text-[12px] font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">
                  Official Email Address
                </label>
                <div className="relative">
                  <Mail className="w-3.5 h-3.5 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => { setEmail(e.target.value); if (errorMessage) setErrorMessage(''); }}
                    placeholder="name@organization.gov.in"
                    autoComplete="username"
                    className="input-glow w-full pl-9 pr-3 py-2.5 rounded-xl text-sm text-white placeholder-slate-600 outline-none transition-all duration-200"
                    style={{
                      background: 'rgb(var(--n-950) / 0.8)',
                      border: errorMessage ? '1px solid rgb(var(--rd-500) / 0.5)' : '1px solid rgb(var(--n-700) / 0.9)',
                      fontSize: '13px'
                    }}
                    required
                  />
                </div>
              </div>

              {/* Password */}
              <div className="animate-fade-in-up stagger-3">
                <label className="block text-[12px] font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">
                  Security Password
                </label>
                <div className="relative">
                  <Lock className="w-3.5 h-3.5 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => { setPassword(e.target.value); if (errorMessage) setErrorMessage(''); }}
                    placeholder="Enter password"
                    autoComplete="current-password"
                    className="input-glow w-full pl-9 pr-10 py-2.5 rounded-xl text-white placeholder-slate-600 outline-none transition-all duration-200"
                    style={{
                      background: 'rgb(var(--n-950) / 0.8)',
                      border: errorMessage ? '1px solid rgb(var(--rd-500) / 0.5)' : '1px solid rgb(var(--n-700) / 0.9)',
                      fontSize: '13px'
                    }}
                    required
                  />
                  <button type="button" onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-200 transition-colors cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Submit button */}
              <button
                type="submit"
                disabled={isLoading || isSuccess}
                className="w-full py-3 rounded-[10px] font-bold text-[13px] tracking-wider flex items-center justify-center gap-2 mt-1 cursor-pointer"
                style={{
                  background: isLoading || isSuccess
                    ? 'rgb(var(--cu-500) / 0.5)'
                    : 'rgb(var(--cu-500))',
                  color: 'rgb(var(--on))',
                  border: '1px solid rgb(var(--cu-600))'
                }}
              >
                {isLoading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-slate-900/50 border-t-slate-900 rounded-full animate-spin" />
                    <span>AUTHENTICATING...</span>
                  </>
                ) : (
                  <>
                    <span>ENTER COMMAND CENTER</span>
                    <ChevronRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            {/* Role quick-select (ParkNet style — no credentials displayed) */}
            <div className="mt-5 pt-4 space-y-2.5" style={{ borderTop: '1px solid rgb(var(--n-800) / 0.8)' }}>
              <span className="block text-[12px] font-semibold text-slate-500">
                Try a role
              </span>
              <div className="grid grid-cols-2 gap-2">
                {DEMO_ROLES.map((item) => {
                  const isSelected = email.toLowerCase() === item.email.toLowerCase();
                  return (
                    <button
                      key={item.label}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => handleSelectRole(item)}
                      className="w-full px-3 py-2 rounded-full text-[12px] font-semibold text-center whitespace-nowrap cursor-pointer"
                      style={{
                        background: isSelected ? 'rgb(var(--cu-950))' : 'rgb(var(--n-950))',
                        border: isSelected ? '1px solid rgb(var(--cu-500))' : '1px solid rgb(var(--n-700))',
                        color: isSelected ? 'rgb(var(--cu-500))' : 'rgb(var(--n-300))',
                      }}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="text-center mt-4 text-[12px] text-slate-600 animate-fade-in-up stagger-4">
          Coal Mines Regulations 2017 &bull; Real-time IoT Telemetry &bull; AI Subsidence Prediction
        </div>
      </div>
    </div>
  );
}
