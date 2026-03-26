import React from 'react';
import { motion } from 'motion/react';
import { CheckCircle2, Flame, Trash2, Edit2, Activity } from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface HabitCardProps {
  habit: any;
  onComplete: (id: string) => void;
  onDelete: (id: string) => void;
  onEdit: (habit: any) => void;
}

const HabitCard: React.FC<HabitCardProps> = ({ habit, onComplete, onDelete, onEdit }) => {
  return (
    <motion.div 
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100 hover:shadow-md transition-shadow group"
    >
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-semibold text-slate-800">{habit.title}</h3>
            <p className="text-xs text-slate-500">Habit</p>
          </div>
        </div>

        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button 
            onClick={() => onEdit(habit)}
            className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
          >
            <Edit2 className="w-4 h-4" />
          </button>
          <button 
            onClick={() => onDelete(habit.id)}
            className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {habit.description && (
        <p className="text-sm text-slate-600 mb-4 line-clamp-2">{habit.description}</p>
      )}

      <div className="flex items-center justify-between mt-auto">
        <div className="flex items-center gap-1.5 bg-orange-50 text-orange-700 px-2.5 py-1 rounded-full text-xs font-bold">
          <Flame className="w-3.5 h-3.5 fill-orange-500" />
          <span>{habit.current_streak} Day Streak</span>
        </div>

        <button
          disabled={habit.completed_today}
          onClick={() => onComplete(habit.id)}
          className={cn(
            "flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all",
            habit.completed_today 
              ? "bg-emerald-50 text-emerald-600 cursor-default" 
              : "bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm hover:shadow active:scale-95"
          )}
        >
          {habit.completed_today ? (
            <>
              <CheckCircle2 className="w-4 h-4" />
              <span>Done</span>
            </>
          ) : (
            <span>Complete</span>
          )}
        </button>
      </div>
    </motion.div>
  );
};

export default HabitCard;
