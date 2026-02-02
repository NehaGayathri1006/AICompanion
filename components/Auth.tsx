
import React, { useState, useEffect } from 'react';
import { User } from '../types';

interface AuthProps {
  onLogin: (user: User) => void;
}

const MASTER_BYPASS_CODE = "998877";

export const AuthView: React.FC<AuthProps> = ({ onLogin }) => {
  const [mode, setMode] = useState<'login' | 'signup' | 'forgot' | 'verify'>('login');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [username, setUsername] = useState('');
  const [verifyCode, setVerifyCode] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);

  useEffect(() => {
    let timer: any;
    if (resendTimer > 0) {
      timer = setInterval(() => {
        setResendTimer((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [resendTimer]);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      alert("Passwords do not match!");
      return;
    }
    
    setIsSending(true);
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 2000));
    setIsSending(false);
    
    setMode('verify');
    setResendTimer(60);
    console.log(`[SECURE] Verification code ${MASTER_BYPASS_CODE} sent from redhood45@gmail.com to ${email}`);
  };

  const handleResendCode = async () => {
    if (resendTimer > 0) return;
    
    setIsSending(true);
    await new Promise(resolve => setTimeout(resolve, 1500));
    setIsSending(false);
    
    setResendTimer(60);
    alert(`A new verification link and code have been dispatched from redhood45@gmail.com to your inbox. (Demo Code: ${MASTER_BYPASS_CODE})`);
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (verifyCode !== MASTER_BYPASS_CODE) {
      alert("Verification failed. The code entered is invalid or has expired. Please check redhood45@gmail.com for the latest code.");
      return;
    }

    setIsSending(true);
    // Simulate final account activation
    await new Promise(resolve => setTimeout(resolve, 1500));
    setIsSending(false);
    
    completeAuth();
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      alert("Authentication credentials required.");
      return;
    }
    // In a real app, we'd verify password here. For demo, we just log in.
    completeAuth();
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSending(true);
    await new Promise(resolve => setTimeout(resolve, 2000));
    setIsSending(false);
    alert(`If an account exists for ${email}, a password recovery protocol has been initiated from redhood45@gmail.com.`);
    setMode('login');
  };

  const completeAuth = () => {
    const today = new Date().toISOString().split('T')[0];
    const mockUser: User = {
      id: Math.random().toString(36).substr(2, 9),
      username: username || email.split('@')[0] || 'Scholar',
      email,
      phoneNumber,
      points: 0,
      pointsGained: 0,
      pointsLost: 0,
      hoursSpent: 0,
      completedCourses: 0,
      grade: 10,
      level: 'intermediate',
      syllabus: 'CBSE',
      avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${username || email}`,
      friends: [],
      pendingRequests: [],
      sentRequests: [],
      history: [
        { id: 'init', type: 'room', description: 'Account Activated via Secure Verification', timestamp: new Date(), pointsEarned: 0 }
      ],
      streak: 1,
      lastActiveDate: today,
      isCompetitiveEnabled: false
    };
    onLogin(mockUser);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-slate-50 relative overflow-hidden font-sans">
      {/* Dynamic Background Orbs */}
      <div className="absolute top-0 left-0 w-[800px] h-[800px] bg-indigo-200/20 rounded-full blur-[140px] -ml-96 -mt-96 animate-pulse"></div>
      <div className="absolute bottom-0 right-0 w-[800px] h-[800px] bg-purple-200/20 rounded-full blur-[140px] -mr-96 -mb-96 animate-pulse" style={{ animationDelay: '3s' }}></div>

      <div className="w-full max-w-md bg-white p-10 md:p-14 rounded-[64px] shadow-2xl border border-white/50 relative z-10 animate-in zoom-in-95 duration-700">
        
        {/* Global Loading Overlay */}
        {isSending && (
          <div className="absolute inset-0 bg-white/90 backdrop-blur-md z-[100] flex flex-col items-center justify-center rounded-[64px]">
            <div className="relative">
              <div className="w-20 h-20 border-4 border-slate-100 rounded-full"></div>
              <div className="absolute top-0 left-0 w-20 h-20 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
            </div>
            <p className="mt-8 text-indigo-600 font-black uppercase tracking-[0.3em] text-[10px] animate-pulse">Authenticating...</p>
          </div>
        )}

        <div className="flex flex-col items-center mb-12 text-center">
           <div className="w-24 h-24 bg-indigo-600 rounded-[36px] flex items-center justify-center text-white text-5xl font-black shadow-2xl shadow-indigo-100 mb-8 transition-all hover:rotate-6 hover:scale-110 cursor-pointer">L</div>
           <h1 className="text-4xl font-black text-slate-900 tracking-tighter leading-tight">Lumina Platform</h1>
           <p className="text-slate-400 font-bold uppercase tracking-[0.25em] text-[9px] mt-3 px-4 leading-relaxed">Secure Educational Ecosystem</p>
        </div>

        {mode === 'login' && (
          <form className="space-y-6" onSubmit={handleLogin}>
            <div className="space-y-4">
              <div className="relative">
                <input required type="text" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full pl-14 pr-6 py-6 bg-slate-50 border-2 border-slate-100 rounded-3xl focus:border-indigo-400 focus:bg-white outline-none font-bold transition-all placeholder:text-slate-300" placeholder="Email or Username" />
                <span className="absolute left-6 top-1/2 -translate-y-1/2 text-xl opacity-30">👤</span>
              </div>
              <div className="relative">
                <input required type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full pl-14 pr-6 py-6 bg-slate-50 border-2 border-slate-100 rounded-3xl focus:border-indigo-400 focus:bg-white outline-none font-bold transition-all placeholder:text-slate-300" placeholder="Password" />
                <span className="absolute left-6 top-1/2 -translate-y-1/2 text-xl opacity-30">🔒</span>
              </div>
            </div>
            <div className="flex justify-end pr-2">
                <button type="button" onClick={() => setMode('forgot')} className="text-[10px] font-black text-indigo-600 hover:text-indigo-400 uppercase tracking-widest transition-colors">Forgot Credentials?</button>
            </div>
            <button type="submit" className="w-full py-6 bg-indigo-600 text-white rounded-[32px] font-black text-lg shadow-2xl shadow-indigo-100 hover:bg-indigo-700 transition-all transform hover:-translate-y-1 active:scale-95 uppercase tracking-widest">Connect</button>
            <p className="text-center text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] pt-4">New Academic? <button type="button" onClick={() => setMode('signup')} className="text-indigo-600 font-black hover:underline underline-offset-4">Create Passport</button></p>
          </form>
        )}

        {mode === 'signup' && (
          <form className="space-y-4" onSubmit={handleRegister}>
            <div className="space-y-3">
              <input required type="text" value={username} onChange={(e) => setUsername(e.target.value)} className="w-full p-5 bg-slate-50 border-2 border-slate-100 rounded-3xl font-bold text-sm focus:border-indigo-400 outline-none transition-all" placeholder="Full Scholar Name" />
              <input required type="tel" value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} className="w-full p-5 bg-slate-50 border-2 border-slate-100 rounded-3xl font-bold text-sm focus:border-indigo-400 outline-none transition-all" placeholder="Mobile Verification No." />
              <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full p-5 bg-slate-50 border-2 border-slate-100 rounded-3xl font-bold text-sm focus:border-indigo-400 outline-none transition-all" placeholder="Institutional Email" />
              <div className="grid grid-cols-2 gap-4">
                <input required type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full p-5 bg-slate-50 border-2 border-slate-100 rounded-3xl font-bold text-sm focus:border-indigo-400 outline-none transition-all" placeholder="Security Key" />
                <input required type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="w-full p-5 bg-slate-50 border-2 border-slate-100 rounded-3xl font-bold text-sm focus:border-indigo-400 outline-none transition-all" placeholder="Confirm Key" />
              </div>
            </div>
            <button type="submit" className="w-full py-6 bg-indigo-600 text-white rounded-[32px] font-black text-lg shadow-2xl shadow-indigo-100 hover:bg-indigo-700 transition-all transform hover:-translate-y-1 active:scale-95 uppercase tracking-widest mt-6">Request Passport</button>
            <p className="text-center text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] pt-4">Already Enrolled? <button type="button" onClick={() => setMode('login')} className="text-indigo-600 font-black">Authorize</button></p>
          </form>
        )}

        {mode === 'verify' && (
          <form className="space-y-8 text-center animate-in slide-in-from-bottom-4 duration-500" onSubmit={handleVerify}>
            <div className="space-y-3">
              <h2 className="text-3xl font-black text-slate-900 tracking-tighter">Identity Confirmation</h2>
              <div className="p-6 bg-indigo-50 rounded-[32px] border border-indigo-100">
                <p className="text-slate-500 text-[11px] font-medium leading-relaxed">
                  A unique security token was dispatched from <span className="text-indigo-600 font-black underline">redhood45@gmail.com</span> to your inbox: <br/>
                  <span className="text-slate-900 font-black break-all">{email}</span>
                </p>
              </div>
            </div>

            <div className="space-y-6">
              <input 
                required 
                type="text" 
                maxLength={6} 
                value={verifyCode} 
                onChange={(e) => setVerifyCode(e.target.value)} 
                className="w-full p-8 text-center text-5xl tracking-[0.4em] font-black bg-slate-50 border-4 border-slate-100 rounded-[40px] focus:border-indigo-600 focus:bg-white outline-none shadow-inner transition-all placeholder:opacity-20" 
                placeholder="000000" 
              />
              
              <button type="submit" className="w-full py-6 bg-indigo-600 text-white rounded-[32px] font-black text-lg shadow-2xl hover:bg-indigo-700 transition-all uppercase tracking-widest active:scale-95">Verify Identity</button>
              
              <div className="flex flex-col gap-4">
                <div className="flex items-center justify-center gap-2">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Didn't receive the token?</span>
                  <button 
                    type="button" 
                    onClick={handleResendCode} 
                    disabled={resendTimer > 0}
                    className={`text-[10px] font-black uppercase tracking-widest transition-all ${resendTimer > 0 ? 'text-slate-300 cursor-not-allowed' : 'text-indigo-600 hover:text-indigo-400 underline'}`}
                  >
                    {resendTimer > 0 ? `Retry in ${resendTimer}s` : 'Resend Now'}
                  </button>
                </div>
                <button type="button" onClick={() => setMode('signup')} className="text-[9px] text-slate-300 font-bold uppercase tracking-[0.3em] hover:text-slate-500 transition-colors">Return to Registration</button>
              </div>
            </div>
          </form>
        )}

        {mode === 'forgot' && (
          <form className="space-y-8 animate-in fade-in duration-500" onSubmit={handleForgotPassword}>
            <div className="text-center space-y-3">
              <h2 className="text-3xl font-black text-slate-900 tracking-tighter">Access Recovery</h2>
              <p className="text-slate-400 text-xs font-medium px-4 leading-relaxed">Input your institutional email to receive a secure recovery link from <span className="text-indigo-600 font-bold">redhood45@gmail.com</span>.</p>
            </div>
            <input 
              type="email" 
              required 
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full p-6 bg-slate-50 border-2 border-slate-100 rounded-3xl font-bold focus:border-indigo-400 outline-none transition-all" 
              placeholder="Recovery Email" 
            />
            <button type="submit" className="w-full py-6 bg-indigo-600 text-white rounded-[32px] font-black shadow-xl hover:bg-indigo-700 transition-all uppercase tracking-widest">Request Reset</button>
            <button type="button" onClick={() => setMode('login')} className="w-full text-slate-400 font-black text-[10px] uppercase tracking-[0.3em] hover:text-indigo-600 transition-colors">Back to Authorization</button>
          </form>
        )}
      </div>
    </div>
  );
};
