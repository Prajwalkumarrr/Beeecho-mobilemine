import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Dimensions,
  SafeAreaView,
  StatusBar,
  Linking,
  Alert,
  Platform
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../theme';

// ⚠️ REPLACE with your actual API URL
const API_BASE = 'https://api.beeechoo.com'; 

const { width } = Dimensions.get('window');
const IMG_HEIGHT = 250;

// --- DUMMY DATA FOR FALLBACK ---
const DUMMY_STUDIO_DETAILS = {
  id: 'dummy_1',
  title: 'LightBox Pro Rental Studio',
  description: 'A professional-grade studio with high ceilings, controlled lighting, and a separate makeup area. Perfect for fashion shoots and product photography.',
  venueName: 'LightBox Studios',
  address: '123 Creative Lane, Andheri West',
  city: 'Mumbai',
  maxPeople: 15,
  hourlyRate: 1500,
  minHours: 2,
  amenities: ['WiFi', 'AC', 'Makeup Room', 'Green Screen', 'Lighting Kit'],
  houseRules: 'No smoking inside. Leave the studio as you found it.',
  coverImageUrl: 'https://images.unsplash.com/photo-1598488035139-bdbb2231ce04',
  photoUrls: [
    'https://images.unsplash.com/photo-1527011046414-4781f1f94f8c',
    'https://images.unsplash.com/photo-1552664730-d307ca884978'
  ],
  ownerName: 'Rahul Verma',
  cancellationPolicy: 'Flexible'
};

type Studio = {
  id: string;
  title: string;
  description?: string;
  venueName?: string;
  address?: string;
  city?: string;
  mapLink?: string;
  maxPeople?: number;
  hourlyRate: number;
  minHours: number;
  amenities: string[];
  houseRules?: string;
  coverImageUrl?: string;
  photoUrls: string[];
  ownerName?: string;
  cancellationPolicy?: string;
};

