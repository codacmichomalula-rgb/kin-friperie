import { createClient } from '@supabase/supabase-js';

export const SUPABASE_URL = 'https://mndazoydxxhmxgjmrgmi.supabase.co';
export const SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1uZGF6b3lkeHhobXhnam1yZ21pIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU4NzAzMDEsImV4cCI6MjExMTQ0NjMwMX0.tdd-8WrwS0tBoOxPaJCD6xq5S3noPdrlJasmF3Hm9ZM';

const memoryStorage = {
  getItem: () => Promise.resolve(null),
  setItem: () => Promise.resolve(),
  removeItem: () => Promise.resolve(),
};

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    flowType: 'pkce',
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true,
  },
});

export const supabasePublic = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: memoryStorage as never,
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
  },
});
