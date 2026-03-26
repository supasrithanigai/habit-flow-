import React, { useState } from 'react';
import { supabase } from '../services/supabase';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, Mail, Lock, User, ArrowRight } from 'lucide-react';
import { motion } from 'motion/react';

const Signup: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [resending, setResending] = useState(false);
  const navigate = useNavigate();

  const handleResend = async () => {
    setResending(true);
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: email,
    });
    if (error) setError(error.message);
    else setSuccess('Confirmation email resent! Please check your inbox.');
    setResending(false);
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');
    
    try {
      const { data, error } = await supabase.auth.signUp({ email, password });
      
      if (error) {
        const msg = error.message.toLowerCase();
        if (msg.includes('rate limit')) {
          setError('Too many sign-up attempts. Please wait a few minutes before trying again.');
        } else if (msg.includes('error sending confirmation email')) {
          setError('Supabase failed to send the confirmation email. This usually happens when the daily email limit is reached or SMTP is not configured.');
        } else {
          setError(error.message);
        }
      } else if (data.user && !data.session) {
        // Email confirmation is likely required
        setSuccess('Account created! Please check your email for a confirmation link.');
      } else if (data.session) {
        // User is logged in immediately
        navigate('/');
      }
    } catch (err: any) {
      setError(err.message || 'An unexpected error occurred during signup.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-indigo-600 flex items-center justify-center p-6 relative overflow-hidden">
      <div className="absolute top-0 left-0 w-96 h-96 bg-white/10 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2" />
      <div className="absolute bottom-0 right-0 w-96 h-96 bg-indigo-400/20 rounded-full blur-3xl translate-x-1/2 translate-y-1/2" />

      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white w-full max-w-md rounded-[2.5rem] shadow-2xl p-10 relative z-10"
      >
        <div className="flex items-center justify-center gap-2 mb-8 text-indigo-600">
          <CheckCircle2 className="w-10 h-10" />
          <span className="text-3xl font-black tracking-tight">HabitFlow</span>
        </div>

        <h2 className="text-2xl font-bold text-slate-900 mb-2 text-center">Create Account</h2>
        <p className="text-slate-500 text-center mb-8">Start your journey to better habits.</p>

        {error && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-red-50 border border-red-200 p-6 rounded-[2rem] mb-8"
          >
            <div className="flex items-start gap-3">
              <div className="bg-red-100 p-2 rounded-full">
                <Mail className="w-5 h-5 text-red-600" />
              </div>
              <div className="flex-1">
                <h3 className="text-red-900 font-bold mb-1">Authentication Issue</h3>
                <p className="text-red-700 text-sm leading-relaxed">{error}</p>
                
                {error.toLowerCase().includes('provider is not enabled') && (
                  <div className="mt-4 space-y-3">
                    <div className="bg-white/50 p-4 rounded-2xl border border-red-100">
                      <p className="text-red-900 font-bold text-xs uppercase tracking-wider mb-2">Required Action:</p>
                      <ol className="text-xs text-red-800 space-y-2 list-decimal ml-4">
                        <li>Open your <b>Supabase Dashboard</b></li>
                        <li>Go to <b>Authentication → Providers → Google</b></li>
                        <li>Turn <b>ON</b> the Google provider</li>
                        <li>Click <b>Save</b></li>
                      </ol>
                    </div>
                    <button 
                      onClick={() => { setError(''); setLoading(false); }}
                      className="w-full bg-red-600 text-white py-3 rounded-xl font-bold text-sm hover:bg-red-700 transition-all"
                    >
                      I've enabled it, try again
                    </button>
                  </div>
                )}

                {error.toLowerCase().includes('error sending confirmation email') && (
                  <div className="mt-4 space-y-3">
                    <div className="bg-white/50 p-4 rounded-2xl border border-red-100">
                      <p className="text-red-900 font-bold text-xs uppercase tracking-wider mb-2">Required Action:</p>
                      <ol className="text-xs text-red-800 space-y-2 list-decimal ml-4">
                        <li>Open your <b>Supabase Dashboard</b></li>
                        <li>Go to <b>Authentication → Providers → Email</b></li>
                        <li>Turn <b>OFF</b> "Confirm Email"</li>
                        <li>Click <b>Save</b></li>
                      </ol>
                    </div>
                    <button 
                      onClick={() => { setError(''); setLoading(false); }}
                      className="w-full bg-red-600 text-white py-3 rounded-xl font-bold text-sm hover:bg-red-700 transition-all"
                    >
                      I've updated my settings, try again
                    </button>
                  </div>
                )}

                {error.toLowerCase().includes('rate limit') && (
                  <div className="mt-4">
                    <button 
                      onClick={() => { setError(''); setLoading(false); }}
                      className="w-full bg-red-600 text-white py-3 rounded-xl font-bold text-sm hover:bg-red-700 transition-all"
                    >
                      Try again now
                    </button>
                    <p className="mt-2 text-[10px] text-red-500 text-center font-medium uppercase">
                      Tip: Increase rate limits in Supabase settings
                    </p>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}

        {success && (
          <div className="bg-emerald-50 text-emerald-600 p-4 rounded-2xl text-sm mb-6 font-medium border border-emerald-100">
            <p>{success}</p>
            {success.includes('confirmation link') && (
              <button 
                onClick={handleResend}
                disabled={resending}
                className="block mt-2 text-indigo-600 hover:underline font-bold"
              >
                {resending ? 'Sending...' : 'Did not get it? Resend email'}
              </button>
            )}
          </div>
        )}

        <form onSubmit={handleSignup} className="space-y-5">
          <div className="relative">
            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input 
              required
              type="email"
              placeholder="Email address"
              value={email}
              onChange={e => setEmail(e.target.value)}
              className="w-full pl-12 pr-4 py-4 bg-slate-50 rounded-2xl border border-slate-100 focus:ring-2 focus:ring-indigo-500 focus:bg-white outline-none transition-all"
            />
          </div>
          <div className="relative">
            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input 
              required
              type="password"
              placeholder="Create password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              className="w-full pl-12 pr-4 py-4 bg-slate-50 rounded-2xl border border-slate-100 focus:ring-2 focus:ring-indigo-500 focus:bg-white outline-none transition-all"
            />
          </div>

          <button 
            disabled={loading}
            className="w-full bg-indigo-600 text-white py-4 rounded-2xl font-bold text-lg shadow-lg shadow-indigo-200 hover:bg-indigo-700 transition-all active:scale-95 flex items-center justify-center gap-2"
          >
            {loading ? 'Creating account...' : (
              <>
                <span>Get Started</span>
                <ArrowRight className="w-5 h-5" />
              </>
            )}
          </button>
        </form>

        <div className="mt-6 relative">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-slate-100"></div>
          </div>
          <div className="relative flex justify-center text-sm">
            <span className="px-2 bg-white text-slate-400 font-medium uppercase tracking-wider text-[10px]">Or continue with</span>
          </div>
        </div>

        <button 
          onClick={async () => {
            const { error } = await supabase.auth.signInWithOAuth({
              provider: 'google',
              options: {
                redirectTo: window.location.origin
              }
            });
            if (error) setError(error.message);
          }}
          className="w-full mt-6 bg-white border border-slate-200 text-slate-700 py-4 rounded-2xl font-bold text-lg hover:bg-slate-50 transition-all active:scale-95 flex items-center justify-center gap-3"
        >
          <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" className="w-5 h-5" alt="Google" />
          <span>Sign up with Google</span>
        </button>

        <p className="mt-8 text-center text-slate-500 font-medium">
          Already have an account?{' '}
          <Link to="/login" className="text-indigo-600 hover:underline">Sign in</Link>
        </p>

        <div className="mt-8 pt-6 border-t border-slate-100 text-center">
          <button 
            onClick={() => {
              setError('Supabase SMTP Error: This happens when the daily email limit is reached. To fix it, go to your Supabase Dashboard > Authentication > Providers > Email and turn OFF "Confirm Email".');
            }}
            className="text-[10px] text-slate-400 uppercase tracking-widest font-bold hover:text-indigo-600 transition-all"
          >
            Troubleshoot Auth Issues
          </button>
        </div>
      </motion.div>
    </div>
  );
};

export default Signup;
