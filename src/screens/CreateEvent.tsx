import React, { useState, useContext, useEffect } from 'react';
import { 
  View, Text, TextInput, ScrollView, TouchableOpacity, StyleSheet, 
  Image, Alert, ActivityIndicator, KeyboardAvoidingView, Platform, SafeAreaView 
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { AuthContext } from '../authState';
import { theme } from '../theme';

const API_BASE = 'https://api.beeechoo.com';

const CATEGORIES = [
  "AI & ML", "Web3", "Developer Meetup", "Healthcare Tech", 
  "Startup", "Data Science", "Design", "Other"
];

export default function CreateEvent() {
  const { token } = useContext(AuthContext);
  const navigation = useNavigation();
  const route = useRoute<any>();
  
  const existingEvent = route.params?.event;
  const isEdit = !!existingEvent;

  const [loading, setLoading] = useState(false);

  // --- FORM STATE ---
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [venue, setVenue] = useState('');
  const [address, setAddress] = useState('');
  const [startAt, setStartAt] = useState(''); 
  const [endAt, setEndAt] = useState('');
  const [ticketLink, setTicketLink] = useState('');
  
  const [tiers, setTiers] = useState<any[]>([]);
  const [tierName, setTierName] = useState('');
  const [tierPrice, setTierPrice] = useState('');
  const [tierBenefits, setTierBenefits] = useState(''); 

  const [banner, setBanner] = useState<any>(null); 
  const [bannerPreview, setBannerPreview] = useState<string | null>(null);

  // --- INITIALIZE FOR EDIT ---
  useEffect(() => {
    if (existingEvent) {
      setTitle(existingEvent.title || '');
      setDescription(existingEvent.description || '');
      setTicketLink(existingEvent.ticketLink || '');
      
      if (existingEvent.location) {
        const parts = existingEvent.location.split(',');
        setVenue(parts[0] || '');
        setAddress(parts.slice(1).join(',').trim());
      }

      if (existingEvent.startAt) setStartAt(existingEvent.startAt.split('T')[0]);
      if (existingEvent.endAt) setEndAt(existingEvent.endAt.split('T')[0]);

      if (existingEvent.categories && existingEvent.categories.length > 0) {
        setCategory(existingEvent.categories[0]);
      }

      // ✅ FIXED: Convert sponsorships to the expected format
      if (existingEvent.sponsorships && existingEvent.sponsorships.length > 0) {
        const convertedTiers = existingEvent.sponsorships.map((s: any) => ({
          tier: s.tier || s.name,
          cost: s.cost || s.price || s.amount,
          description: s.description || (s.benefits ? s.benefits.join(', ') : '')
        }));
        setTiers(convertedTiers);
      }

      if (existingEvent.bannerUrl) {
        setBannerPreview(existingEvent.bannerUrl);
      }
    }
  }, [existingEvent]);

  // --- HANDLERS ---
  const pickImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [16, 9],
        quality: 0.7,
      });

      if (!result.canceled && result.assets[0]) {
        setBanner(result.assets[0]);
        setBannerPreview(result.assets[0].uri);
      }
    } catch (e) {
      Alert.alert("Error", "Could not select image");
    }
  };

  // ✅ FIXED: Create tier in the correct format
  const addSponsorshipTier = () => {
    if (!tierName || !tierPrice) return Alert.alert("Missing Info", "Tier name and price are required.");
    
    const newTier = {
      tier: tierName.trim(),
      cost: parseFloat(tierPrice) || 0,
      description: tierBenefits.trim()
    };
    
    setTiers([...tiers, newTier]);
    setTierName(''); 
    setTierPrice(''); 
    setTierBenefits('');
  };

  const removeTier = (index: number) => {
    const newTiers = [...tiers];
    newTiers.splice(index, 1);
    setTiers(newTiers);
  };

  const handlePublish = async () => {
    if (!token) return Alert.alert("Error", "You are not logged in.");
    if (!title || !startAt || !ticketLink) {
      return Alert.alert("Missing Fields", "Title, Start Date, and Ticket Link are required.");
    }
    
    setLoading(true);

    try {
      const formData = new FormData();
      
      // Text Fields
      formData.append('title', title.trim());
      formData.append('categories', JSON.stringify([category || "Other"])); 
      formData.append('description', description.trim() || "");
      
      const locString = [venue, address].filter(Boolean).join(', ');
      formData.append('location', locString);

      // Dates
      formData.append('startAt', new Date(startAt).toISOString()); 
      if (endAt) formData.append('endAt', new Date(endAt).toISOString());
      
      formData.append('ticketLink', ticketLink.trim());
      
      // ✅ FIXED: Send sponsorships in the correct format
      formData.append('sponsorships', JSON.stringify(tiers));

      // Image
      if (banner) {
        const uri = banner.uri;
        const fileName = uri.split('/').pop() || 'banner.jpg';
        const match = /\.(\w+)$/.exec(fileName);
        const type = match ? `image/${match[1]}` : `image/jpeg`;

        formData.append('banner', {
          uri: Platform.OS === 'ios' ? uri.replace('file://', '') : uri,
          name: fileName,
          type: type,
        } as any);
      }

      const url = isEdit ? `${API_BASE}/events/${existingEvent.id}` : `${API_BASE}/events`;
      const method = isEdit ? 'PUT' : 'POST';

      console.log('Sending request to:', url);
      console.log('Tiers being sent:', JSON.stringify(tiers, null, 2));

      const res = await fetch(url, {
        method: method,
        headers: {
          'Accept': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: formData,
      });

      const contentType = res.headers.get("content-type");
      let responseData;

      if (contentType && contentType.includes("application/json")) {
        responseData = await res.json();
      } else {
        const textError = await res.text();
        console.log("Server non-JSON error:", textError);
        throw new Error("Server error occurred. Please try again later.");
      }

      if (!res.ok) {
        throw new Error(responseData.error || responseData.message || "Failed to save event");
      }

      Alert.alert("Success", `Event ${isEdit ? 'Updated' : 'Published'} Successfully!`, [
        { text: "OK", onPress: () => navigation.goBack() }
      ]);

    } catch (e: any) {
      console.error("Publish Error:", e);
      Alert.alert("Network Error", e.message || "Something went wrong. Check your connection.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
        <View style={styles.header}>
            <TouchableOpacity onPress={() => navigation.goBack()}>
                <Ionicons name="arrow-back" size={24} color="#000" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>{isEdit ? 'Edit Event' : 'Create New Event'}</Text>
            <View style={{ width: 24 }} />
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          
          <Text style={styles.subHeader}>
            {isEdit ? 'Update your event details below' : 'List your event and start selling tickets'}
          </Text>

          <SectionHeader title="Basic Information" />
          <InputGroup label="Event Title *" placeholder="Global Tech Summit 2025" value={title} onChangeText={setTitle} />
          
          <Text style={styles.label}>Category</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 15 }}>
            {CATEGORIES.map((cat) => (
                <TouchableOpacity 
                    key={cat} 
                    style={[styles.chip, category === cat && styles.chipActive]} 
                    onPress={() => setCategory(cat)}
                >
                    <Text style={[styles.chipText, category === cat && styles.chipTextActive]}>{cat}</Text>
                </TouchableOpacity>
            ))}
          </ScrollView>

          <InputGroup label="Description" placeholder="Event description..." value={description} onChangeText={setDescription} multiline numberOfLines={4} style={{ height: 100, textAlignVertical: 'top' }} />

          <SectionHeader title="Location & Schedule" />
          <InputGroup label="Venue Name" placeholder="e.g. The Grand Hall" value={venue} onChangeText={setVenue} />
          <InputGroup label="Address" placeholder="e.g. New York, NY" value={address} onChangeText={setAddress} />
          
          <View style={styles.row}>
             <InputGroup containerStyle={{ flex: 1, marginRight: 8 }} label="Start (YYYY-MM-DD)*" placeholder="2025-12-29" value={startAt} onChangeText={setStartAt} />
             <InputGroup containerStyle={{ flex: 1 }} label="End (Optional)" placeholder="2025-12-29" value={endAt} onChangeText={setEndAt} />
          </View>

          <SectionHeader title="Tickets" />
          <InputGroup label="Ticket Link *" placeholder="https://..." value={ticketLink} onChangeText={setTicketLink} />

          <SectionHeader title="Sponsorship Details" />
          {tiers.map((t, index) => (
            <View key={index} style={styles.tierItem}>
                <View style={{ flex: 1 }}>
                    <Text style={styles.tierName}>{t.tier} — ₹{t.cost?.toLocaleString('en-IN')}</Text>
                    <Text style={styles.tierBenefits} numberOfLines={1}>{t.description || 'No benefits listed'}</Text>
                </View>
                <TouchableOpacity onPress={() => removeTier(index)}>
                    <Ionicons name="trash-outline" size={20} color="#EF4444" />
                </TouchableOpacity>
            </View>
          ))}

          <View style={styles.addTierBox}>
             <View style={styles.row}>
                <InputGroup containerStyle={{ flex: 2, marginRight: 8 }} label="Tier Name" placeholder="Gold Sponsor" value={tierName} onChangeText={setTierName} />
                <InputGroup containerStyle={{ flex: 1 }} label="Price (₹)" placeholder="50000" keyboardType="numeric" value={tierPrice} onChangeText={setTierPrice} />
             </View>
             <InputGroup label="Benefits (comma separated)" placeholder="Logo on stage, VIP seating, 5 passes..." value={tierBenefits} onChangeText={setTierBenefits} />
             <TouchableOpacity style={styles.addTierBtn} onPress={addSponsorshipTier}>
                <Text style={styles.addTierText}>+ Add Sponsorship Tier</Text>
             </TouchableOpacity>
          </View>

          <SectionHeader title="Media & Branding" />
          <Text style={styles.label}>Event Banner (16:9)</Text>
          <TouchableOpacity style={styles.uploadBox} onPress={pickImage}>
             {bannerPreview ? (
                <Image source={{ uri: bannerPreview }} style={styles.uploadedImage} />
             ) : (
                <>
                    <Ionicons name="cloud-upload-outline" size={32} color={theme.colors.primary} />
                    <Text style={styles.uploadText}>Tap to browse files</Text>
                    <Text style={styles.uploadSub}>PNG, JPG, up to 10MB</Text>
                </>
             )}
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.publishBtn, loading && { opacity: 0.7 }]} 
            onPress={handlePublish} 
            disabled={loading}
          >
            {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.publishText}>{isEdit ? 'Update Event' : 'Publish Event'}</Text>}
          </TouchableOpacity>
          <View style={{ height: 40 }} />

        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// --- HELPERS ---
