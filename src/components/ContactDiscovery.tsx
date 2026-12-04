import { useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { Facebook, Instagram, Linkedin, Shuffle, User, Loader2, Mail, Phone, Search, MessageCircle, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useSearchAuth } from '@/components/AuthProvider';
import { enrichLeadContacts } from '@/lib/enrich.functions';
import { bestWhatsappPhone, type Lead, whatsappUrl } from '@/lib/leads-data';
import { mergeContacts } from '@/lib/contact-extract';
import { personalizedMessage, variantIndex, VARIANTS } from "@/lib/messages";

export function ContactDiscovery({ lead, onUpdate }: { lead: Lead; onUpdate: (patch: Partial<Lead>) => void }) {
  const { user } = useSearchAuth();
  const discover = useServerFn(enrichLeadContacts);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [partial, setPartial] = useState(false);
  const search = async () => {
    if (!user || loading) return;
    setLoading(true); setError('');
    try {
      const result = await discover({ data: { name: lead.name, city: lead.city, category: lead.category, address: lead.address } });
      const merged = mergeContacts({ emails: lead.emails ?? [], phones: lead.extraPhones ?? [], ownerPhones: [], facebook: lead.facebook, instagram: lead.instagram, linkedin: lead.linkedin, owner: lead.owner }, result);
      onUpdate({ emails: merged.emails, extraPhones: merged.phones, ...(merged.facebook ? { facebook: merged.facebook } : {}), ...(merged.instagram ? { instagram: merged.instagram } : {}), ...(merged.linkedin ? { linkedin: merged.linkedin } : {}), ...(merged.owner ? { owner: merged.owner } : {}), contactSources: result.sources, contactsCheckedAt: result.checkedAt });
      setPartial(result.partial);
    } catch (err) { setError(err instanceof Error ? err.message : 'Ricerca non riuscita. Riprova.'); }
    finally { setLoading(false); }
  };
  const ownerPhones = lead.ownerPhones ?? [];
  const phones = [
    ...ownerPhones.map((p) => ({ p, owner: true })),
    ...(lead.extraPhones ?? []).filter((p) => !ownerPhones.includes(p) && p !== lead.phone?.replace(/\D/g, '').replace(/^39/, '')).map((p) => ({ p, owner: false })),
  ];
  const best = bestWhatsappPhone(lead);
  const hasContacts = phones.length || lead.emails?.length || lead.facebook || lead.instagram || lead.linkedin;
  return (
    <section className="mt-3 min-w-0 border-t pt-3" onClick={(e) => e.stopPropagation()}>
      <Button variant="outline" size="sm" className="w-full" disabled={!user || loading} onClick={search}>
        {loading ? <Loader2 className="animate-spin" /> : <Search />}{loading ? 'Ricerca contatti…' : lead.contactsCheckedAt ? 'Aggiorna contatti' : 'Cerca contatti'}
      </Button>
      {!user && <p className="mt-2 text-xs text-muted-foreground">Accedi per cercare i contatti.</p>}
      {error && <p role="alert" className="mt-2 text-xs text-destructive">{error}</p>}
      <div className="mt-2 grid min-w-0 gap-2 text-sm">
        {best && <p className="text-xs text-muted-foreground">Il pulsante WhatsApp usa: {best.phone} ({best.owner ? 'cellulare del titolare' : 'numero dell\'attività'})</p>}
        {phones.map(({ p: phone, owner }) => <div key={phone} className="flex min-w-0 items-center gap-2">
          <a href={`tel:+39${phone}`} className="flex min-w-0 items-center gap-1.5 hover:underline"><Phone className="h-3.5 w-3.5 shrink-0" /><span className="break-all">{phone}</span></a>
          <span className={`rounded px-1.5 py-0.5 text-xs ${owner ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>{owner ? 'Titolare' : 'Attività'}</span>
          <Button asChild variant="ghost" size="icon" className="ml-auto shrink-0" title="Apri WhatsApp — disponibilità non verificata"><a href={whatsappUrl({ ...lead, ownerPhones: [], extraPhones: [], phone: `+39${phone}` })} target="_blank" rel="noreferrer" aria-label={`Apri WhatsApp per ${phone}`}><MessageCircle /></a></Button>
        </div>)}
        {lead.emails?.map((email) => <a key={email} href={`mailto:${email}`} className="flex min-w-0 items-center gap-1.5 hover:underline"><Mail className="h-3.5 w-3.5 shrink-0" /><span className="break-all">{email}</span>{lead.emailSources?.[email] && <span className="shrink-0 text-xs text-muted-foreground">· fonte: {(() => { try { return new URL(lead.emailSources[email] ?? '').hostname.replace(/^www\./, ''); } catch { return lead.emailSources[email]; } })()}</span>}</a>)}
        {lead.owner && <p className="flex items-center gap-1.5"><User className="h-3.5 w-3.5" />Titolare: {lead.owner}</p>}
        <div className="flex flex-wrap gap-3">
          {lead.facebook && <a href={lead.facebook} target="_blank" rel="noreferrer" className="flex items-center gap-1 hover:underline"><Facebook className="h-3.5 w-3.5" />Facebook</a>}
          {lead.instagram && <a href={lead.instagram} target="_blank" rel="noreferrer" className="flex items-center gap-1 hover:underline"><Instagram className="h-3.5 w-3.5" />Instagram</a>}
          {lead.linkedin && <a href={lead.linkedin} target="_blank" rel="noreferrer" className="flex items-center gap-1 hover:underline"><Linkedin className="h-3.5 w-3.5" />LinkedIn</a>}
        </div>
      </div>
      {lead.phone && <details className="mt-3 text-xs"><summary className="cursor-pointer font-medium">Messaggio WhatsApp · variante {variantIndex(lead) + 1}/{VARIANTS.length}</summary><p className="mt-2 rounded-md bg-muted p-2 text-sm">{personalizedMessage(lead)}</p><Button variant="ghost" size="sm" className="mt-1" onClick={() => onUpdate({ messageVariant: (variantIndex(lead) + 1) % VARIANTS.length })}><Shuffle />Cambia variante</Button></details>}
      {lead.contactsCheckedAt && <>
        {!hasContacts && <p className="text-xs text-muted-foreground">Nessun altro contatto pubblico trovato.</p>}
        {partial && <p className="mt-1 text-xs text-warning">Alcune pagine non erano disponibili.</p>}
        <p className="mt-1 text-xs text-muted-foreground">WhatsApp non verificato · {new Date(lead.contactsCheckedAt).toLocaleDateString('it-IT')}</p>
        {!!lead.contactSources?.length && <details className="mt-2 text-xs text-muted-foreground"><summary className="cursor-pointer">Fonti pubbliche ({lead.contactSources.length})</summary><div className="mt-2 grid gap-2">{lead.contactSources.map((url) => <a key={url} href={url} target="_blank" rel="noreferrer" className="flex items-center gap-1 break-all hover:underline"><ExternalLink className="h-3 w-3 shrink-0" />{new URL(url).hostname}</a>)}</div></details>}
      </>}
    </section>
  );
}