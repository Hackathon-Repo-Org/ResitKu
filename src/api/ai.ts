// TASK-048 · L2 AI client service — FUNC-031, 032 (§8.8.3).
// Feature flag VITE_AI_ENABLED; 25s client timeout plus the caller's AbortSignal
// (Batal). Error mapping: network → NETWORK; server codes pass through.
// AI consent lives in consents rows with kind='ai'; latest row wins.

import { supabase } from '../lib/supabase';

type AiResult<T> = { ok: true; data: T } | { ok: false; error: AiClientError };

export type AiSuggestion = {
  supplier: string | null;
  date: string | null;
  totalSen: number | null;
  taxSen: number | null;
  category: 'bahan_mentah' | 'pembungkusan' | 'lain_lain' | null;
  mismatch: boolean;
  missing: Array<'supplier' | 'date' | 'total'>;
  promptVersion: string;
};

export type AiClientError =
  | 'DISABLED'
  | 'NETWORK'
  | 'TIMEOUT'
  | 'AUTH'
  | 'TOO_LARGE'
  | 'BAD_IMAGE'
  | 'NO_AI_CONSENT'
  | 'LIMIT'
  | 'UPSTREAM'
  | 'UPSTREAM_AUTH'
  | 'PARSE_FAILED';

export function aiEnabled(): boolean {
  return import.meta.env.VITE_AI_ENABLED === 'true';
}

/**
 * TASK-051: the gateway endpoint. Default: the Supabase edge function
 * (read-receipt). Set VITE_AI_URL to the Lambda Function URL to switch —
 * e.g. https://<lambda-id>.lambda-url.ap-southeast-1.on.aws/
 */
function gatewayUrl(): string | null {
  const custom = import.meta.env.VITE_AI_URL as string | undefined;
  return custom && custom.startsWith('https://') ? custom.replace(/\/$/, '') : null;
}

/** FUNC-031: call the edge function. AI never saves; the caller fills the form. */
export async function readReceiptAI(
  photo: Blob,
  signal?: AbortSignal,
): Promise<AiResult<AiSuggestion>> {
  if (!aiEnabled()) {
    return { ok: false, error: 'DISABLED' };
  }

  try {
    // Base64-encode at call time only (§8.8.2): no second copy in state.
    const b64 = await blobToBase64(photo);

    const timeout = new AbortController();
    const timer = setTimeout(() => timeout.abort(), 25_000); // client hard stop 25s
    const onCallerAbort = () => timeout.abort();
    signal?.addEventListener('abort', onCallerAbort);

    try {
      let payload: { ok: boolean; data?: AiSuggestion; error?: AiClientError };
      const url = gatewayUrl();
      if (url) {
        // Lambda Function URL path: same request/response contract (§8.8.11).
        const res = await fetch(`${url}/read-receipt`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${(await supabase.auth.getSession()).data.session?.access_token ?? ''}`,
          },
          body: JSON.stringify({
            image: b64,
            mime: 'image/jpeg',
            clientRequestId: crypto.randomUUID(),
          }),
          signal: timeout.signal,
        });
        payload = (await res.json()) as typeof payload;
      } else {
        // FQ-062: the caller's signal (Batal / the 25 s timeout) must reach the
        // invoke so the request actually stops.
        const { data, error } = await supabase.functions.invoke('read-receipt', {
          body: {
            image: b64,
            mime: 'image/jpeg',
            clientRequestId: crypto.randomUUID(),
          },
          signal,
        });
        if (error) throw new Error(error.message);
        payload = data as typeof payload;
      }
      if (payload && payload.ok && payload.data) {
        return { ok: true, data: payload.data };
      }
      return { ok: false, error: payload?.error ?? 'UPSTREAM' };
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort', onCallerAbort);
    }
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    if (msg.includes('abort') || msg.includes('AbortError')) return { ok: false, error: 'TIMEOUT' };
    // FQ-062: fetch failures are NETWORK (the screen must offer retry), not UPSTREAM.
    if (msg.includes('fetch') || msg.includes('network') || msg.includes('NetworkError')) {
      return { ok: false, error: 'NETWORK' };
    }
    return { ok: false, error: 'UPSTREAM' };
  }
}

/** FUNC-032: AI consent — latest kind='ai' row wins. */
export async function getAiConsent(): Promise<AiResult<'agreed' | 'declined' | 'none'>> {
  try {
    const uid = (await supabase.auth.getSession()).data.session?.user?.id;
    if (!uid) return { ok: true, data: 'none' as const };
    const { data, error } = await supabase
      .from('consents')
      .select('choice')
      .eq('user_id', uid)
      .eq('kind', 'ai')
      .order('created_at', { ascending: false })
      .limit(1);
    if (error) throw new Error(error.message);
    if (!data || data.length === 0) return { ok: true, data: 'none' as const };
    return { ok: true, data: data[0].choice === 'agree' ? ('agreed' as const) : ('declined' as const) };
  } catch (e) {
    return { ok: false, error: mapConsentError(e) };
  }
}

export async function recordAiConsent(choice: 'agree' | 'decline'): Promise<AiResult<null>> {
  try {
    const uid = (await supabase.auth.getSession()).data.session?.user?.id;
    if (!uid) return { ok: false, error: 'AUTH' };
    // FQ-054(b): the AI consent row carries the CURRENT notice version from
    // app_config. Rework: a failed read (or a missing row) must NOT fall back
    // to version 1 — a v1 row would make has_ai_consent() false while the
    // screen says "on". Refuse (UPSTREAM) instead.
    const { data: cfg, error: cfgErr } = await supabase
      .from('app_config')
      .select('value')
      .eq('key', 'notice_version')
      .maybeSingle();
    if (cfgErr || !cfg) throw new Error('UPSTREAM: notice_version unavailable');
    const version = Number(cfg.value);
    if (!Number.isFinite(version)) throw new Error('UPSTREAM: notice_version invalid');
    const { error } = await supabase.from('consents').insert({
      user_id: uid,
      notice_version: version,
      kind: 'ai',
      choice,
    });
    if (error) throw new Error(error.message);
    return { ok: true, data: null };
  } catch (e) {
    return { ok: false, error: mapConsentError(e) };
  }
}

function mapConsentError(e: unknown): AiClientError {
  const msg = e instanceof Error ? e.message : String(e);
  if (msg.includes('fetch') || msg.includes('network')) return 'NETWORK';
  return 'UPSTREAM';
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = String(reader.result ?? '');
      // strip the data: prefix — the gateway expects raw base64
      const comma = result.indexOf(',');
      resolve(comma === -1 ? result : result.slice(comma + 1));
    };
    reader.onerror = () => reject(new Error('NETWORK'));
    reader.readAsDataURL(blob);
  });
}
