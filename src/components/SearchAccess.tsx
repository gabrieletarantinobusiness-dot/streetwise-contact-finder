import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { lovable } from '@/integrations/lovable';
import { supabase } from '@/integrations/supabase/client';
import { authReturnUrl as buildAuthReturnUrl } from '@/lib/auth-return';

export function SearchAccess() {
  const [signup, setSignup] = useState(false);
  const [busy, setBusy] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const authReturnUrl = () => buildAuthReturnUrl(window.location.origin, window.location.pathname, window.location.search);
  async function social(provider: 'google' | 'lovable') {
    setBusy(true);
    try { const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: authReturnUrl() }); if (result.error) toast.error(result.error.message); }
    catch { toast.error('Accesso non riuscito. Riprova.'); } finally { setBusy(false); }
  }
  return <section className="mt-6 max-w-md space-y-4">
    <h2 className="text-xl font-semibold">Accedi per cercare attività reali</h2>
    <div className="flex flex-wrap gap-2">
      <Button variant="outline" disabled={busy} onClick={() => social('google')}>Continua con Google</Button>
      <Button variant="outline" disabled={busy} onClick={() => social('lovable')}>Continua con Lovable</Button>
    </div>
    <form className="space-y-3" onSubmit={async e => {
      e.preventDefault(); setBusy(true);
      try {
        const { error } = signup ? await supabase.auth.signUp({ email, password, options: { emailRedirectTo: authReturnUrl() } }) : await supabase.auth.signInWithPassword({ email, password });
        if (error) toast.error(error.message); else if (signup) toast.success('Controlla la tua email per confermare l’account.');
      } catch { toast.error('Accesso non riuscito.'); } finally { setBusy(false); }
    }}>
      <Input type="email" aria-label="Email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} required autoComplete="email" />
      <Input type="password" aria-label="Password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} minLength={8} required autoComplete={signup ? 'new-password' : 'current-password'} />
      <Button type="submit" disabled={busy}>{signup ? 'Crea account' : 'Accedi'}</Button>
      <Button type="button" variant="link" onClick={() => setSignup(!signup)}>{signup ? 'Hai già un account? Accedi' : 'Crea un account'}</Button>
    </form>
    <Button variant="link" disabled={busy || !email} onClick={async () => {
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` });
      if (error) toast.error(error.message); else toast.success('Email per reimpostare la password inviata.');
    }}>Password dimenticata?</Button>
  </section>;
}