function SectionHeader({ title }: { title: string }) {
    return <Text style={styles.sectionHeader}>{title}</Text>;
}

function InputGroup({ label, style, containerStyle, ...props }: any) {
    return (
        <View style={[{ marginBottom: 15 }, containerStyle]}>
            <Text style={styles.label}>{label}</Text>
            <TextInput 
                style={[styles.input, style]} 
                placeholderTextColor="#9CA3AF"
                {...props} 
            />
        </View>
    );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#fff' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F3F4F6' },
  headerTitle: { fontSize: 18, fontWeight: '700' },
  scrollContent: { padding: 20 },
  subHeader: { color: '#6B7280', marginBottom: 20 },
  sectionHeader: { fontSize: 18, fontWeight: '800', marginTop: 10, marginBottom: 15, color: '#111827' },
  label: { fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 6 },
  input: { backgroundColor: '#F9FAFB', borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 8, padding: 12, fontSize: 15, color: '#111827' },
  row: { flexDirection: 'row' },
  chip: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, backgroundColor: '#F3F4F6', marginRight: 8, borderWidth: 1, borderColor: '#E5E7EB' },
  chipActive: { backgroundColor: '#EEF2FF', borderColor: theme.colors.primary },
  chipText: { fontSize: 13, color: '#4B5563', fontWeight: '600' },
  chipTextActive: { color: theme.colors.primary },
  tierItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#F0FDF4', padding: 12, borderRadius: 8, marginBottom: 10, borderWidth: 1, borderColor: '#DCFCE7' },
  tierName: { fontWeight: '700', color: '#166534', fontSize: 14 },
  tierBenefits: { fontSize: 12, color: '#15803D', marginTop: 2 },
  addTierBox: { backgroundColor: '#F9FAFB', padding: 15, borderRadius: 12, borderWidth: 1, borderColor: '#E5E7EB', marginBottom: 20 },
  addTierBtn: { alignItems: 'center', padding: 10 },
  addTierText: { color: theme.colors.primary, fontWeight: '700' },
  uploadBox: { height: 160, borderWidth: 1, borderColor: '#D1D5DB', borderStyle: 'dashed', borderRadius: 12, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F9FAFB', marginBottom: 20 },
  uploadText: { fontWeight: '600', marginTop: 10, color: '#4B5563' },
  uploadSub: { fontSize: 12, color: '#9CA3AF' },
  uploadedImage: { width: '100%', height: '100%', borderRadius: 12 },
  publishBtn: { backgroundColor: theme.colors.primary, padding: 18, borderRadius: 12, alignItems: 'center' },
  publishText: { color: '#fff', fontWeight: '800', fontSize: 16 }
});