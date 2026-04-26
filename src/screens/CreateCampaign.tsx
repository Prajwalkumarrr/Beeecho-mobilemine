import React, { useState, useEffect, useContext } from 'react';
import { 
  View, Text, StyleSheet, TextInput, TouchableOpacity, 
  ScrollView, Image, ActivityIndicator, Alert, SafeAreaView, StatusBar, KeyboardAvoidingView, Platform, Switch
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { AuthContext } from '../authState'; 

type RootStackParamList = {
  CreateCampaign: { editMode?: boolean; campaignData?: any };
};

const BASE_URL = 'https://api.beeechoo.com/campaigns';
const CATEGORIES = ['Music', 'Tech', 'Dance', 'Art', 'Fashion', 'Gaming', 'Food', 'Lifestyle', 'Travel', 'Fitness'];
const GENDERS = ['male', 'female', 'other'];
const PLATFORMS = ['online', 'offline', 'both'];

export default function CreateCampaign() {
  const navigation = useNavigation();
  const route = useRoute<RouteProp<RootStackParamList, 'CreateCampaign'>>();
  const { token } = useContext(AuthContext);

  const { editMode, campaignData } = route.params || {};

  // --- Basic Info ---
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [image, setImage] = useState<string | null>(null);
  const [durationDays, setDurationDays] = useState('7'); 

  // --- New Compensation Fields ---
  const [payPerCreator, setPayPerCreator] = useState('');
  const [payTotal, setPayTotal] = useState('');
  const [currency, setCurrency] = useState('INR'); // Default currency

  // --- New Targeting Fields ---
  const [openings, setOpenings] = useState('1');
  const [preferredGender, setPreferredGender] = useState<string | null>(null); // null means Any
  const [targetPlatform, setTargetPlatform] = useState('online');
  const [location, setLocation] = useState('');
  const [language, setLanguage] = useState('');

  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (editMode && campaignData) {
      setTitle(campaignData.title);
      setDescription(campaignData.description || '');
      setCategory(campaignData.category);
      setImage(campaignData.imageUrl || null);
      
      // Populate new fields if they exist
      if(campaignData.payPerCreator) setPayPerCreator(String(campaignData.payPerCreator));
      if(campaignData.payTotal) setPayTotal(String(campaignData.payTotal));
      if(campaignData.currency) setCurrency(campaignData.currency);
      
      if(campaignData.openings) setOpenings(String(campaignData.openings));
      if(campaignData.preferredGender) setPreferredGender(campaignData.preferredGender);
      if(campaignData.platform) setTargetPlatform(campaignData.platform);
      if(campaignData.location) setLocation(campaignData.location);
      if(campaignData.language) setLanguage(campaignData.language);
    }
  }, [editMode, campaignData]);

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [16, 9],
      quality: 0.7,
    });

    if (!result.canceled) {
      setImage(result.assets[0].uri);
    }
  };

  const handleSubmit = async () => {
    if (!title || !category || !image) {
      Alert.alert("Missing Fields", "Please fill title, category and select an image.");
      return;
    }

    setLoading(true);

    try {
      // Prepare common data payload (for JSON)
      const payload: any = {
        title,
        description,
        category,
        payPerCreator: payPerCreator ? parseInt(payPerCreator) : null,
        payTotal: payTotal ? parseInt(payTotal) : null,
        currency,
        openings: parseInt(openings) || 1,
        preferredGender,
        platform: targetPlatform,
        location,
        language
      };

      // ---------------------------------------------------------
      // 🅰️ UPDATE EXISTING CAMPAIGN
      // ---------------------------------------------------------
      if (editMode && campaignData) {
        
        // 1. Update Text (JSON)
        const textResponse = await fetch(`${BASE_URL}/${campaignData.id}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify(payload)
        });

        if (!textResponse.ok) throw new Error("Failed to update details");

        // 2. Update Image (Multipart) - Only if changed
        if (image !== campaignData.imageUrl) {
          const formData = new FormData();
          formData.append('image', {
            uri: image,
            name: 'campaign_cover.jpg',
            type: 'image/jpeg',
          } as any);

          const imageResponse = await fetch(`${BASE_URL}/${campaignData.id}/image`, {
            method: 'PATCH',
            headers: { 'Authorization': `Bearer ${token}` },
            body: formData
          });

          if (!imageResponse.ok) throw new Error("Failed to update image");
        }

        Alert.alert("Success", "Campaign updated successfully!");
        navigation.goBack();

      } 
      // ---------------------------------------------------------
      // 🅱️ CREATE NEW CAMPAIGN
      // ---------------------------------------------------------
      else {
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + parseInt(durationDays));

        const formData = new FormData();
        // Append basic fields
        formData.append('title', title);
        if (description) formData.append('description', description);
        formData.append('category', category);
        formData.append('expiresAt', expiresAt.toISOString());
        
        // Append New Fields
        if (payload.payPerCreator) formData.append('payPerCreator', String(payload.payPerCreator));
        if (payload.payTotal) formData.append('payTotal', String(payload.payTotal));
        formData.append('currency', currency);
        formData.append('openings', String(payload.openings));
        if (payload.preferredGender) formData.append('preferredGender', payload.preferredGender);
        formData.append('platform', payload.platform);
        if (payload.location) formData.append('location', payload.location);
        if (payload.language) formData.append('language', payload.language);

        // Append Image
        formData.append('image', {
          uri: image,
          name: 'campaign.jpg',
          type: 'image/jpeg',
        } as any);

        const response = await fetch(BASE_URL, {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${token}` },
          body: formData
        });

        const json = await response.json();
        
        if (!response.ok) {
            console.log("Server Error:", json);
            throw new Error(json.error || "Failed to create");
        }

        Alert.alert("Success", "Campaign created successfully!");
        navigation.goBack();
      }

    } catch (error: any) {
      console.error("Submit Error:", error);
      Alert.alert("Error", error.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const renderChip = (label: string, selected: boolean, onPress: () => void) => (
    <TouchableOpacity 
      style={[styles.chip, selected && styles.chipActive]} 
      onPress={onPress}
      key={label}
    >
      <Text style={[styles.chipText, selected && styles.chipTextActive]}>
        {label.charAt(0).toUpperCase() + label.slice(1)}
      </Text>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="close" size={28} color="#1F2937" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{editMode ? 'Edit Campaign' : 'New Campaign'}</Text>
        <View style={{ width: 28 }} /> 
      </View>

      <KeyboardAvoidingView 
        behavior={Platform.OS === "ios" ? "padding" : undefined} 
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          
          {/* Image Picker */}
          <TouchableOpacity style={styles.imagePicker} onPress={pickImage}>
            {image ? (
              <Image source={{ uri: image }} style={styles.previewImage} />
            ) : (
              <View style={styles.placeholder}>
                <Ionicons name="image-outline" size={40} color="#9CA3AF" />
                <Text style={styles.uploadText}>Add Cover Image</Text>
              </View>
            )}
            <View style={styles.editIcon}>
               <Ionicons name="camera" size={20} color="#fff" />
            </View>
          </TouchableOpacity>

          <View style={styles.form}>
            {/* === Section 1: Basic Details === */}
            <Text style={styles.sectionHeader}>Basic Details</Text>
            
            <Text style={styles.label}>Campaign Title *</Text>
            <TextInput 
              style={styles.input} 
              placeholder="e.g. Influencers needed for Brand Launch" 
              value={title}
              onChangeText={setTitle}
            />

            <Text style={styles.label}>Category *</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow}>
              {CATEGORIES.map(cat => renderChip(cat, category === cat, () => setCategory(cat)))}
            </ScrollView>

            <Text style={styles.label}>Description</Text>
            <TextInput 
              style={[styles.input, styles.textArea]} 
              placeholder="Describe requirements, deliverables, and timeline..." 
              multiline 
              numberOfLines={4}
              value={description}
              onChangeText={setDescription}
              textAlignVertical="top"
            />

            {!editMode && (
              <View style={styles.rowInputs}>
                <View style={{ flex: 1 }}>
                    <Text style={styles.label}>Duration (Days)</Text>
                    <TextInput 
                    style={styles.input} 
                    keyboardType="numeric"
                    value={durationDays}
                    onChangeText={setDurationDays}
                    />
                </View>
              </View>
            )}

            {/* === Section 2: Compensation === */}
            <View style={styles.divider} />
            <Text style={styles.sectionHeader}>Compensation</Text>

            <View style={styles.rowInputs}>
                <View style={{ flex: 1, marginRight: 10 }}>
                    <Text style={styles.label}>Pay Per Creator</Text>
                    <TextInput 
                        style={styles.input} 
                        keyboardType="numeric"
                        placeholder="0"
                        value={payPerCreator}
                        onChangeText={setPayPerCreator}
                    />
                </View>
                <View style={{ flex: 1 }}>
                    <Text style={styles.label}>Total Budget (Opt)</Text>
                    <TextInput 
                        style={styles.input} 
                        keyboardType="numeric"
                        placeholder="0"
                        value={payTotal}
                        onChangeText={setPayTotal}
                    />
                </View>
            </View>

            {/* === Section 3: Targeting === */}
            <View style={styles.divider} />
            <Text style={styles.sectionHeader}>Targeting & Requirements</Text>

            <Text style={styles.label}>Platform</Text>
            <View style={styles.chipRowContainer}>
                {PLATFORMS.map(p => renderChip(p, targetPlatform === p, () => setTargetPlatform(p)))}
            </View>

            <Text style={styles.label}>Preferred Gender</Text>
            <View style={styles.chipRowContainer}>
                {renderChip('Any', preferredGender === null, () => setPreferredGender(null))}
                {GENDERS.map(g => renderChip(g, preferredGender === g, () => setPreferredGender(g)))}
            </View>

            <View style={styles.rowInputs}>
                <View style={{ flex: 1, marginRight: 10 }}>
                    <Text style={styles.label}>Openings</Text>
                    <TextInput 
                        style={styles.input} 
                        keyboardType="numeric"
                        value={openings}
                        onChangeText={setOpenings}
                    />
                </View>
                <View style={{ flex: 1 }}>
                    <Text style={styles.label}>Language</Text>
                    <TextInput 
                        style={styles.input} 
                        placeholder="e.g. Hindi, English"
                        value={language}
                        onChangeText={setLanguage}
                    />
                </View>
            </View>

            <Text style={styles.label}>Location (City/Region)</Text>
            <TextInput 
                style={styles.input} 
                placeholder="e.g. Mumbai or 'Remote'"
                value={location}
                onChangeText={setLocation}
            />

          </View>
        </ScrollView>

        {/* Footer */}
        <View style={styles.footer}>
          <TouchableOpacity 
            style={[styles.submitBtn, loading && styles.disabledBtn]} 
            onPress={handleSubmit} 
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.submitBtnText}>
                {editMode ? 'Update Campaign' : 'Post Campaign'}
              </Text>
            )}
          </TouchableOpacity>
        </View>

      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: '#F3F4F6' },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#1F2937' },
  
  content: { paddingBottom: 20 },
  
  imagePicker: { width: '100%', height: 200, backgroundColor: '#F3F4F6', position: 'relative' },
  previewImage: { width: '100%', height: '100%', resizeMode: 'cover' },
  placeholder: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  uploadText: { marginTop: 8, color: '#6B7280', fontWeight: '600' },
  editIcon: { position: 'absolute', bottom: 12, right: 12, backgroundColor: 'rgba(0,0,0,0.6)', padding: 8, borderRadius: 20 },

  form: { padding: 20 },
  sectionHeader: { fontSize: 18, fontWeight: '800', color: '#111827', marginBottom: 15, marginTop: 5 },
  divider: { height: 1, backgroundColor: '#E5E7EB', marginVertical: 20 },

  label: { fontSize: 14, fontWeight: '600', color: '#4B5563', marginBottom: 8, marginTop: 12 },
  input: { borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 12, padding: 14, fontSize: 16, color: '#1F2937', backgroundColor: '#F9FAFB' },
  textArea: { height: 100 },
  rowInputs: { flexDirection: 'row', justifyContent: 'space-between' },

  // Chips
  chipRow: { flexDirection: 'row', marginBottom: 5 },
  chipRowContainer: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 5 },
  chip: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, backgroundColor: '#F3F4F6', marginRight: 8, marginBottom: 8, borderWidth: 1, borderColor: 'transparent' },
  chipActive: { backgroundColor: '#FFF7ED', borderColor: '#FFB800' },
  chipText: { color: '#6B7280', fontWeight: '500' },
  chipTextActive: { color: '#B45309', fontWeight: '700' },

  // Footer
  footer: {
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    backgroundColor: '#fff',
  },
  submitBtn: {
    backgroundColor: '#FFB800',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#FFB800',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 4
  },
  disabledBtn: {
    opacity: 0.7,
  },
  submitBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  }
});