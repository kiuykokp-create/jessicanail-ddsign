import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const SUPABASE_URL = 'https://lmyrnuzzdfzobxwagwrs.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable__LtwM7m-d3-sL27EcCSCTg_aztjvtx3';

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});

export async function getSessionAndProfile() {
  const { data: { session }, error } = await supabase.auth.getSession();
  if (error) throw error;
  if (!session?.user) return { session: null, profile: null, isAdmin: false };

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('id, full_name, role')
    .eq('id', session.user.id)
    .maybeSingle();

  if (profileError) throw profileError;

  return {
    session,
    profile,
    isAdmin: profile?.role === 'admin',
  };
}

export async function signInWithEmail(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data;
}

export async function signUpClient({ email, password, fullName }) {
  const redirectTo = `${window.location.origin}${window.location.pathname}`;
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName },
      emailRedirectTo: redirectTo,
    },
  });
  if (error) throw error;
  return data;
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export async function fetchActiveServices() {
  const { data, error } = await supabase
    .from('services')
    .select('id, legacy_id, name, price_cents, duration_minutes, image_path, sort_order, active')
    .eq('active', true)
    .order('sort_order', { ascending: true });

  if (error) throw error;
  return (data || []).map((svc) => ({
    ...svc,
    imageUrl: svc.image_path ? getServiceImageUrl(svc.image_path) : null,
  }));
}

export async function fetchSettings() {
  const { data, error } = await supabase
    .from('settings')
    .select('*')
    .eq('id', 1)
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function fetchBusyIntervals(dateISO) {
  const { data, error } = await supabase.rpc('get_busy_intervals', {
    p_date: dateISO,
  });

  if (error) throw error;
  return data || [];
}

export function getServiceImageUrl(imagePath) {
  if (!imagePath) return null;
  const { data } = supabase.storage.from('service-images').getPublicUrl(imagePath);
  return data?.publicUrl || null;
}

export async function fetchMyAppointments() {
  const { data, error } = await supabase
    .from('appointments')
    .select('*')
    .order('appointment_date', { ascending: false })
    .order('start_time', { ascending: false });

  if (error) throw error;
  return data || [];
}

window.JessicaSupabase = {
  supabase,
  getSessionAndProfile,
  signInWithEmail,
  signUpClient,
  signOut,
  fetchActiveServices,
  fetchSettings,
  fetchBusyIntervals,
  getServiceImageUrl,
  fetchMyAppointments,
};
