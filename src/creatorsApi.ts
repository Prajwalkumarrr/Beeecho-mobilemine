// src/creatorsApi.ts
import { Platform } from 'react-native';

// ✅ Ensure this URL matches your actual backend URL
// If using Android Emulator: 'http://10.0.2.2:4000'
// If using Real Device: 'http://192.168.1.5:4000' (Your PC IP)
// If Production: 'https://app.beeechoo.com'
const BASE_URL = 'https://api.beeechoo.com'; 

export interface CreatorDto {
  id: string;
  name: string | null;
  brandName: string | null;
  bio: string | null;
  city: string | null;
  avatarUrl: string | null;
  coverPhotoUrl: string | null;
  category: string | null;
  
  // Social Links
  instagram: string | null;
  facebook: string | null;
  youtube: string | null;
  whatsapp: string | null;
  
  isCreator: boolean;
  creatorKycStatus?: string | null;

  // ✅ New Fields required for Filtering & UI
  followersCount: number | null;
  creatorPlatform: 'instagram' | 'youtube' | 'both' | null;
  contentLanguages: string[]; // Array of strings e.g. ["English", "Hindi"]
  gender: 'male' | 'female' | 'other' | null;
}

export interface CreatorListResponse {
  data: CreatorDto[];
  nextCursor: string | null;
}

/**
 * GET /creators - List creators for the home/marketplace
 * Note: We fetch a larger limit (take=100) to allow client-side filtering
 */
export async function listCreators(take: number = 100): Promise<CreatorListResponse> {
  try {
    const response = await fetch(`${BASE_URL}/creators?take=${take}`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      // throw new Error(`Error ${response.status}: ${errorText}`);
      console.warn(`[creatorsApi] listCreators error ${response.status}: ${errorText}`);
      return { data: [], nextCursor: null };
    }

    return await response.json();
  } catch (error) {
    console.error('[creatorsApi] listCreators failed:', error);
    return { data: [], nextCursor: null };
  }
}

/**
 * GET /creators/:id - Get detailed profile for one creator
 */
export async function getCreatorById(id: string): Promise<CreatorDto | null> {
  try {
    const response = await fetch(`${BASE_URL}/creators/${id}`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) return null;
    return await response.json();
  } catch (error) {
    console.error('[creatorsApi] getCreatorById failed:', error);
    return null;
  }
}