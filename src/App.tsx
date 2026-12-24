import { useEffect, useState } from 'react';
import { Session } from '@supabase/supabase-js';
import { supabase, Profile } from '@/lib/supabase';
import Login from '@/pages/Login';
import ResetPassword from '@/pages/ResetPassword';
import Dashboard from '@/pages/Dashboard';

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [route, setRoute] = useState(window.location.pathname);

  useEffect(() => {
    const onRoute = () => setRoute(window.location.pathname);
    window.addEventListener('popstate', onRoute);
    return () => window.removeEventListener('popstate', onRoute);
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });

    const { data: auth } = supabase.auth.onAuthStateChange((event, newSession) => {
      setSession(newSession);
      if (event === 'SIGNED_OUT') {
        setProfile(null);
        window.history.replaceState({}, '', '/');
        setRoute('/');
      }
    });

    return () => auth.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) {
      setProfile(null);
      return;
    }
    let cancelled = false;
    supabase
      .from('profiles')
      .select('*')
      .eq('id', session.user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (!cancelled) setProfile(data);
      });
    return () => {
      cancelled = true;
    };
  }, [session]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-night">
        <div className="animate-pulse text-gold tracking-[0.3em] uppercase text-sm">Thembalethu</div>
      </div>
    );
  }

  if (route === '/reset-password') return <ResetPassword />;

  if (session && profile) return <Dashboard profile={profile} onSignOut={() => supabase.auth.signOut()} />;

  if (session) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-night">
        <div className="animate-pulse text-gold tracking-[0.3em] uppercase text-sm">Loading profile...</div>
      </div>
    );
  }

  return <Login />;
}
