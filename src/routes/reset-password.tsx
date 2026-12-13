import { createFileRoute } from '@tanstack/react-router';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { supabase } from '@/integrations/supabase/client';
export const Route = createFileRoute('/reset-password')({
  head: () => ({ meta: [{ name: "robots", content: "noindex, nofollow, noarchive" }, { title: 'Reimposta password — LeadHunter' }, { name: 'description', content: 'Aggiorna la password del tuo account LeadHunter.' }, { property: 'og:title', content: 'Reimposta password — LeadHunter' }, { property: 'og:description', content: 'Accesso sicuro alla ricerca di attività reali.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }] }),
  component: ResetPassword,
});
function ResetPassword() {
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  return <form className="mx-auto max-w-md space-y-4 px-4 py-10" onSubmit={async e => {
    e.preventDefault(); setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false); if (error) toast.error(error.message); else { toast.success('Password aggiornata.'); window.location.assign('/'); }
  }}><h1 className="text-2xl font-bold">Nuova password</h1><Input type="password" aria-label="Nuova password" minLength={8} required autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)} /><Button disabled={busy} type="submit">Salva password</Button></form>;
}
