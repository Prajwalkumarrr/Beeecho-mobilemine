const API = 'https://api.beeechoo.com';

export async function submitKyc(
  form: FormData,
  token: string, // Accept token here
  target: 'host' | 'creator' | 'brand' = 'host',
) {
  if (!form.has('target')) {
    form.append('target', target);
  }

  const r = await fetch(`${API}/kyc/submit`, {
    method: 'POST',
    headers: { 
      // Important: Use the token passed from the Profile screen
      Authorization: `Bearer ${token}` 
    },
    body: form,
  });

  if (!r.ok) {
    const e = await r.json().catch(() => ({}));
    throw new Error(e?.error || 'KYC submit failed');
  }
  return r.json();
}