import express from "express";
import { createServer as createViteServer } from "vite";
import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";
import { format, subDays, isSameDay, parseISO, differenceInDays } from "date-fns";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Supabase Client Setup
let supabaseClient: any = null;

const getSupabase = () => {
  if (!supabaseClient) {
    const supabaseUrl = process.env.SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_ANON_KEY;
    
    if (!supabaseUrl || !supabaseKey || supabaseUrl.includes("your-project") || supabaseKey.includes("your-anon-key")) {
      throw new Error("SUPABASE_URL and SUPABASE_ANON_KEY environment variables are required and must be valid. Please set them in AI Studio Secrets.");
    }
    
    supabaseClient = createClient(supabaseUrl, supabaseKey);
  }
  return supabaseClient;
};

// Middleware to verify Supabase Auth Token
const authenticateUser = async (req: any, res: any, next: any) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      console.error("Auth Error: No token provided");
      return res.status(401).json({ error: "No token provided" });
    }

    const token = authHeader.split(" ")[1];
    const supabase = getSupabase();
    const { data: { user }, error } = await supabase.auth.getUser(token);

    if (error || !user) {
      console.error("Auth Error: Invalid token or user not found", error);
      return res.status(401).json({ error: "Invalid token" });
    }

    req.user = user;
    next();
  } catch (err: any) {
    console.error("Auth Middleware Exception:", err.message);
    res.status(500).json({ error: `Authentication service error: ${err.message}` });
  }
};

// --- API ROUTES ---

// 1. Get all habits for user
app.get("/api/habits", authenticateUser, async (req: any, res) => {
  try {
    const supabase = getSupabase();
    let { data: habits, error } = await supabase
      .from("habits")
      .select("*, habit_logs(date, completed)")
      .eq("user_id", req.user.id)
      .order("created_at", { ascending: false });

    // Fallback if relationship is not found in schema cache
    if (error && error.message.includes("relationship")) {
      console.warn("Relationship not found in cache, trying separate fetches...");
      const { data: habitsOnly, error: habitsError } = await supabase
        .from("habits")
        .select("*")
        .eq("user_id", req.user.id)
        .order("created_at", { ascending: false });
      
      if (habitsError) {
        console.error("Fallback Habits Fetch Error:", JSON.stringify(habitsError, null, 2));
        throw habitsError;
      }

      const { data: logs, error: logsError } = await supabase
        .from("habit_logs")
        .select("habit_id, date, completed");
      
      if (logsError) {
        console.error("Fallback Logs Fetch Error:", JSON.stringify(logsError, null, 2));
        throw logsError;
      }

      habits = (habitsOnly || []).map(h => ({
        ...h,
        habit_logs: (logs || []).filter(l => l.habit_id === h.id)
      }));
      error = null;
    }

    if (error) {
      console.error("Supabase Select Error:", JSON.stringify(error, null, 2));
      
      // Handle missing column error gracefully
      if (error.message.includes("column") && error.message.includes("user_id")) {
        return res.status(200).json({ 
          error: "Database schema out of date. Missing 'user_id' column in 'habits' table.",
          setupRequired: true,
          habits: [] 
        });
      }

      return res.status(500).json({ 
        error: error.message,
        details: error.hint || "Check if the 'habits' table exists in your Supabase database and if the UUID extension is enabled."
      });
    }

    // Calculate streaks for each habit
    const habitsWithStreaks = habits.map((habit: any) => {
      const logs = habit.habit_logs
        .filter((l: any) => l.completed === true)
        .map((l: any) => parseISO(l.date))
        .sort((a: any, b: any) => b - a);
      
      let streak = 0;
      let today = new Date();
      today.setHours(0, 0, 0, 0);
      
      let lastDate = today;
      let completedToday = logs.some((d: any) => isSameDay(d, today));
      
      if (!completedToday) {
          lastDate = subDays(today, 1);
      }

      for (let i = 0; i < logs.length; i++) {
          const logDate = logs[i];
          logDate.setHours(0,0,0,0);
          
          const diff = differenceInDays(lastDate, logDate);
          
          if (diff === 0 || diff === 1) {
              streak++;
              lastDate = logDate;
          } else if (diff > 1) {
              break;
          }
      }

      return {
        ...habit,
        current_streak: streak,
        completed_today: completedToday
      };
    });

    res.json(habitsWithStreaks);
  } catch (err: any) {
    console.error("Fetch Habits Exception:", err.message);
    res.status(500).json({ error: err.message });
  }
});

