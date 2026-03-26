/**
 * HabitFlow Database Schema (Complete Rebuild)
 * 
 * Run this SQL in your Supabase SQL Editor to set up the tables.
 */

-- 1. Cleanup
DROP TABLE IF EXISTS public.habit_logs CASCADE;
DROP TABLE IF EXISTS public.habits CASCADE;
DROP TABLE IF EXISTS public.users CASCADE;

-- 2. Setup Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 3. Create Tables
-- Note: We use auth.users directly for simplicity in this rebuild, 
-- but you can add a public.users table later if you need custom profile fields.

-- Habits Table
CREATE TABLE public.habits (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    -- AUTO-FILL user_id from the logged-in user's token
    user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL
);

-- Habit Logs Table
CREATE TABLE public.habit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    habit_id UUID NOT NULL REFERENCES public.habits(id) ON DELETE CASCADE,
    completed BOOLEAN DEFAULT false NOT NULL,
    date DATE DEFAULT CURRENT_DATE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
    -- Prevent duplicate logs for the same habit on the same day
    UNIQUE(habit_id, date)
);

-- 4. Performance (Indexes)
CREATE INDEX IF NOT EXISTS habits_user_id_idx ON public.habits (user_id);
CREATE INDEX IF NOT EXISTS habit_logs_habit_id_idx ON public.habit_logs (habit_id);
CREATE INDEX IF NOT EXISTS habit_logs_date_idx ON public.habit_logs (date);

-- 5. Enable Row Level Security (RLS)
ALTER TABLE public.habits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.habit_logs ENABLE ROW LEVEL SECURITY;

-- 6. Create Policies
-- Policies for HABITS
DROP POLICY IF EXISTS "Users can manage their own habits" ON public.habits;
CREATE POLICY "Users can manage their own habits" 
ON public.habits FOR ALL 
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Policies for HABIT_LOGS
DROP POLICY IF EXISTS "Users can manage logs for their own habits" ON public.habit_logs;
CREATE POLICY "Users can manage logs for their own habits" 
ON public.habit_logs FOR ALL 
USING (
    EXISTS (
        SELECT 1 FROM public.habits 
        WHERE public.habits.id = public.habit_logs.habit_id 
        AND public.habits.user_id = auth.uid()
    )
)
WITH CHECK (
    EXISTS (
        SELECT 1 FROM public.habits 
        WHERE public.habits.id = public.habit_logs.habit_id 
        AND public.habits.user_id = auth.uid()
    )
);

-- 7. Refresh Cache
NOTIFY pgrst, 'reload schema';
