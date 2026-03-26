import React, { useState } from 'react';
import { supabase } from '../services/supabase';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, Mail, Lock, ArrowRight } from 'lucide-react';
import { motion } from 'motion/react';

const Login: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const [resending, setResending] = useState(false);
  const [resendSuccess, setResendSuccess] = useState('');

  const handleResend = async () => {
    setResending(true);
    setResendSuccess('');
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: email,
    });
    if (error) {
      if (error.message.toLowerCase().includes('error sending confirmation email')) {
        setError('Failed to resend email. Supabase email limits might be reached. Try disabling "Confirm Email" in Supabase settings.');
      } else {
        setError(error.message);
      }
    } else {
      setResendSuccess('Confirmation email resent!');
    }
    setResending(false);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        const msg = error.message.toLowerCase();
        if (msg.includes('email not confirmed') || msg.includes('confirm your email')) {
          setError('Your email is not confirmed yet. Please check your inbox for the confirmation link.');
        } else if (msg.includes('rate limit')) {
          setError('Too many attempts. Please wait a few minutes before trying again.');
        } else {
          setError(error.message);
        }
      } else {
        navigate('/');
      }
    } catch (err: any) {
      setError(err.message || 'An unexpected error occurred during login.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white flex flex-col md:flex-row overflow-hidden">
      {/* Left Side: Brand/Marketing */}
      <div className="hidden md:flex md:w-1/2 bg-indigo-600 p-12 flex-col justify-between relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-full opacity-20">
          <div className="absolute top-[-10%] left-[-10%] w-[60%] h-[60%] bg-white rounded-full blur-[120px]" />
          <div className="absolute bottom-[-10%] right-[-10%] w-[60%] h-[60%] bg-indigo-400 rounded-full blur-[120px]" />
        </div>
        
        <motion.div 
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="relative z-10 flex items-center gap-3 text-white"
        >
          <CheckCircle2 className="w-10 h-10" />
          <span className="text-3xl font-black tracking-tighter">HabitFlow</span>
        </motion.div>

        <div className="relative z-10">
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-6xl lg:text-7xl font-bold text-white leading-[0.9] tracking-tighter mb-6"
          >
            MASTER YOUR <br />
            <span className="text-indigo-200 italic">DAILY FLOW.</span>
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="text-indigo-100 text-lg max-w-md font-medium leading-relaxed"
          >
            Join thousands of high-performers tracking their habits and building unstoppable streaks.
          </motion.p>
        </div>

        <div className="relative z-10 flex gap-8">
          <div className="text-white/60 text-[10px] uppercase tracking-[0.2em] font-bold">
            © 2026 HabitFlow Inc.
          </div>
          <div className="text-white/60 text-[10px] uppercase tracking-[0.2em] font-bold">
            Privacy Policy
          </div>
        </div>
      </div>

      {/* Right Side: Login Form */}
      <div className="flex-1 flex items-center justify-center p-8 md:p-16 bg-slate-50/50">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md"
        >
          <div className="md:hidden flex items-center gap-2 mb-12 text-indigo-600">
            <CheckCircle2 className="w-8 h-8" />
            <span className="text-2xl font-black tracking-tighter">HabitFlow</span>
          </div>

          <div className="mb-10">
            <h2 className="text-4xl font-bold text-slate-900 tracking-tight mb-3">Welcome back</h2>
            <p className="text-slate-500 font-medium">Enter your details to access your dashboard.</p>
          </div>

          {error && (
            <motion.div 
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className="mb-8 overflow-hidden"
            >
              <div className="bg-red-50 border border-red-100 p-5 rounded-3xl">
                <div className="flex gap-3">
                  <Mail className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <p className="text-red-800 text-sm font-semibold leading-tight mb-1">Authentication Issue</p>
                    <p className="text-red-600/80 text-xs leading-relaxed">{error}</p>
                    
                    {error.toLowerCase().includes('provider is not enabled') && (
                      <div className="mt-4 pt-4 border-t border-red-100 space-y-3">
                        <div className="bg-white/50 p-3 rounded-xl">
                          <p className="text-[10px] font-bold text-red-900 uppercase tracking-wider mb-1">Required Action:</p>
                          <p className="text-[11px] text-red-800 leading-snug">Enable the Google provider in your Supabase Dashboard under Authentication → Providers.</p>
                        </div>
                        <button 
                          onClick={() => { setError(''); setLoading(false); }}
                          className="w-full bg-red-600 text-white py-2.5 rounded-xl font-bold text-xs hover:bg-red-700 transition-all"
                        >
                          I've enabled it, try again
                        </button>
                      </div>
                    )}

                    {error.toLowerCase().includes('error sending confirmation email') && (
                      <div className="mt-4 pt-4 border-t border-red-100 space-y-3">
                        <div className="bg-white/50 p-3 rounded-xl">
                          <p className="text-[10px] font-bold text-red-900 uppercase tracking-wider mb-1">Quick Fix:</p>
                          <p className="text-[11px] text-red-800 leading-snug">Disable "Confirm Email" in your Supabase Auth settings to skip verification.</p>
                        </div>
                        <button 
                          onClick={() => { setError(''); setLoading(false); }}
                          className="w-full bg-red-600 text-white py-2.5 rounded-xl font-bold text-xs hover:bg-red-700 transition-all"
                        >
                          Try again after saving
                        </button>
                      </div>
                    )}

                    {(error.toLowerCase().includes('email not confirmed') || error.toLowerCase().includes('confirm your email')) && (
                      <div className="mt-4 pt-4 border-t border-red-100 space-y-2">
                        <button 
                          onClick={handleResend}
                          disabled={resending}
                          className="w-full bg-indigo-600 text-white py-2.5 rounded-xl font-bold text-xs hover:bg-indigo-700 transition-all disabled:opacity-50"
                        >
                          {resending ? 'Sending...' : 'Resend confirmation email'}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {resendSuccess && (
            <motion.div 
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-emerald-50 border border-emerald-100 p-4 rounded-2xl text-emerald-700 text-sm font-medium mb-8"
            >
              {resendSuccess}
            </motion.div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-400 uppercase tracking-widest ml-1">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300" />
                <input 
                  required
                  type="email"
                  placeholder="name@company.com"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  className="w-full pl-12 pr-4 py-4 bg-white rounded-2xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all font-medium text-slate-900 placeholder:text-slate-300"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between items-center px-1">
                <label className="text-xs font-bold text-slate-400 uppercase tracking-widest">Password</label>
                <button type="button" className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider hover:text-indigo-700">Forgot?</button>
              </div>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300" />
                <input 
                  required
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  className="w-full pl-12 pr-4 py-4 bg-white rounded-2xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all font-medium text-slate-900 placeholder:text-slate-300"
                />
              </div>
            </div>

            <button 
              disabled={loading}
              className="w-full bg-indigo-600 text-white py-4 rounded-2xl font-bold text-lg shadow-xl shadow-indigo-100 hover:bg-indigo-700 transition-all active:scale-[0.98] disabled:opacity-70 flex items-center justify-center gap-2 mt-4"
            >
              {loading ? 'Authenticating...' : (
                <>
                  <span>Sign in to HabitFlow</span>
                  <ArrowRight className="w-5 h-5" />
                </>
              )}
            </button>
          </form>

          <div className="mt-8 relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-100"></div>
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-4 bg-slate-50/50 text-slate-400 font-bold uppercase tracking-[0.2em] text-[9px]">Secure social login</span>
            </div>
          </div>

          <button 
            onClick={async () => {
              const { error } = await supabase.auth.signInWithOAuth({
                provider: 'google',
                options: { redirectTo: window.location.origin }
              });
              if (error) setError(error.message);
            }}
            className="w-full mt-6 bg-white border border-slate-200 text-slate-700 py-4 rounded-2xl font-bold text-sm hover:bg-slate-50 transition-all active:scale-[0.98] flex items-center justify-center gap-3"
          >
            <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" className="w-5 h-5" alt="Google" />
            <span>Continue with Google</span>
          </button>

          <p className="mt-10 text-center text-slate-500 font-medium text-sm">
            New to HabitFlow?{' '}
            <Link to="/signup" className="text-indigo-600 font-bold hover:underline">Create an account</Link>
          </p>

          <div className="mt-12 pt-8 border-t border-slate-100 flex justify-center">
            <button 
              onClick={() => {
                setError('Supabase SMTP Error: This happens when the daily email limit is reached. To fix it, go to your Supabase Dashboard > Authentication > Providers > Email and turn OFF "Confirm Email".');
              }}
              className="text-[9px] text-slate-300 uppercase tracking-[0.2em] font-black hover:text-indigo-400 transition-all flex items-center gap-2"
            >
              <div className="w-1 h-1 bg-slate-300 rounded-full" />
              Troubleshoot Auth Issues
            </button>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default Login;