// 2. Create habit
app.post("/api/create-habit", authenticateUser, async (req: any, res) => {
  try {
    const { title, description } = req.body;
    console.log(`Creating habit for user ${req.user.id}:`, { title });
    
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from("habits")
      .insert([{ 
          user_id: req.user.id, 
          title, 
          description
      }])
      .select();

    if (error) {
      console.error("Supabase Insert Error:", JSON.stringify(error, null, 2));
      
      // Check if it's a foreign key error (user doesn't exist in public.users)
      if (error.code === '23503' && error.details?.includes('users')) {
        // Try to sync the user manually
        const { error: syncError } = await supabase
          .from("users")
          .insert([{ id: req.user.id, email: req.user.email }])
          .select();
        
        if (!syncError) {
          // Retry the insert once
          const { data: retryData, error: retryError } = await supabase
            .from("habits")
            .insert([{ user_id: req.user.id, title, description }])
            .select();
          
          if (!retryError && retryData && retryData.length > 0) {
            return res.json(retryData[0]);
          }
        }
      }

      return res.status(500).json({ 
        error: error.message,
        details: error.hint || "Check if the 'habits' table exists. If you just created the tables, you might need to sign out and sign back in to sync your user profile."
      });
    }
    
    if (!data || data.length === 0) {
      return res.status(500).json({ error: "Failed to retrieve created habit. Check RLS policies." });
    }

    res.json(data[0]);
  } catch (err: any) {
    console.error("Create Habit Exception:", err.message);
    res.status(500).json({ error: err.message });
  }
});

// 3. Update habit
app.put("/api/update-habit/:id", authenticateUser, async (req: any, res) => {
  try {
    const { title, description } = req.body;
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from("habits")
      .update({ title, description })
      .eq("id", req.params.id)
      .eq("user_id", req.user.id)
      .select();

    if (error) {
      console.error("Supabase Update Error:", JSON.stringify(error, null, 2));
      return res.status(500).json({ error: error.message });
    }
    
    if (!data || data.length === 0) {
      return res.status(404).json({ error: "Habit not found or unauthorized" });
    }

    res.json(data[0]);
  } catch (err: any) {
    console.error("Update Habit Exception:", err.message);
    res.status(500).json({ error: err.message });
  }
});

// 4. Delete habit
app.delete("/api/delete-habit/:id", authenticateUser, async (req: any, res) => {
  try {
    const supabase = getSupabase();
    const { error } = await supabase
      .from("habits")
      .delete()
      .eq("id", req.params.id)
      .eq("user_id", req.user.id);

    if (error) {
      console.error("Supabase Delete Error:", JSON.stringify(error, null, 2));
      return res.status(500).json({ error: error.message });
    }
    res.json({ message: "Habit deleted" });
  } catch (err: any) {
    console.error("Delete Habit Exception:", err.message);
    res.status(500).json({ error: err.message });
  }
});

// 5. Complete habit for today
app.post("/api/complete-habit/:habit_id", authenticateUser, async (req: any, res) => {
  try {
    const today = format(new Date(), "yyyy-MM-dd");
    const supabase = getSupabase();
    
    // Check if already completed
    const { data: existing, error: checkError } = await supabase
      .from("habit_logs")
      .select()
      .eq("habit_id", req.params.habit_id)
      .eq("date", today)
      .maybeSingle();

    if (checkError) {
      console.error("Supabase Check Log Error:", JSON.stringify(checkError, null, 2));
      return res.status(500).json({ error: checkError.message });
    }

    if (existing) return res.status(400).json({ error: "Already completed today" });

    const { data, error } = await supabase
      .from("habit_logs")
      .insert([{ 
          habit_id: req.params.habit_id, 
          date: today,
          completed: true
      }])
      .select();

    if (error) {
      console.error("Supabase Insert Log Error:", JSON.stringify(error, null, 2));
      return res.status(500).json({ error: error.message });
    }
    res.json(data[0]);
  } catch (err: any) {
    console.error("Complete Habit Exception:", err.message);
    res.status(500).json({ error: err.message });
  }
});

// 6. Analytics
app.get("/api/analytics", authenticateUser, async (req: any, res) => {
  try {
    const supabase = getSupabase();
    const { data: habits, error: habitsError } = await supabase.from("habits").select("id").eq("user_id", req.user.id);
    if (habitsError) throw habitsError;
    
    // Get logs for user's habits
    const habitIds = habits?.map(h => h.id) || [];
    const { data: logs, error: logsError } = await supabase
      .from("habit_logs")
      .select("date, completed")
      .in("habit_id", habitIds)
      .eq("completed", true);
    
    if (logsError) throw logsError;

    // Weekly progress (last 7 days)
    const last7Days = Array.from({ length: 7 }, (_, i) => {
      const d = subDays(new Date(), i);
      return format(d, "yyyy-MM-dd");
    }).reverse();

    const weeklyData = last7Days.map(date => ({
      date: format(parseISO(date), "EEE"),
      count: logs?.filter(l => l.date === date).length || 0
    }));

    res.json({
      totalHabits: habits?.length || 0,
      totalCompletions: logs?.length || 0,
      weeklyProgress: weeklyData
    });
  } catch (err: any) {
    console.error("Analytics Exception:", err.message);
    res.status(500).json({ error: err.message });
  }
});

// --- VITE MIDDLEWARE ---
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`HabitFlow Server running on http://localhost:${PORT}`);
  });
}

startServer();
