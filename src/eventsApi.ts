const API = 'https://api.beeechoo.com';

/** * Matches the Sponsorship Tier structure used in your JSON field 
 */
export type SponsorshipTier = {
  tier: string;
  description?: string;
  cost?: string | number;
};

/** * Matches your Prisma Model + Backend Transformation 
 */
export type EventDto = {
  id: string;
  title: string;
  description: string | null;
  location: string | null;
  startAt: string;
  endAt: string | null;
  status: 'scheduled' | 'cancelled' | 'completed';
  banner: string | null;      // Raw path from DB
  bannerUrl: string | null;   // Absolute URL from Backend helper
  ticketLink: string | null;
  categories: string[];       // From Prisma categories String[]
  sponsorships: SponsorshipTier[] | null; // Parsed from Prisma Json field
  organizerName?: string | null;
  organizerId?: string | null;
};

/**
 * Fetch list of events for Home/Marketplace
 */
export async function listEvents(take = 20) {
  try {
    const r = await fetch(`${API}/events?take=${take}&approved=true`);
    if (!r.ok) throw new Error('Failed to load events');
    return (await r.json()) as { data: EventDto[]; nextCursor: string | null };
  } catch (error) {
    console.error("listEvents error:", error);
    return { data: [], nextCursor: null };
  }
}

/**
 * Fetch a single event by ID for the Details screen
 */
export async function getEventById(id: string): Promise<EventDto | null> {
  try {
    const r = await fetch(`${API}/events/${id}`);
    if (!r.ok) return null;
    return await r.json();
  } catch (error) {
    console.error("getEventById Error:", error);
    return null;
  }
}

/**
 * NEW: Submit Sponsorship Interest
 * Maps to the SponsorshipInterest Prisma Model
 */
export async function submitSponsorshipInterest(payload: {
  eventId: string;
  tier: string;
  cost?: string;
  name: string;
  email: string;
  brandName?: string;
  city: string;
  token: string; // Required for authRequired middleware
}) {
  const { token, ...data } = payload;
  
  const r = await fetch(`${API}/events/${payload.eventId}/sponsorship-interest`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify(data),
  });

  if (!r.ok) {
    const err = await r.json();
    throw new Error(err.error || 'Failed to submit interest');
  }

  return await r.json();
}