export default function StudioDetails() {
  const navigation = useNavigation();
  const route = useRoute<any>();
  const { studioId } = route.params; 

  const [studio, setStudio] = useState<Studio | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchStudioDetails();
  }, [studioId]);

  const fetchStudioDetails = async () => {
    console.log(`[StudioDetails] Fetching details for ID: ${studioId}`);
    try {
      const response = await fetch(`${API_BASE}/studios/${studioId}`);
      if (!response.ok) {
         // If 404 or error, fallback to dummy only for dev demo
         console.warn("API failed, using dummy data");
         setStudio(DUMMY_STUDIO_DETAILS);
         return; 
      }
      const data = await response.json();
      setStudio(data);
    } catch (err) {
      console.error("Network Error, using dummy data:", err);
      // Fallback to dummy data on network error so you can see UI
      setStudio(DUMMY_STUDIO_DETAILS);
    } finally {
      setLoading(false);
    }
  };

  const openMap = () => {
    if (studio?.mapLink) {
      Linking.openURL(studio.mapLink).catch(() => 
        Alert.alert("Error", "Could not open map link")
      );
    } else if (studio?.address) {
      const query = encodeURIComponent(`${studio.address}, ${studio.city}`);
      const url = Platform.select({
        ios: `maps:0,0?q=${query}`,
        android: `geo:0,0?q=${query}`
      });
      if (url) Linking.openURL(url);
    }
  };

  const handleBookPress = () => {
    Alert.alert("Booking", `Proceed to book ${studio?.title}?`, [
        { text: "Cancel", style: "cancel" },
        { text: "Confirm", onPress: () => console.log("Booking Confirmed!") } 
    ]);
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  if (!studio) {
    return (
      <View style={styles.loadingContainer}>
        <Ionicons name="alert-circle-outline" size={48} color="#EF4444" />
        <Text style={{ color: '#6B7280', marginTop: 10 }}>Studio details not found.</Text>
        <TouchableOpacity onPress={() => navigation.goBack()} style={{ marginTop: 20 }}>
            <Text style={{ color: theme.colors.primary, fontWeight: '700' }}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Combine cover + photos for the gallery
  const allPhotos = [studio.coverImageUrl, ...(studio.photoUrls || [])].filter(Boolean) as string[];

  return (
    <View style={{ flex: 1, backgroundColor: '#fff' }}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>
        
        {/* --- IMAGE GALLERY --- */}
        <View style={{ height: IMG_HEIGHT }}>
            <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false}>
                {allPhotos.length > 0 ? (
                    allPhotos.map((img, index) => (
                        <Image 
                            key={index}
                            source={{ uri: img }}
                            style={{ width: width, height: IMG_HEIGHT, resizeMode: 'cover' }}
                        />
                    ))
                ) : (
                    <View style={[styles.placeholderImg, { width }]}>
                        <Ionicons name="image-outline" size={40} color="#ccc" />
                    </View>
                )}
            </ScrollView>
            
            {/* Back Button Overlay */}
            <TouchableOpacity 
                style={styles.backBtnCircle} 
                onPress={() => navigation.goBack()}
            >
                <Ionicons name="arrow-back" size={24} color="#000" />
            </TouchableOpacity>

            {/* Image Counter Badge */}
            <View style={styles.imgCounter}>
                <Ionicons name="images" size={12} color="#fff" />
                <Text style={{ color: '#fff', fontSize: 12, fontWeight: '700', marginLeft: 4 }}>
                    {allPhotos.length} Photos
                </Text>
            </View>
        </View>

        {/* --- CONTENT BODY --- */}
        <View style={styles.body}>
            
            {/* Title & Stats */}
            <Text style={styles.title}>{studio.title}</Text>
            <View style={styles.locationRow}>
                <Ionicons name="location-sharp" size={16} color={theme.colors.primary} />
                <Text style={styles.locationText}>
                    {studio.venueName ? `${studio.venueName}, ` : ''}{studio.city}
                </Text>
            </View>

            <View style={styles.statsRow}>
                <View style={styles.statItem}>
                    <Ionicons name="people-outline" size={18} color="#6B7280" />
                    <Text style={styles.statText}>{studio.maxPeople ? `${studio.maxPeople} Guests` : 'Any'}</Text>
                </View>
                <View style={styles.statItem}>
                    <Ionicons name="time-outline" size={18} color="#6B7280" />
                    <Text style={styles.statText}>Min {studio.minHours || 1} hr</Text>
                </View>
                <View style={styles.statItem}>
                    <Ionicons name="star" size={16} color="#F59E0B" />
                    <Text style={styles.statText}>New</Text>
                </View>
            </View>

            <View style={styles.divider} />

            {/* Description */}
            <Text style={styles.sectionTitle}>About this space</Text>
            <Text style={styles.description}>
                {studio.description || "No description provided."}
            </Text>

            {/* Amenities */}
            {studio.amenities && studio.amenities.length > 0 && (
                <>
                    <Text style={styles.sectionTitle}>Amenities</Text>
                    <View style={styles.amenitiesGrid}>
                        {studio.amenities.map((item, idx) => (
                            <View key={idx} style={styles.amenityChip}>
                                <Ionicons name="checkmark-circle-outline" size={16} color={theme.colors.primary} />
                                <Text style={styles.amenityText}>{item}</Text>
                            </View>
                        ))}
                    </View>
                </>
            )}

            <View style={styles.divider} />

            {/* Location / Address */}
            <Text style={styles.sectionTitle}>Location</Text>
            <Text style={styles.addressText}>{studio.address || "Contact host for exact location."}</Text>
            
            <TouchableOpacity style={styles.mapBtn} onPress={openMap}>
                <Ionicons name="map-outline" size={20} color="#374151" />
                <Text style={styles.mapBtnText}>View on Google Maps</Text>
            </TouchableOpacity>

            {/* House Rules & Policies */}
            {(studio.houseRules || studio.cancellationPolicy) && (
                <View style={styles.policyBox}>
                    <Text style={[styles.sectionTitle, { marginTop: 0, fontSize: 16 }]}>Things to know</Text>
                    
                    {studio.houseRules && (
                        <View style={{ marginTop: 8 }}>
                            <Text style={styles.policyLabel}>House Rules</Text>
                            <Text style={styles.policyText}>{studio.houseRules}</Text>
                        </View>
                    )}
                    
                    <View style={{ marginTop: 12 }}>
                        <Text style={styles.policyLabel}>Cancellation Policy</Text>
                        <Text style={[styles.policyText, { textTransform: 'capitalize' }]}>
                            {studio.cancellationPolicy || 'Standard'}
                        </Text>
                    </View>
                </View>
            )}

             {/* Host Info */}
             <View style={styles.hostRow}>
                <View style={styles.hostAvatar}>
                    <Text style={{ fontSize: 18, fontWeight: '700', color: '#fff' }}>
                        {studio.ownerName ? studio.ownerName[0].toUpperCase() : 'H'}
                    </Text>
                </View>
                <View>
                    <Text style={{ fontSize: 12, color: '#6B7280' }}>Hosted by</Text>
                    <Text style={{ fontSize: 16, fontWeight: '700', color: '#111827' }}>
                        {studio.ownerName || 'BeeEchoo Host'}
                    </Text>
                </View>
             </View>

        </View>
      </ScrollView>

      {/* --- FOOTER (BOOKING) --- */}
      <SafeAreaView style={styles.footer}>
        <View style={styles.footerInner}>
            <View>
                <Text style={styles.priceFooter}>₹{studio.hourlyRate}</Text>
                <Text style={styles.perHrFooter}>per hour</Text>
            </View>

            <TouchableOpacity style={styles.bookBtn} onPress={handleBookPress}>
                <Text style={styles.bookBtnText}>Book Now</Text>
            </TouchableOpacity>
        </View>
      </SafeAreaView>

    </View>
  );
}

const styles = StyleSheet.create({
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  
  // Header Image
  placeholderImg: { height: IMG_HEIGHT, backgroundColor: '#E5E7EB', justifyContent: 'center', alignItems: 'center' },
  backBtnCircle: { 
    position: 'absolute', top: 50, left: 20, 
    width: 40, height: 40, borderRadius: 20, 
    backgroundColor: '#fff', 
    justifyContent: 'center', alignItems: 'center',
    elevation: 4, shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 4
  },
  imgCounter: {
    position: 'absolute', bottom: 16, right: 16,
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12,
    flexDirection: 'row', alignItems: 'center'
  },

  // Body
  body: { padding: 20 },
  title: { fontSize: 24, fontWeight: '800', color: '#111827', lineHeight: 30 },
  locationRow: { flexDirection: 'row', alignItems: 'center', marginTop: 8 },
  locationText: { color: '#4B5563', fontSize: 14, marginLeft: 4, fontWeight: '500' },

  statsRow: { flexDirection: 'row', marginTop: 16, gap: 12 },
  statItem: { 
    flexDirection: 'row', alignItems: 'center', 
    backgroundColor: '#F3F4F6', paddingHorizontal: 10, paddingVertical: 6, 
    borderRadius: 8, gap: 6 
  },
  statText: { fontSize: 13, fontWeight: '600', color: '#374151' },

  divider: { height: 1, backgroundColor: '#E5E7EB', marginVertical: 24 },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: '#111827', marginBottom: 12 },
  description: { fontSize: 15, lineHeight: 24, color: '#4B5563' },

  // Amenities
  amenitiesGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  amenityChip: { 
    flexDirection: 'row', alignItems: 'center', 
    backgroundColor: '#fff', borderWidth: 1, borderColor: '#E5E7EB',
    paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20 
  },
  amenityText: { fontSize: 13, fontWeight: '500', color: '#374151', marginLeft: 6 },

  addressText: { fontSize: 15, color: '#4B5563', marginBottom: 12 },
  mapBtn: { 
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', 
    borderWidth: 1, borderColor: '#D1D5DB', borderRadius: 8, 
    paddingVertical: 12, marginTop: 4, backgroundColor: '#F9FAFB'
  },
  mapBtnText: { marginLeft: 8, fontWeight: '600', color: '#374151' },

  // Policies
  policyBox: { backgroundColor: '#F3F4F6', padding: 16, borderRadius: 12, marginTop: 24 },
  policyLabel: { fontSize: 13, fontWeight: '700', color: '#111827', marginBottom: 2 },
  policyText: { fontSize: 14, color: '#4B5563' },

  // Host
  hostRow: { flexDirection: 'row', alignItems: 'center', marginTop: 30, marginBottom: 10 },
  hostAvatar: { 
    width: 50, height: 50, borderRadius: 25, backgroundColor: '#111827', 
    justifyContent: 'center', alignItems: 'center', marginRight: 12 
  },

  // Footer
  footer: { 
    backgroundColor: '#fff', 
    borderTopWidth: 1, borderTopColor: '#E5E7EB',
    elevation: 20, shadowColor: '#000', shadowOffset: {width: 0, height: -2}, shadowOpacity: 0.1, shadowRadius: 10 
  },
  footerInner: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20 },
  priceFooter: { fontSize: 20, fontWeight: '800', color: '#111827' },
  perHrFooter: { fontSize: 12, color: '#6B7280' },
  bookBtn: { 
    backgroundColor: '#EAB308', 
    paddingHorizontal: 32,
    paddingVertical: 14, 
    borderRadius: 12, 
    elevation: 2 
  },
  bookBtnText: { fontSize: 16, fontWeight: '800', color: '#111827' }
}); 