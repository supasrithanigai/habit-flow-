import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../services/AuthContext';
import { LayoutDashboard, BarChart3, LogOut, CheckCircle2 } from 'lucide-react';

const Navbar: React.FC = () => {
  const { user, signOut } = useAuth();
  const location = useLocation();

  if (!user) return null;

  const isActive = (path: string) => location.pathname === path;

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white/80 backdrop-blur-md border-t border-slate-200 px-6 py-3 md:top-0 md:bottom-auto md:border-t-0 md:border-b z-50">
      <div className="max-w-5xl mx-auto flex items-center justify-between">
        <Link to="/" className="hidden md:flex items-center gap-2 font-bold text-xl text-indigo-600">
          <CheckCircle2 className="w-6 h-6" />
          <span>HabitFlow</span>
        </Link>

        <div className="flex items-center gap-8 w-full md:w-auto justify-around md:justify-end">
          <Link 
            to="/" 
            className={`flex flex-col md:flex-row items-center gap-1 md:gap-2 transition-colors ${isActive('/') ? 'text-indigo-600' : 'text-slate-500 hover:text-indigo-500'}`}
          >
            <LayoutDashboard className="w-5 h-5" />
            <span className="text-[10px] md:text-sm font-medium">Dashboard</span>
          </Link>
          
          <Link 
            to="/analytics" 
            className={`flex flex-col md:flex-row items-center gap-1 md:gap-2 transition-colors ${isActive('/analytics') ? 'text-indigo-600' : 'text-slate-500 hover:text-indigo-500'}`}
          >
            <BarChart3 className="w-5 h-5" />
            <span className="text-[10px] md:text-sm font-medium">Analytics</span>
          </Link>

          <button 
            onClick={() => signOut()}
            className="flex flex-col md:flex-row items-center gap-1 md:gap-2 text-slate-500 hover:text-red-500 transition-colors"
          >
            <LogOut className="w-5 h-5" />
            <span className="text-[10px] md:text-sm font-medium">Logout</span>
          </button>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
