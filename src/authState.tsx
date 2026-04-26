import React, { createContext, useEffect, useState, ReactNode, JSX } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type User = {
  id: string;
  phone: string;
  name: string | null;
  email: string | null;
  gender: string | null; // e.g., 'male', 'female', 'other'
  city: string | null;
  bio: string | null;
  brandName: string | null;
  
  // Roles
  isHost: boolean;
  isCreator: boolean;
  isBrand: boolean;
  
  // Media
  avatarUrl: string | null;
  avatar?: any; // kept for legacy if needed, but avatarUrl is standard
  coverPhotoUrl: string | null;
  
  // Socials
  instagram: string | null;
  facebook: string | null;
  youtube: string | null;
  whatsapp: string | null;
  
  // Creator Specifics (✅ Added these to fix your errors)
  category: string | null;
  contentLanguages: string[] | null; // This was missing!
  creatorPlatform: 'instagram' | 'youtube' | 'both' | null;
  followersCount: number | null;

  // KYC Status
  hostKycStatus: string | null;
  creatorKycStatus: string | null;
  brandKycStatus: string | null;
};

type Ctx = {
  token: string | null;
  user: User | null;
  loading: boolean;
  login: (t: string, u: User) => Promise<void>;
  logout: () => Promise<void>;
  setUser: (u: User) => Promise<void>; 
};

export const AuthContext = createContext<Ctx>({
  token: null, user: null, loading: true,
  login: async () => {}, logout: async () => {}, setUser: async () => {},
});

// ✅ Update this URL if testing on Emulator (10.0.2.2) vs Real Device
const API = 'https://api.beeechoo.com'; 
const TK = 'token', UK = 'user';

export function AuthProvider({ children }: { children: ReactNode }): JSX.Element {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUserState] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // Load session from device storage on startup
  useEffect(() => {
    (async () => {
      try {
        const [t, u] = await Promise.all([AsyncStorage.getItem(TK), AsyncStorage.getItem(UK)]);
        if (t) setToken(t);
        if (u) setUserState(JSON.parse(u));
      } catch (e) {
        console.error("Persistence Load Error:", e);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const login = async (t: string, u: User) => {
    setToken(t);
    setUserState(u);
    await Promise.all([
      AsyncStorage.setItem(TK, t),
      AsyncStorage.setItem(UK, JSON.stringify(u))
    ]);
  };

  const logout = async () => {
    setToken(null);
    setUserState(null);
    await AsyncStorage.multiRemove([TK, UK]);
  };

  /**
   * IMPORTANT: Updates the user locally AND in AsyncStorage
   * to maintain consistency across app restarts.
   */
  const setUser = async (u: User) => {
    setUserState(u);
    await AsyncStorage.setItem(UK, JSON.stringify(u));
  };

  return (
    <AuthContext.Provider value={{ token, user, loading, login, logout, setUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export async function requestOtp(phone: string): Promise<any> {
  const r = await fetch(`${API}/auth/request-otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone }),
  });
  return r.json();
}

export async function verifyOtp(phone: string, otp: string): Promise<{ token: string; user: User }> {
  const r = await fetch(`${API}/auth/verify-otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone, otp }),
  });
  const data = await r.json();
  if (!r.ok) throw new Error(data.error || 'Invalid OTP');
  return data;
}