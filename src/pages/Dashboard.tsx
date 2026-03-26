import React, { useState, useEffect } from 'react';
import { habitService } from '../services/habitService';
import { useAuth } from '../services/AuthContext';
import HabitCard from '../components/HabitCard';
import { Plus, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const [habits, setHabits] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<any>(null);
  
  const [error, setError] = useState('');
  const [formData, setFormData] = useState({
    title: '',
    description: ''
  });

  const fetchHabits = async () => {
    try {
      setError('');
      const res = await habitService.getHabits();
      
      if (res.data.setupRequired) {
        setError(res.data.error);
        setHabits([]);
      } else {
        setHabits(res.data);
      }
    } catch (err: any) {
      console.error('Error fetching habits:', err);
      const errorMessage = err.response?.data?.error || err.message || 'Failed to fetch habits';
      const errorDetails = err.response?.data?.details;
      setError(errorDetails ? `${errorMessage} (${errorDetails})` : errorMessage);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHabits();
  }, []);

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [habitToDelete, setHabitToDelete] = useState<string | null>(null);

  const handleDeleteClick = (id: string) => {
    setHabitToDelete(id);
    setIsDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    if (!habitToDelete) return;
    try {
      await habitService.deleteHabit(habitToDelete);
      fetchHabits();
      setIsDeleteModalOpen(false);
      setHabitToDelete(null);
    } catch (err: any) {
      console.error(err);
    }
  };

  const handleComplete = async (id: string) => {
    try {
      await habitService.completeHabit(id);
      fetchHabits();
    } catch (err: any) {
      console.error(err);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    console.log('Submitting habit form...', formData);
    setError('');
    setSubmitting(true);
    try {
      if (editingHabit) {
        console.log('Updating habit:', editingHabit.id);
        await habitService.updateHabit(editingHabit.id, formData);
      } else {
        console.log('Creating new habit');
        await habitService.createHabit(formData);
      }
      console.log('Habit saved successfully');
      setIsModalOpen(false);
      setEditingHabit(null);
      setFormData({ title: '', description: '' });
      fetchHabits();
    } catch (err: any) {
      console.error('Error saving habit:', err);
      const errorMessage = err.response?.data?.error || err.message || 'Failed to save habit';
      const errorDetails = err.response?.data?.details;
      setError(errorDetails ? `${errorMessage} (${errorDetails})` : errorMessage);
    } finally {
      setSubmitting(false);
    }
  };

  const openEditModal = (habit: any) => {
    setEditingHabit(habit);
    setFormData({
      title: habit.title,
      description: habit.description || ''
    });
    setIsModalOpen(true);
  };

  const completionRate = habits.length > 0 
    ? Math.round((habits.filter((h: any) => h.completed_today).length / habits.length) * 100)
    : 0;

  return (
    <div className="min-h-screen bg-slate-50 pb-24 md:pt-20">
      <div className="max-w-5xl mx-auto px-6 py-8">
        {error && (
          <div className="mb-10 p-6 bg-red-50 border border-red-200 rounded-3xl text-red-700">
            <div className="flex items-start gap-4">
              <div className="bg-red-100 p-2 rounded-xl">
                <Plus className="w-6 h-6 rotate-45 text-red-600" />
              </div>
              <div className="flex-1">
                <p className="font-bold text-lg mb-1">Database Error</p>
                <p className="text-sm opacity-90 mb-4">{error}</p>
                
                {(error.includes("public.habits") || error.includes("public.habit_logs") || error.includes("table exists") || error.includes("relation") || error.includes("column")) && (
                  <div className="bg-white/60 backdrop-blur-sm p-5 rounded-2xl border border-red-100">
                    <p className="text-sm font-bold text-red-800 mb-2 uppercase tracking-tight">Action Required: Update Database</p>
                    <p className="text-sm text-red-700 mb-4 leading-relaxed">
                      {error.includes("user_id") ? (
                        <>Your <code>habits</code> table is missing the <code>user_id</code> column. This is required for security and multi-user support.</>
                      ) : (
                        <>It looks like your Supabase tables haven't been created yet or are out of date.</>
                      )}
                    </p>
                    <div className="bg-slate-900 text-slate-50 p-4 rounded-xl mb-6 font-mono text-xs overflow-x-auto">
                      {error.includes("user_id") ? (
                        <code>ALTER TABLE public.habits ADD COLUMN user_id UUID REFERENCES auth.users(id);</code>
                      ) : (
                        <code>-- Run the full supabase_schema.sql</code>
                      )}
                    </div>
                    <ol className="text-sm text-red-700 space-y-2 mb-6 list-decimal list-inside">
                      <li>Open your <strong>Supabase Dashboard</strong></li>
                      <li>Go to the <strong>SQL Editor</strong></li>
                      <li>{error.includes("user_id") ? "Paste the ALTER TABLE command above and click Run" : "Copy the contents of supabase_schema.sql and click Run"}</li>
                      <li>Run <code>NOTIFY pgrst, 'reload schema';</code> to refresh the cache</li>
                    </ol>
                    <div className="flex flex-wrap gap-3">
                      <button 
                        onClick={() => window.open('https://app.supabase.com', '_blank')}
                        className="px-5 py-2.5 bg-red-600 text-white rounded-xl font-bold hover:bg-red-700 transition-all shadow-lg shadow-red-200"
                      >
                        Open Supabase
                      </button>
                      <button 
                        onClick={() => fetchHabits()}
                        className="px-5 py-2.5 bg-white text-red-600 border border-red-200 rounded-xl font-bold hover:bg-red-50 transition-all"
                      >
                        I've run the SQL, Refresh
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 mb-2">
              Hello, {user?.email?.split('@')[0]} 👋
            </h1>
            <p className="text-slate-500">Track your progress and build a better you.</p>
          </div>
          
          <button 
            onClick={() => {
              console.log('Opening create modal');
              setEditingHabit(null);
              setFormData({ title: '', description: '' });
              setIsModalOpen(true);
            }}
            className="flex items-center justify-center gap-2 bg-indigo-600 text-white px-6 py-3 rounded-2xl font-bold shadow-lg shadow-indigo-200 hover:bg-indigo-700 transition-all active:scale-95"
          >
            <Plus className="w-5 h-5" />
            <span>New Habit</span>
          </button>
        </div>

        {/* Stats Summary */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
          <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100">
            <p className="text-sm font-medium text-slate-500 mb-1">Total Habits</p>
            <p className="text-3xl font-bold text-slate-900">{habits.length}</p>
          </div>
          <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100">
            <p className="text-sm font-medium text-slate-500 mb-1">Today's Progress</p>
            <div className="flex items-end gap-2">
              <p className="text-3xl font-bold text-slate-900">{completionRate}%</p>
              <div className="w-full bg-slate-100 h-2 rounded-full mb-2 overflow-hidden">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: `${completionRate}%` }}
                  className="h-full bg-emerald-500"
                />
              </div>
            </div>
          </div>
          <div className="bg-indigo-600 p-6 rounded-3xl shadow-lg shadow-indigo-100 text-white relative overflow-hidden">
            <Sparkles className="absolute -right-2 -top-2 w-24 h-24 text-white/10 rotate-12" />
            <p className="text-sm font-medium text-white/80 mb-1">Active Streaks</p>
            <p className="text-3xl font-bold">{habits.filter((h: any) => h.current_streak > 0).length}</p>
          </div>
        </div>

        {/* Habits Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-48 bg-white rounded-2xl animate-pulse border border-slate-100" />
            ))}
          </div>
        ) : habits.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {habits.map((habit: any) => (
              <HabitCard 
                key={habit.id} 
                habit={habit} 
                onComplete={handleComplete}
                onDelete={handleDeleteClick}
                onEdit={openEditModal}
              />
            ))}
          </div>
        ) : (
          <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-slate-200">
            <div className="bg-slate-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
              <Plus className="text-slate-400" />
            </div>
            <h3 className="text-lg font-semibold text-slate-800 mb-1">No habits yet</h3>
            <p className="text-slate-500 mb-6">Start your journey by adding your first habit.</p>
            <button 
              onClick={() => {
                setEditingHabit(null);
                setFormData({ title: '', description: '' });
                setIsModalOpen(true);
              }}
              className="text-indigo-600 font-bold hover:underline"
            >
              Create Habit
            </button>
          </div>
        )}
      </div>

      {/* Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => {
              console.log('Backdrop clicked, closing modal');
              setIsModalOpen(false);
            }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-slate-900/40 backdrop-blur-sm"
          >
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              onClick={(e) => e.stopPropagation()}
              className="relative bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden"
            >
              <div className="p-8">
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-2xl font-bold text-slate-900">
                    {editingHabit ? 'Edit Habit' : 'Create New Habit'}
                  </h2>
                  <button 
                    onClick={() => setIsModalOpen(false)}
                    className="p-2 hover:bg-slate-100 rounded-full transition-colors"
                  >
                    <Plus className="w-6 h-6 rotate-45 text-slate-400" />
                  </button>
                </div>
                {error && (
                  <div className="bg-red-50 text-red-600 p-4 rounded-2xl text-sm mb-6 font-medium border border-red-100">
                    {error}
                  </div>
                )}
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-1.5">Habit Title</label>
                    <input 
                      required
                      type="text"
                      value={formData.title}
                      onChange={e => setFormData({...formData, title: e.target.value})}
                      placeholder="e.g. Morning Meditation"
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-1.5">Description (Optional)</label>
                    <textarea 
                      value={formData.description}
                      onChange={e => setFormData({...formData, description: e.target.value})}
                      placeholder="Why is this important?"
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all resize-none h-24"
                    />
                  </div>
                  <div className="flex gap-3 pt-4">
                    <button 
                      type="button"
                      onClick={() => setIsModalOpen(false)}
                      className="flex-1 px-6 py-3 rounded-xl font-bold text-slate-600 hover:bg-slate-50 transition-colors"
                    >
                      Cancel
                    </button>
                    <button 
                      type="submit"
                      disabled={submitting}
                      className="flex-1 bg-indigo-600 text-white px-6 py-3 rounded-xl font-bold hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {submitting ? 'Saving...' : (editingHabit ? 'Save Changes' : 'Create Habit')}
                    </button>
                  </div>
                </form>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {isDeleteModalOpen && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-6">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsDeleteModalOpen(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-sm bg-white rounded-3xl shadow-2xl p-8 text-center"
            >
              <div className="w-16 h-16 bg-red-50 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4">
                <Plus className="w-8 h-8 rotate-45" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-2">Delete Habit?</h3>
              <p className="text-slate-500 mb-8">This action cannot be undone. All progress for this habit will be lost.</p>
              <div className="flex gap-3">
                <button 
                  onClick={() => setIsDeleteModalOpen(false)}
                  className="flex-1 px-6 py-3 rounded-xl font-bold text-slate-600 hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button 
                  onClick={confirmDelete}
                  className="flex-1 bg-red-600 text-white px-6 py-3 rounded-xl font-bold hover:bg-red-700 transition-colors"
                >
                  Delete
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Dashboard;
