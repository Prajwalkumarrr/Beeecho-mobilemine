import { User } from './authState';
const API = 'https://api.beeechoo.com';

export async function getMyProfile(token: string): Promise<{ user: User }> {
  console.log("--- API CALL: getMyProfile ---");
  const res = await fetch(`${API}/me`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = await res.json();
  console.log("RESPONSE:", JSON.stringify(data, null, 2));
  if (!res.ok) throw new Error(data.error || 'Failed to load profile');
  return data;
}

export async function updateMyProfile(token: string, input: Partial<User>): Promise<{ user: User }> {
  console.log("--- API CALL: updateMyProfile ---", input);
  const res = await fetch(`${API}/me`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: JSON.stringify(input),
  });
  const data = await res.json();
  console.log("RESPONSE:", JSON.stringify(data, null, 2));
  if (!res.ok) throw new Error(data.error || 'Failed to update profile');
  return data;
}

export async function submitBecomeHost(token: string): Promise<{ user: User }> {
  const res = await fetch(`${API}/me/become-host`, { method: 'POST', headers: { Authorization: `Bearer ${token}` } });
  return res.json();
}

export async function submitBecomeCreator(token: string): Promise<{ user: User }> {
  const res = await fetch(`${API}/me/become-creator`, { method: 'POST', headers: { Authorization: `Bearer ${token}` } });
  return res.json();
}