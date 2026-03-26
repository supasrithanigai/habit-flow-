import axios from 'axios';
import { supabase } from './supabase';

const api = axios.create({
  baseURL: '/api',
  timeout: 15000,
});

// Add auth header to all requests
api.interceptors.request.use(async (config) => {
  const { data: { session } } = await supabase.auth.getSession();
  if (session?.access_token) {
    config.headers.Authorization = `Bearer ${session.access_token}`;
  }
  return config;
});

export const habitService = {
  getHabits: () => api.get('/habits'),
  createHabit: (data: any) => {
    console.log('API: Creating habit with data:', data);
    return api.post('/create-habit', data);
  },
  updateHabit: (id: string, data: any) => api.put(`/update-habit/${id}`, data),
  deleteHabit: (id: string) => api.delete(`/delete-habit/${id}`),
  completeHabit: (id: string) => api.post(`/complete-habit/${id}`),
  getAnalytics: () => api.get('/analytics'),
};
