import { createServerFn } from '@tanstack/react-start';
import { getRequest, getRequestIP, setResponseHeader } from '@tanstack/react-start/server';
import { z } from 'zod';

export const trackPreviewOpening = createServerFn({ method: 'POST' })
  .inputValidator((input) => z.object({ id: z.string().regex(/^[a-f0-9]{32}$/) }).strict().parse(input))
  .handler(async ({ data }) => {
    setResponseHeader('Cache-Control', 'no-store');
    const request = getRequest();
    // The edge supplies this address; never trust a user-supplied visit ID,
    // forwarded-for header or browser storage. Fail closed without an address.
    const ip = request.headers.get('cf-connecting-ip') || getRequestIP();
    const secret = process.env['PREVIEW_VISIT_SECRET'];
    if (!ip || !secret) return false;
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { data: link, error } = await supabaseAdmin.from('preview_links')
      .select('id,user_id').eq('access_token', data.id).maybeSingle();
    if (error || !link) return false;
    const bearer = request.headers.get('authorization');
    if (bearer) {
      const { data: auth, error: authError } = await supabaseAdmin.auth.getUser(bearer.replace(/^Bearer\s+/i, ''));
      if (authError || !auth.user || auth.user.id === link.user_id) return false;
    }
    const { previewVisitFingerprint } = await import('./preview-tracking.server');
    const { data: counted, error: countError } = await supabaseAdmin.rpc('register_preview_view', {
      _id: link.id, _visit_id: previewVisitFingerprint(secret, ip, data.id),
    });
    return !countError && counted === true;
  });