import React, { useState, useEffect, useContext } from 'react';
import { 
  View, Text, StyleSheet, SafeAreaView, TouchableOpacity, 
  ScrollView, TextInput, Alert, ActivityIndicator, Image, Platform, KeyboardAvoidingView 
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { AuthContext } from '../authState'; 
import { theme } from '../theme';

// ⚠️ Ensure this matches API_BASE in AllStudios.tsx
const API_BASE = 'https://api.beeechoo.com'; 

const DEFAULT_AMENITIES = [
  "AC", "Parking", "Restroom", "Changing Room", "Lighting", 
  "Sound System", "WiFi", "Green Screen", "Props", "Mirror Wall"
];

const DEFAULT_CATEGORIES = [
  "Photography", "Videography", "Podcast", "Dance", "Music", "Fitness", "Workshop"
];

export default function CreateStudio() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { token } = useContext(AuthContext);

  // Check if we are in "Edit Mode"
  const existingStudio = route.params?.studio;
  const isEdit = !!existingStudio;

  // --- STATE ---
  const [loading, setLoading] = useState(false);
  
  // Fields
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [venueName, setVenueName] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [mapLink, setMapLink] = useState('');
  const [hourlyRate, setHourlyRate] = useState('');
  const [maxPeople, setMaxPeople] = useState('');
  
  const [category, setCategory] = useState('');
  const [amenities, setAmenities] = useState<string[]>([]);
  
  // Images
  const [coverImage, setCoverImage] = useState<any>(null); // { uri, type, name }
  const [coverPreview, setCoverPreview] = useState<string | null>(null);

  // --- INITIALIZE FOR EDIT ---
  useEffect(() => {
    if (existingStudio) {
      setTitle(existingStudio.title || '');
      setDescription(existingStudio.description || '');
      setVenueName(existingStudio.venueName || '');
      setAddress(existingStudio.address || '');
      setCity(existingStudio.city || '');
      setMapLink(existingStudio.mapLink || '');
      setHourlyRate(existingStudio.hourlyRate ? String(existingStudio.hourlyRate) : '');
      setMaxPeople(existingStudio.maxPeople ? String(existingStudio.maxPeople) : '');
      
      const cat = existingStudio.categories?.[0] || '';
      setCategory(cat);
      setAmenities(existingStudio.amenities || []);
      
      if (existingStudio.coverImageUrl) {
        setCoverPreview(existingStudio.coverImageUrl);
      }
    }
  }, [existingStudio]);

  // --- HANDLERS ---

  const pickImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.7,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        setCoverImage(asset);
        setCoverPreview(asset.uri);
      }
    } catch (e) {
      Alert.alert("Error", "Could not pick image");
    }
  };

  const toggleAmenity = (item: string) => {
    if (amenities.includes(item)) {
      setAmenities(prev => prev.filter(a => a !== item));
    } else {
      setAmenities(prev => [...prev, item]);
    }
  };

  const handleSubmit = async () => {
    if (!token) return Alert.alert("Error", "You must be logged in.");

    // Validation
    if (!title.trim()) return Alert.alert("Missing Field", "Studio Title is required.");
    if (!hourlyRate.trim()) return Alert.alert("Missing Field", "Hourly Rate is required.");
    if (!isEdit && !coverImage) return Alert.alert("Missing Field", "Cover Image is required.");

    setLoading(true);

    try {
      const url = isEdit 
        ? `${API_BASE}/studios/${existingStudio.id}`
        : `${API_BASE}/studios`; 
      
      const method = isEdit ? 'PUT' : 'POST';
      const headers: any = {
        'Accept': 'application/json',
        'Authorization': `Bearer ${token}`,
      };

      let body;

      // Handle EDIT Mode (Text Only) - No new image selected
      if (isEdit && !coverImage) {
        headers['Content-Type'] = 'application/json';
        body = JSON.stringify({
            title, description, venueName, address, city, mapLink, 
            hourlyRate: Number(hourlyRate),
            maxPeople: Number(maxPeople),
            categories: [category],
            amenities
        });
      } 
      // Handle CREATE or EDIT WITH IMAGE (FormData)
      else {
        const formData = new FormData();
        formData.append('title', title.trim());
        formData.append('hourlyRate', hourlyRate.trim());
        if (description) formData.append('description', description.trim());
        if (venueName) formData.append('venueName', venueName.trim());
        if (address) formData.append('address', address.trim());
        if (city) formData.append('city', city.trim());
        if (mapLink) formData.append('mapLink', mapLink.trim());
        if (maxPeople) formData.append('maxPeople', maxPeople.trim());

        if (category) formData.append('categories', JSON.stringify([category]));
        formData.append('amenities', JSON.stringify(amenities));

        if (coverImage) {
          const uriParts = coverImage.uri.split('.');
          const ext = uriParts[uriParts.length - 1].toLowerCase();
          let type = `image/${ext}`;
          if (ext === 'jpg') type = 'image/jpeg';
          if (ext === 'png') type = 'image/png';

          const imageFile = {
            uri: Platform.OS === 'ios' ? coverImage.uri.replace('file://', '') : coverImage.uri,
            name: `studio_cover.${ext}`,
            type: type, 
          };
          formData.append('coverImage', imageFile as any);
        }
        body = formData;
      }

      const response = await fetch(url, { method, headers, body });
      const resText = await response.text(); 
      
      let resJson;
      try {
        resJson = JSON.parse(resText);
      } catch (e) {
        throw new Error("Server response error. Please try again.");
      }

      if (!response.ok) {
        throw new Error(resJson.error || resJson.message || "Failed to save studio");
      }

      Alert.alert("Success", isEdit ? "Studio updated!" : "Studio created successfully!", [
        { text: "OK", onPress: () => navigation.goBack() }
      ]);

    } catch (e: any) {
      console.error("[CreateStudio] Error:", e);
      Alert.alert("Error", e.message || "Could not connect to server");
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{flex:1}}>
          <View style={styles.header}>
            <TouchableOpacity onPress={() => navigation.goBack()} style={{ padding: 4 }}>
                <Ionicons name="arrow-back" size={24} color="#111827" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>{isEdit ? 'Edit Studio' : 'List Your Studio'}</Text>
            <View style={{ width: 28 }} />
          </View>
          
          <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
            
            <Text style={styles.label}>Cover Image *</Text>
            <TouchableOpacity style={styles.imagePicker} onPress={pickImage}>
                {coverPreview ? (
                    <Image source={{ uri: coverPreview }} style={styles.previewImage} />
                ) : (
                    <View style={styles.placeholder}>
                        <Ionicons name="camera-outline" size={32} color="#9CA3AF" />
                        <Text style={styles.placeholderText}>Tap to upload cover</Text>
                    </View>
                )}
                {coverPreview && (
                    <View style={styles.editIcon}>
                        <Ionicons name="pencil" size={14} color="#fff" />
                    </View>
                )}
            </TouchableOpacity>

            <InputLabel label="Studio Name *" value={title} onChangeText={setTitle} placeholder="e.g. Daylight Creative Space" />
            
            <View style={styles.row}>
                <InputLabel label="Hourly Rate (₹) *" value={hourlyRate} onChangeText={setHourlyRate} placeholder="1500" keyboardType="numeric" containerStyle={{ flex: 1 }} />
                <View style={{ width: 12 }} />
                <InputLabel label="Max Guests" value={maxPeople} onChangeText={setMaxPeople} placeholder="10" keyboardType="numeric" containerStyle={{ flex: 1 }} />
            </View>

            <Text style={styles.label}>Category</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
                {DEFAULT_CATEGORIES.map((cat) => (
                    <TouchableOpacity 
                        key={cat} 
                        style={[styles.chip, category === cat && styles.chipSelected]}
                        onPress={() => setCategory(cat)}
                    >
                        <Text style={[styles.chipText, category === cat && styles.chipTextSelected]}>{cat}</Text>
                    </TouchableOpacity>
                ))}
            </ScrollView>
            
            <Text style={styles.label}>Description</Text>
            <TextInput
                style={[styles.input, { height: 100, textAlignVertical: 'top' }]}
                value={description}
                onChangeText={setDescription}
                placeholder="Describe your studio..."
                multiline
            />

            <Text style={styles.sectionHeader}>Location</Text>
            <InputLabel label="Venue Name" value={venueName} onChangeText={setVenueName} placeholder="e.g. BeeEchoo Studios" />
            <InputLabel label="City" value={city} onChangeText={setCity} placeholder="Mumbai" />
            <InputLabel label="Full Address" value={address} onChangeText={setAddress} placeholder="Street, Building, Area" />
            <InputLabel label="Google Maps Link" value={mapLink} onChangeText={setMapLink} placeholder="https://maps.google.com/..." />

            <Text style={styles.sectionHeader}>Amenities</Text>
            <View style={styles.amenitiesContainer}>
                {DEFAULT_AMENITIES.map((am) => {
                    const isSelected = amenities.includes(am);
                    return (
                        <TouchableOpacity 
                            key={am} 
                            style={[styles.chip, isSelected && styles.chipSelected]}
                            onPress={() => toggleAmenity(am)}
                        >
                            <Text style={[styles.chipText, isSelected && styles.chipTextSelected]}>{am}</Text>
                        </TouchableOpacity>
                    );
                })}
            </View>

            <TouchableOpacity 
                style={[styles.submitBtn, loading && { opacity: 0.7 }]} 
                onPress={handleSubmit}
                disabled={loading}
            >
                {loading ? (
                    <ActivityIndicator color="#fff" />
                ) : (
                    <Text style={styles.submitBtnText}>{isEdit ? 'Save Changes' : 'Create Studio'}</Text>
                )}
            </TouchableOpacity>
            
            <View style={{ height: 40 }} />
          </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const InputLabel = ({ label, value, onChangeText, placeholder, keyboardType, containerStyle }: any) => (
    <View style={[{ marginBottom: 16 }, containerStyle]}>
        <Text style={styles.label}>{label}</Text>
        <TextInput
            style={styles.input}
            value={value}
            onChangeText={onChangeText}
            placeholder={placeholder}
            placeholderTextColor="#9CA3AF"
            keyboardType={keyboardType}
        />
    </View>
);

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  header: { 
      flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
      paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F3F4F6' 
  },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#111827' },
  content: { padding: 20 },
  label: { fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 6 },
  input: { 
      borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 10, 
      paddingHorizontal: 12, paddingVertical: 10, fontSize: 15, color: '#111827',
      backgroundColor: '#F9FAFB'
  },
  row: { flexDirection: 'row' },
  imagePicker: { 
      height: 180, backgroundColor: '#F3F4F6', borderRadius: 12, 
      marginBottom: 20, overflow: 'hidden', justifyContent: 'center', alignItems: 'center',
      borderWidth: 1, borderColor: '#E5E7EB', borderStyle: 'dashed'
  },
  previewImage: { width: '100%', height: '100%' },
  placeholder: { alignItems: 'center' },
  placeholderText: { color: '#9CA3AF', marginTop: 8, fontSize: 14 },
  editIcon: {
      position: 'absolute', bottom: 10, right: 10, backgroundColor: '#000', padding: 6, borderRadius: 20
  },
  sectionHeader: { fontSize: 16, fontWeight: '700', color: '#111827', marginTop: 10, marginBottom: 16 },
  amenitiesContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 24 },
  chip: { 
      paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, 
      borderWidth: 1, borderColor: '#E5E7EB', backgroundColor: '#fff', marginRight: 8, marginBottom: 8
  },
  chipSelected: { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary },
  chipText: { fontSize: 13, color: '#6B7280', fontWeight: '500' },
  chipTextSelected: { color: '#fff' },
  submitBtn: {
      backgroundColor: theme.colors.primary, paddingVertical: 16, borderRadius: 12, alignItems: 'center', marginTop: 10
  },
  submitBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' }
});