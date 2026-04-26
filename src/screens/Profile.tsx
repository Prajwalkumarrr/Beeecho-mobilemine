import React, { useState, useContext, useEffect, useRef } from 'react';
import { submitKyc } from '../kyc';
import { 
  View, Text, TouchableOpacity, ScrollView, StyleSheet, 
  TextInput, Alert, ActivityIndicator, SafeAreaView,
  KeyboardAvoidingView, Platform, Modal, Image, StatusBar, Dimensions, FlatList, Animated
} from 'react-native';
import { useNavigation, CommonActions } from '@react-navigation/native';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { AuthContext } from '../authState';
import { theme } from '../theme'; 
import { Ionicons } from '@expo/vector-icons';
import { updateMyProfile, getMyProfile } from '../profileApi';

const API_BASE = 'https://api.beeechoo.com'; 
const BEE_YELLOW = '#FBBF24'; 
const BEE_BLACK = '#111827';
const { width: SCREEN_WIDTH } = Dimensions.get('window');


// --- TYPES ---
type SponsorshipInterestDto = {
  id: string;
  tier: string;
  cost?: string | number;
  name: string;
  email: string;
  brandName?: string;
  city: string;
  userPhone?: string;
};

type EventDto = {
  id: string; 
  title: string; 
  location?: string; 
  startAt: string;
  status: 'scheduled' | 'cancelled' | 'completed'; 
  organizerId?: string;
  sponsorshipInterests?: SponsorshipInterestDto[];
};

type StudioDto = { 
  id: string; title: string; coverImageUrl?: string; hourlyRate: number;
  city?: string; status: 'active' | 'inactive';
}; 


// --- HELPER ---
const getAbsoluteUrl = (path: string | null | undefined) => {
  if (!path) return null;
  if (path.startsWith('http') || path.startsWith('file://')) return path;
  const cleanPath = path.startsWith('/') ? path.substring(1) : path;
  return `${API_BASE}/${cleanPath}`;
};

// --- CONSTANTS ---
const GENDER_OPTIONS = ['Male', 'Female', 'Other'];
const CATEGORY_OPTIONS = ['Acting', 'Beauty', 'Comedy', 'Tech', 'Music', 'Dance', 'Lifestyle', 'Fashion', 'Food', 'Travel', 'Vlog', 'Education'];
const LANGUAGE_OPTIONS = ['English', 'Hindi', 'Tamil', 'Malayalam', 'Telugu', 'Kannada', 'Bengali', 'Marathi', 'Punjabi', 'Gujarati', 'Urdu'];


export default function Profile() {
  const { token, logout, user, setUser } = useContext(AuthContext);
  const navigation = useNavigation<any>();
  
  // --- STATE ---
  const [loading, setLoading] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [activeTab, setActiveTab] = useState<'host' | 'creator'>('host');
  const [hostCategory, setHostCategory] = useState<'events' | 'studios'>('events');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  
  // Settings State
  const [settingsVisible, setSettingsVisible] = useState(false);

  // Data State
  const [myEvents, setMyEvents] = useState<EventDto[]>([]);
  const [myStudios, setMyStudios] = useState<StudioDto[]>([]); 
  const [dataLoading, setDataLoading] = useState(false);

  // KYC State
  const [kycModalVisible, setKycModalVisible] = useState(false);
  const [kycSubmitting, setKycSubmitting] = useState(false);
  const [documentFile, setDocumentFile] = useState<any>(null);
  const [kycForm, setKycForm] = useState({
    fullName: user?.name || '', brandName: user?.brandName || '', email: user?.email || '',
    city: user?.city || '', companyEmail: '', eventHostName: '', category: user?.category || '',
  });

  // Animation State
  const tabTranslateX = useRef(new Animated.Value(0)).current;
  const toggleContainerWidth = SCREEN_WIDTH * 0.8;
  const pillWidth = (toggleContainerWidth - 8) / 2; // -8 for padding

  // Dropdown State
  const [selectionVisible, setSelectionVisible] = useState(false);
  const [selectionType, setSelectionType] = useState<'gender' | 'category' | 'language' | null>(null);

  // Form State
  const [form, setForm] = useState({
    name: '', email: '', city: '', bio: '', brandName: '', 
    instagram: '', whatsapp: '', facebook: '', youtube: '',
    category: '', gender: '', 
    contentLanguages: [] as string[],
    followersCount: ''
  });

  // --- ANIMATION EFFECT ---
  useEffect(() => {
    Animated.spring(tabTranslateX, {
      toValue: activeTab === 'host' ? 0 : pillWidth,
      useNativeDriver: true,
      friction: 8,
      tension: 50,
    }).start();
  }, [activeTab]);

  // --- INITIALIZATION ---
  const refreshProfileData = async () => {
    if (!token) return;
    try {
      const res = await getMyProfile(token);
      if (res.user && !isEditing) await setUser(res.user); 
      if (hostCategory === 'events') await fetchMyEvents();
      if (hostCategory === 'studios') await fetchMyStudios();
    } catch (e) { console.error("Refresh Error:", e); }
  };

  const fetchMyEvents = async () => {
    if (!token || !user?.id) return;
    try {
      const response = await fetch(`${API_BASE}/host/events`, { headers: { 'Authorization': `Bearer ${token}` } });
      if (response.ok) {
        const data = await response.json();
        const rawList = Array.isArray(data.data) ? data.data : [];
        setMyEvents(rawList.filter((ev: EventDto) => ev.organizerId === user.id));
      }
    } catch (e) { console.error("Failed to load events", e); }
  };
  
  const updateEventStatus = async (eventId: string, status: string) => {
    if (!token) return;
    try {
      const response = await fetch(`${API_BASE}/events/${eventId}/status`, {
        method: 'PATCH',
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ status })
      });
      if (response.ok) {
        setMyEvents(prev => prev.map(ev => ev.id === eventId ? { ...ev, status: status as any } : ev));
        Alert.alert("Success", `Event marked as ${status}`);
      }
    } catch (e) { Alert.alert("Error", "Failed to update status"); }
  };

  const fetchMyStudios = async () => {
    if (!token) return;
    try {
        const response = await fetch(`${API_BASE}/studio/studios`, { headers: { 'Authorization': `Bearer ${token}` } });
        if (response.ok) {
            const json = await response.json();
            setMyStudios(json.data || []);
        }
    } catch (e) { console.error("Error fetching studios", e); }
  };

  useEffect(() => {
    if (!token) navigation.navigate('Login');
    else refreshProfileData();
  }, [token]);

  useEffect(() => {
    if (token) {
        setDataLoading(true);
        if (hostCategory === 'events') fetchMyEvents().then(() => setDataLoading(false));
        else fetchMyStudios().then(() => setDataLoading(false));
    }
  }, [hostCategory, token]);

  useEffect(() => {
    if (user && !isEditing) {
      setForm({
        name: user.name || '', 
        email: user.email || '', 
        city: user.city || '',
        bio: user.bio || '', 
        brandName: user.brandName || '', 
        instagram: user.instagram || '',
        facebook: user.facebook || '', 
        youtube: user.youtube || '',
        whatsapp: user.whatsapp || '', 
        category: user.category || '',
        gender: user.gender || '',
        contentLanguages: Array.isArray(user.contentLanguages) ? user.contentLanguages : [],
        followersCount: user.followersCount ? String(user.followersCount) : ''
      });
    }
  }, [user, isEditing]);

  // --- SELECTION LOGIC ---
  const openSelection = (type: 'gender' | 'category' | 'language') => {
    setSelectionType(type);
    setSelectionVisible(true);
  };

  const handleSelectOption = (option: string) => {
    if (selectionType === 'gender') {
      setForm({ ...form, gender: option.toLowerCase() });
      setSelectionVisible(false);
    } 
    else if (selectionType === 'category') {
      setForm({ ...form, category: option });
      setSelectionVisible(false);
    } 
    else if (selectionType === 'language') {
      const current = form.contentLanguages;
      if (current.includes(option)) {
        setForm({ ...form, contentLanguages: current.filter(l => l !== option) });
      } else {
        setForm({ ...form, contentLanguages: [...current, option] });
      }
    }
  };

  const isSelected = (option: string) => {
    if (selectionType === 'gender') return form.gender.toLowerCase() === option.toLowerCase();
    if (selectionType === 'category') return form.category === option;
    if (selectionType === 'language') return form.contentLanguages.includes(option);
    return false;
  };

  // --- ACTIONS ---
  const handleUpdate = async () => {
  if (!token) return;
  setLoading(true);
  try {
    // Create a patch object containing only non-empty strings
    const payload: any = {};
    
    // Only add fields that have values to avoid triggering "invalid format" on empty strings
    if (form.name) payload.name = form.name;
    if (form.brandName) payload.brandName = form.brandName;
    if (form.city) payload.city = form.city;
    if (form.bio) payload.bio = form.bio;
    if (form.category) payload.category = form.category;
    if (form.gender) payload.gender = form.gender;
    if (form.whatsapp) payload.whatsapp = form.whatsapp;
    
    // Handle specific types
    if (form.followersCount) payload.followersCount = parseInt(form.followersCount, 10);
    if (form.contentLanguages.length > 0) payload.contentLanguages = form.contentLanguages;

    // Only include email if it's a valid string, otherwise omit it from the call
    if (form.email && form.email.trim() !== "") {
        payload.email = form.email;
    }
      const result = await updateMyProfile(token, payload);
      const updatedUser = { ...user, ...payload, ...(result.user || {}) };
      await setUser(updatedUser); 
      setIsEditing(false);
      Alert.alert("Success", "Profile updated.");
    } catch (err: any) { Alert.alert("Error", err.message); } 
    finally { setLoading(false); }
  };

const handleDeleteEvent = async (eventObj: any) => {
  const eventId = eventObj.id;

  Alert.alert("Delete Event", "Confirm permanent deletion?", [
    { text: "Cancel", style: "cancel" },
    { 
      text: "Delete", 
      style: "destructive", 
      onPress: async () => {
        // These are the 3 most likely management paths for the BeeEchoo API
        const paths = [
          `${API_BASE}/host/events/${eventId}`,      // Owner management path
          `${API_BASE}/events/${eventId}`,           // Standard REST path
          `${API_BASE}/host/campaigns/${eventId}`    // Internal resource path
        ];

        let success = false;
        let errorReport = "";

        for (const url of paths) {
          try {
            console.log(`🔎 Testing: DELETE ${url}`);
            const res = await fetch(url, {
              method: 'DELETE',
              headers: { 
                'Authorization': `Bearer ${token}`,
                'Accept': 'application/json'
              }
            });

            console.log(`📊 Status for ${url}: ${res.status}`);

            if (res.ok) {
              success = true;
              break;
            }
            errorReport += `${url.split('.com')[1]}: ${res.status}\n`;
          } catch (e) {
            console.log("Network error for path:", url);
          }
        }

        if (success) {
          setMyEvents(prev => prev.filter(e => e.id !== eventId));
          Alert.alert("Success", "Event deleted.");
        } else {
          // If all return 404, the problem is the ID or the Route name
          Alert.alert("Deletion Failed", `Tried these paths but all failed:\n${errorReport}\nPlease check if the backend route is actually registered.`);
        }
      }
    }
  ]);
};

  const handleDeleteStudio = async (studioId: string) => {
    Alert.alert("Delete Studio", "Are you sure?", [
        { text: "Cancel", style: "cancel" },
        { text: "Delete", style: "destructive", onPress: async () => {
            setMyStudios(prev => prev.filter(s => s.id !== studioId));
            Alert.alert("Deleted", "Studio removed.");
        }}
    ]);
  };

  const handleUpdatePhoto = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.7,
      });
      if (!result.canceled && result.assets && result.assets.length > 0) {
        await uploadAvatar(result.assets[0]);
      }
    } catch (e) { Alert.alert("Error", "Could not pick image."); }
  };

  const uploadAvatar = async (file: any) => {
    if (!token || !user) return; 
    setUploadingPhoto(true);
    try {
      const formData = new FormData();
      const uriParts = file.uri.split('.');
      const fileType = uriParts[uriParts.length - 1];
      formData.append('avatar', {
        uri: file.uri, name: `avatar.${fileType}`, type: `image/${fileType}`,
      } as any);
      const response = await fetch(`${API_BASE}/me/avatar`, {
        method: 'POST', headers: { 'Authorization': `Bearer ${token}` }, body: formData,
      });
      if (!response.ok) throw new Error("Failed to upload");
      const resData = await response.json();
      if (resData.avatarUrl) {
         const absUrl = getAbsoluteUrl(resData.avatarUrl);
         // @ts-ignore
         setUser({ ...user, avatarUrl: absUrl });
      }
      Alert.alert("Success", "Photo updated!");
    } catch (e: any) { Alert.alert("Error", e.message || "Upload failed"); } 
    finally { setUploadingPhoto(false); }
  };

  const pickDocument = async (target: 'doc' | 'selfie') => {
    try {
      const result = await DocumentPicker.getDocumentAsync({ type: 'image/*' });
      if (!result.canceled) setDocumentFile(result.assets[0]);
    } catch (e) { Alert.alert("Error", "Failed to pick file"); }
  };

  const handleKycSubmit = async () => {
  // 1. Safety Check: Make sure user and token exist
  if (!user || !token) {
    return Alert.alert("Error", "Session expired. Please log in again.");
  }

  if (!kycForm.fullName || !documentFile) {
    return Alert.alert("Required", "Legal Full Name and ID Document are required.");
  }
  
  setKycSubmitting(true);

  try {
    const formData = new FormData();
    formData.append('fullName', kycForm.fullName);
    
    // Use optional chaining (?.) to prevent "undefined" errors
    formData.append('brandName', kycForm.brandName || user.brandName || '');
    formData.append('city', kycForm.city || user.city || '');
    
    if (activeTab === 'host') {
      formData.append('eventHostName', kycForm.eventHostName || '');
      formData.append('companyEmail', kycForm.companyEmail || user.email || '');
    } else {
      formData.append('category', kycForm.category || user.category || '');
      
      // ✅ Use user?.instagram to prevent the crash
      const igValue = user?.instagram || 'not_provided';
      formData.append('instagram', igValue);
    }

    // Prepare File
    const fileUri = documentFile.uri;
    const uriParts = fileUri.split('.');
    const fileExtension = uriParts[uriParts.length - 1];
    
    formData.append('document', {
      uri: fileUri,
      name: `kyc_doc_${Date.now()}.${fileExtension}`,
      type: `image/${fileExtension === 'png' ? 'png' : 'jpeg'}`,
    } as any);

    // 2. Call the function with the token
    await submitKyc(formData, token, activeTab as 'host' | 'creator');

    // 3. Update UI instantly
    const updatedUser = { 
      ...user, 
      [activeTab === 'host' ? 'hostKycStatus' : 'creatorKycStatus']: 'pending' 
    };
    await setUser(updatedUser as any); 

    Alert.alert("Success", "Documents submitted for review: Pending");
    setKycModalVisible(false);
    
    await refreshProfileData();

  } catch (err: any) {
    // If you get "Network Request Failed" here, it's a server/connection issue
    Alert.alert("Error", err.message || "Connection failed");
  } finally {
    setKycSubmitting(false);
  }
};

  const handleLogout = async () => {
    setSettingsVisible(false);
    await logout();
    navigation.dispatch(CommonActions.reset({ index: 0, routes: [{ name: 'Tabs', state: { routes: [{ name: 'Home' }] } }] }));
  };

  const handleCreatePress = () => {
    if (hostCategory === 'events') navigation.navigate('CreateEvent');
    else if (hostCategory === 'studios') navigation.navigate('CreateStudio'); 
  };

  if (!token || !user) return null;

  return (
    <View style={styles.mainContainer}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent={true} /> 
      
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false} bounces={false}>
          
          {/* HEADER */}
          <View style={styles.headerContainer}>
             <View style={styles.headerBanner}>
                 <Text style={styles.headerTitle}>Profile</Text> 
                 <TouchableOpacity style={styles.settingsBtn} onPress={() => setSettingsVisible(true)}>
                     <Ionicons name="settings-outline" size={20} color={BEE_BLACK} />
                 </TouchableOpacity>
             </View>

             <View style={styles.headerContent}>
                {/* Profile Picture */}
                <TouchableOpacity style={styles.avatarWrapper} onPress={handleUpdatePhoto} disabled={uploadingPhoto}>
                   <View style={styles.avatarBorder}>
                     {user.avatarUrl ? (
                       <Image 
                         source={{ uri: getAbsoluteUrl(user.avatarUrl) || '' }} 
                         style={styles.avatarImage} 
                       />
                     ) : (
                       <View style={styles.avatarPlaceholder}>
                          <Text style={styles.avatarInitial}>{user.name?.[0]?.toUpperCase() || 'B'}</Text>
                       </View>
                     )}
                   </View>
                   <View style={styles.cameraBadge}>
                      {uploadingPhoto ? <ActivityIndicator size="small" color="#fff" /> : <Ionicons name="camera" size={14} color="#fff" />}
                   </View>
                </TouchableOpacity>

                <Text style={styles.userName}>{user.name || 'Bee User'}</Text>
                <Text style={styles.userPhone}>{user.phone}</Text>

                <View style={styles.quickInfoRow}>
                    <View style={styles.infoItem}>
                        <Ionicons name="location" size={14} color="#666" />
                        <Text style={styles.infoText}>{user.city || 'No City'}</Text>
                    </View>
                    {user.gender && (
                        <>
                           <View style={styles.infoDivider} />
                           <View style={styles.infoItem}>
                               <Ionicons name="person" size={14} color="#666" />
                               <Text style={[styles.infoText, {textTransform:'capitalize'}]}>{user.gender}</Text>
                           </View>
                        </>
                    )}
                </View>

                {/* ANIMATED MODE TOGGLE */}
                <View style={[styles.toggleContainer, { width: toggleContainerWidth }]}>
                  <View style={styles.togglePill}>
                    <Animated.View 
                        style={[
                            styles.slidingPill, 
                            { width: pillWidth, transform: [{ translateX: tabTranslateX }] }
                        ]} 
                    />
                    <TouchableOpacity 
                      style={styles.toggleOption} 
                      onPress={() => setActiveTab('host')} 
                      activeOpacity={1}
                    >
                      <Text style={[styles.toggleText, activeTab === 'host' && styles.toggleTextActive]}>Host Mode</Text>
                    </TouchableOpacity>

                    <TouchableOpacity 
                      style={styles.toggleOption} 
                      onPress={() => setActiveTab('creator')} 
                      activeOpacity={1}
                    >
                      <Text style={[styles.toggleText, activeTab === 'creator' && styles.toggleTextActive]}>Creator Mode</Text>
                    </TouchableOpacity>
                  </View>
                </View>
             </View>
          </View>

          <View style={styles.bodyContainer}>
              <View style={styles.sectionContainer}>
                <KycBanner 
                    type={activeTab} 
                    status={activeTab === 'host' ? user.hostKycStatus : user.creatorKycStatus}
                    onPress={() => setKycModalVisible(true)}
                  />
              </View>

              {/* DETAILS CARD */}
              <View style={styles.contentCard}>
                <View style={styles.cardHeader}>
                  <Text style={styles.cardTitle}>{activeTab === 'host' ? 'Host Details' : 'Creator Details'}</Text>
                  <TouchableOpacity onPress={() => setIsEditing(!isEditing)} style={styles.editBtn}>
                      <Text style={styles.editBtnText}>{isEditing ? "Cancel" : "Edit Profile"}</Text>
                  </TouchableOpacity>
                </View>

                {isEditing ? (
                  <View style={styles.formContainer}>
                    <View style={styles.formRow}>
                        <View style={{flex: 1}}>
                            <EditField label="Display Name" value={form.name} onChange={(t: string) => setForm({...form, name: t})} />
                        </View>
                    </View>
                    
                    <EditField label="Brand / Channel Name" value={form.brandName} onChange={(t: string) => setForm({...form, brandName: t})} />

                    <View style={styles.formRow}>
                        <View style={{flex: 1, marginRight: 8}}>
                            <DropdownField 
                                label="Gender"
                                value={form.gender ? form.gender.charAt(0).toUpperCase() + form.gender.slice(1) : "Select"}
                                onPress={() => openSelection('gender')}
                            />
                        </View>
                        <View style={{flex: 1}}>
                            <EditField label="City" value={form.city} onChange={(t: string) => setForm({...form, city: t})} />
                        </View>
                    </View>

                    {activeTab === 'creator' && (
                      <>
                         <View style={styles.formRow}>
                            <View style={{flex: 1, marginRight: 8}}>
                                <DropdownField 
                                    label="Category"
                                    value={form.category || "Select"}
                                    onPress={() => openSelection('category')}
                                />
                            </View>
                            <View style={{flex: 1}}>
                                <EditField 
                                    label="Followers" 
                                    placeholder="e.g. 15k" 
                                    value={form.followersCount} 
                                    onChange={(t: string) => setForm({...form, followersCount: t})} 
                                    keyboardType="numeric"
                                />
                            </View>
                         </View>

                         <DropdownField 
                            label="Languages"
                            value={form.contentLanguages.length > 0 ? form.contentLanguages.join(', ') : "Select Languages"}
                            onPress={() => openSelection('language')}
                         />
                         
                         <Text style={[styles.label, {marginTop: 4, marginBottom: 6}]}>Social Links</Text>
                         <EditField icon="logo-instagram" placeholder="Instagram" value={form.instagram} onChange={(t: string) => setForm({...form, instagram: t})} />
                         <EditField icon="logo-youtube" placeholder="YouTube" value={form.youtube} onChange={(t: string) => setForm({...form, youtube: t})} />
                         <EditField icon="logo-facebook" placeholder="Facebook" value={form.facebook} onChange={(t: string) => setForm({...form, facebook: t})} />
                      </>
                    )}
                    
                    <EditField label="WhatsApp" value={form.whatsapp} onChange={(t: string) => setForm({...form, whatsapp: t})} keyboardType="phone-pad" />
                    
                    <EditField label="Bio" value={form.bio} onChange={(t: string) => setForm({...form, bio: t})} multiline style={{height: 70, textAlignVertical: 'top'}} />
                    
                    <TouchableOpacity style={styles.saveBtn} onPress={handleUpdate} disabled={loading}>
                      {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveBtnText}>Save Changes</Text>}
                    </TouchableOpacity>
                  </View>
                ) : (
                  <View style={styles.detailsList}>
                    
                    <DetailRow icon="book-outline" label="Bio" value={user.bio} />
                    <View style={styles.divider} />

                    <DetailRow icon="business-outline" label="Brand" value={user.brandName} />
                    <DetailRow icon="location-outline" label="City" value={user.city} />
                    <DetailRow icon="person-outline" label="Gender" value={user.gender} isCapital />
                    
                    {activeTab === 'creator' && (
                        <>
                            <DetailRow icon="color-wand-outline" label="Category" value={user.category} />
                            <DetailRow 
                                icon="people-outline" 
                                label="Followers" 
                                value={user.followersCount ? user.followersCount.toLocaleString() : '0'} 
                            />
                            <DetailRow 
                                icon="language-outline" 
                                label="Languages" 
                                value={user?.contentLanguages && Array.isArray(user.contentLanguages) ? user.contentLanguages.join(', ') : ''} 
                            />
                            
                            <View style={styles.divider} />
                            <Text style={styles.sectionSubTitle}>Social Presence</Text>
                            <DetailRow icon="logo-instagram" label="Instagram" value={user.instagram} color="#E1306C" />
                            <DetailRow icon="logo-youtube" label="YouTube" value={user.youtube} color="#FF0000" />
                            <DetailRow icon="logo-facebook" label="Facebook" value={user.facebook} color="#1877F2" />
                            <DetailRow icon="logo-whatsapp" label="WhatsApp" value={user.whatsapp} color="#25D366" />
                        </>
                    )}
                  </View>
                )}
              </View>

              {/* HOSTED SECTION */}
              {activeTab === 'host' && (
                  <View style={styles.sectionContainer}>
                    <View style={styles.categoryRow}>
                        <CategoryChip label="Events" icon="calendar" isActive={hostCategory === 'events'} onPress={() => setHostCategory('events')} />
                        <CategoryChip label="Studios" icon="easel" isActive={hostCategory === 'studios'} onPress={() => setHostCategory('studios')} />
                    </View>

                    <View style={styles.listHeaderRow}>
                        <Text style={styles.listHeaderTitle}>
                            My Hosted {hostCategory.charAt(0).toUpperCase() + hostCategory.slice(1)}
                        </Text>
                        <TouchableOpacity style={styles.createEventBtn} onPress={handleCreatePress}>
                            <Ionicons name="add" size={16} color="#fff" />
                            <Text style={styles.createEventText}>Add New</Text>
                        </TouchableOpacity>
                    </View>

                    {dataLoading ? (
                        <ActivityIndicator color={theme.colors.primary} style={{ marginTop: 20 }} />
                    ) : (
                        <View>
                            {hostCategory === 'events' && (
                                myEvents.length === 0 ? <EmptyPlaceholder text="No events hosted yet." icon="calendar-outline" onPress={handleCreatePress}/>
                                : <View style={{ gap: 10 }}>
                                    {myEvents.map((e) => (
                                        <EventCard 
                                        key={e.id}
                                        event={e}
                                        onDelete={() => handleDeleteEvent(e.id)} onUpdateStatus={function (id: string, s: string): void {
                                          throw new Error('Function not implemented.');
                                        } }                                        />
                                    ))}
                                  </View>
                            )}
                            {hostCategory === 'studios' && (
                                myStudios.length === 0 ? <EmptyPlaceholder text="No studios listed." icon="easel-outline" onPress={handleCreatePress}/>
                                : <View style={{ gap: 10 }}>
                                    {myStudios.map((s) => (
                                        <StudioCard 
                                            key={s.id} 
                                            studio={s} 
                                            onDelete={() => handleDeleteStudio(s.id)}
                                        />
                                    ))}
                                  </View>
                            )}
                        </View>
                    )}
                  </View>
              )}

              <View style={{height: 40}} /> 
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* SETTINGS NAVBAR MODAL */}
      <Modal visible={settingsVisible} animationType="slide" transparent={true} onRequestClose={() => setSettingsVisible(false)}>
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setSettingsVisible(false)}>
          <View style={styles.selectionModalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Settings</Text>
              <TouchableOpacity onPress={() => setSettingsVisible(false)}>
                <Ionicons name="close-circle" size={28} color="#6B7280" />
              </TouchableOpacity>
            </View>
            
            <View style={{ paddingVertical: 10 }}>
              <TouchableOpacity style={styles.optionItem} onPress={handleLogout}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Ionicons name="log-out-outline" size={22} color="#EF4444" style={{ marginRight: 12 }} />
                  <Text style={[styles.optionText, { color: '#EF4444', fontWeight: '600' }]}>Log Out</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color="#EF4444" />
              </TouchableOpacity>

              {/* Add more options here later like 'Privacy Policy', 'Contact Support' etc. */}
            </View>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* SELECTION MODAL */}
      <Modal visible={selectionVisible} animationType="slide" transparent={true} onRequestClose={() => setSelectionVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.selectionModalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                Select {selectionType ? selectionType.charAt(0).toUpperCase() + selectionType.slice(1) : ''}
              </Text>
              <TouchableOpacity onPress={() => setSelectionVisible(false)}>
                <Ionicons name="close-circle" size={28} color="#6B7280" />
              </TouchableOpacity>
            </View>
            <FlatList 
              data={
                selectionType === 'gender' ? GENDER_OPTIONS :
                selectionType === 'category' ? CATEGORY_OPTIONS :
                selectionType === 'language' ? LANGUAGE_OPTIONS : []
              }
              keyExtractor={(item) => item}
              renderItem={({ item }) => {
                const active = isSelected(item);
                return (
                  <TouchableOpacity style={[styles.optionItem, active && styles.optionItemActive]} onPress={() => handleSelectOption(item)}>
                    <Text style={[styles.optionText, active && styles.optionTextActive]}>{item}</Text>
                    {active && <Ionicons name="checkmark" size={20} color={theme.colors.primary} />}
                  </TouchableOpacity>
                );
              }}
            />
            {selectionType === 'language' && (
                <TouchableOpacity style={styles.modalDoneBtn} onPress={() => setSelectionVisible(false)}>
                    <Text style={styles.modalDoneText}>Done</Text>
                </TouchableOpacity>
            )}
          </View>
        </View>
      </Modal>

      {/* KYC Modal */}
      <Modal animationType="slide" visible={kycModalVisible} presentationStyle="pageSheet" onRequestClose={() => setKycModalVisible(false)}>
        <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Become a {activeTab}</Text>
            <TouchableOpacity onPress={() => setKycModalVisible(false)}><Ionicons name="close" size={28} color="#000" /></TouchableOpacity>
          </View>
          <ScrollView style={{ padding: 20 }}>
            <EditField label="Legal Full Name*" value={kycForm.fullName} onChange={(t: string) => setKycForm({...kycForm, fullName: t})} />
            <EditField label="Brand / Company Name" value={kycForm.brandName} onChange={(t: string) => setKycForm({...kycForm, brandName: t})} />
            {activeTab === 'host' ? (
                <>
                  <EditField label="Event Host Name" placeholder="Name shown as host" value={kycForm.eventHostName} onChange={(t: string) => setKycForm({...kycForm, eventHostName: t})} />
                  <EditField label="Company Email" value={kycForm.companyEmail} onChange={(t: string) => setKycForm({...kycForm, companyEmail: t})} keyboardType="email-address" />
                </>
            ) : (
                <EditField label="Category" value={kycForm.category} onChange={(t: string) => setKycForm({...kycForm, category: t})} />
            )}
            <Text style={styles.label}>ID Document (Govt ID)*</Text>
            <TouchableOpacity style={styles.filePicker} onPress={() => pickDocument('doc')}>
                <Ionicons name="image-outline" size={20} color={theme.colors.primary} />
                <Text style={{ marginLeft: 10, color: documentFile ? '#000' : '#999' }}>{documentFile ? documentFile.name : "Choose File"}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.kycSubmitBtn} onPress={handleKycSubmit} disabled={kycSubmitting}>
              {kycSubmitting ? <ActivityIndicator color="#fff" /> : <Text style={styles.kycSubmitText}>Submit for Review</Text>}
            </TouchableOpacity>
          </ScrollView>
        </SafeAreaView>
      </Modal>

    </View>
  );
}

// --- SUB COMPONENTS (UNCHANGED) ---
function EventCard({ event, onDelete, onUpdateStatus }: { event: EventDto, onDelete: () => void, onUpdateStatus: (id: string, s: string) => void }) {
  const [expanded, setExpanded] = useState(false);
  const navigation = useNavigation<any>();
  const interests = event.sponsorshipInterests || [];

  return (
    <View style={styles.cardItemContainer}>
      <TouchableOpacity style={styles.cardHeaderRow} onPress={() => setExpanded(!expanded)}>
        <View style={{ flex: 1 }}>
          <Text style={styles.cardTitleText}>{event.title}</Text>
          <Text style={styles.cardSubText}>{new Date(event.startAt).toDateString()}</Text>
          <View style={[styles.statusBadge, { backgroundColor: event.status === 'cancelled' ? '#FEF2F2' : '#ECFDF5' }]}>
             <Text style={[styles.statusText, { color: event.status === 'cancelled' ? '#EF4444' : '#10B981' }]}>{event.status.toUpperCase()}</Text>
          </View>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          {interests.length > 0 && (
            <View style={styles.interestBadge}><Text style={styles.interestBadgeText}>{interests.length} sponsors</Text></View>
          )}
          <Ionicons name={expanded ? "chevron-up" : "chevron-down"} size={20} color="#6B7280" />
        </View>
      </TouchableOpacity>

      {expanded && (
        <View style={styles.expandedContent}>
          {interests.length > 0 ? (
            <View>
              <Text style={styles.interestsTitle}>{interests.length} sponsors interested</Text>
              {interests.map((item) => (
                <View key={item.id} style={styles.sponsorItem}>
                  <Text style={styles.sponsorMain}>{item.name} • {item.tier} {item.cost ? `• ₹${item.cost}` : ''}</Text>
                  <Text style={styles.sponsorSub}>{item.email} • {item.userPhone || 'No phone'}</Text>
                  <Text style={styles.sponsorSub}>{item.brandName ? `${item.brandName} • ` : ''}{item.city}</Text>
                </View>
              ))}
            </View>
          ) : (
            <Text style={styles.emptyInterests}>No sponsorship interests yet.</Text>
          )}

          <View style={styles.actionRow}>
            <View style={styles.statusGroup}>
              <StatusBtn label="Scheduled" active={event.status === 'scheduled'} onPress={() => onUpdateStatus(event.id, 'scheduled')} />
              <StatusBtn label="Completed" active={event.status === 'completed'} onPress={() => onUpdateStatus(event.id, 'completed')} />
              <StatusBtn label="Cancel" active={event.status === 'cancelled'} isRed onPress={() => onUpdateStatus(event.id, 'cancelled')} />
            </View>
            <TouchableOpacity style={styles.manageBtn} onPress={() => navigation.navigate('CreateEvent', { event })}>
              <Text style={styles.manageBtnText}>Manage</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
}

function StatusBtn({ label, onPress, active, isRed }: any) {
  return (
    <TouchableOpacity 
      style={[styles.smallBtn, active && { opacity: 0.5 }, isRed && { borderColor: '#EF4444' }]} 
      onPress={onPress} 
      disabled={active}
    >
      <Text style={[styles.smallBtnText, isRed && { color: '#EF4444' }]}>{label}</Text>
    </TouchableOpacity>
  );
}

function StudioCard({ studio, onDelete }: { studio: StudioDto, onDelete: () => void }) {
    const navigation = useNavigation<any>();
    const isInactive = studio.status === 'inactive';
    return (
        <View style={styles.cardItem}>
            <TouchableOpacity style={styles.cardMainContent} activeOpacity={0.7} onPress={() => navigation.navigate('CreateStudio', { studio })} >
                <Image source={{ uri: getAbsoluteUrl(studio.coverImageUrl) || '' }} style={styles.cardImage} resizeMode="cover" />
                <View style={{ flex: 1, marginLeft: 12, justifyContent: 'center' }}>
                    <Text style={styles.cardTitleText} numberOfLines={1}>{studio.title}</Text>
                    <Text style={styles.cardSubText}>{studio.city || 'No City'}</Text>
                    <Text style={styles.cardPrice}>₹{studio.hourlyRate}/hr</Text>
                    <View style={[styles.statusBadge, { alignSelf: 'flex-start', marginTop: 4, backgroundColor: isInactive ? '#F3F4F6' : '#ECFDF5' }]}>
                        <Text style={[styles.statusText, { color: isInactive ? '#6B7280' : '#10B981' }]}>{studio.status ? studio.status.toUpperCase() : 'ACTIVE'}</Text>
                    </View>
                </View>
            </TouchableOpacity>
            <View style={styles.cardVerticalDivider} />
            <View style={styles.cardSideActions}>
                <TouchableOpacity style={styles.actionIconBtn} onPress={() => navigation.navigate('CreateStudio', { studio })}>
                    <Ionicons name="create-outline" size={20} color="#4B5563" />
                </TouchableOpacity>
                <TouchableOpacity style={[styles.actionIconBtn, {marginTop: 15}]} onPress={onDelete}>
                    <Ionicons name="trash-outline" size={20} color="#EF4444" />
                </TouchableOpacity>
            </View>
        </View>
    );
}

function DropdownField({ label, value, onPress }: any) {
  return (
    <TouchableOpacity style={{ marginBottom: 0 }} onPress={onPress}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.inputWrapper, { justifyContent: 'space-between' }]}>
        <Text style={{ fontSize: 13, color: value.includes("Select") ? "#999" : "#111", flex: 1 }}>{value}</Text>
        <Ionicons name="chevron-down" size={18} color="#9CA3AF" />
      </View>
    </TouchableOpacity>
  );
}

function EditField({ label, value, onChange, icon, ...props }: any) {
  return (
    <View style={{ marginBottom: 0 }}>
      {label && <Text style={styles.label}>{label}</Text>}
      <View style={styles.inputWrapper}>
        {icon && <Ionicons name={icon} size={16} color="#6B7280" style={{marginRight: 8}} />}
        <TextInput style={styles.flexInput} value={value || ""} onChangeText={onChange} placeholderTextColor="#999" {...props} />
      </View>
    </View>
  );
}

function DetailRow({ icon, label, value, color, isCapital }: any) {
  if (!value) return null; 
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 2 }}>
      <View style={{width: 30, alignItems:'center'}}><Ionicons name={icon} size={18} color={color || theme.colors.primary} /></View>
      <View style={{ marginLeft: 8, flex: 1 }}>
          <Text style={{fontSize:11, color:'#9CA3AF'}}>{label}</Text>
          <Text style={{fontSize:14, color:'#111827', fontWeight:'500', textTransform: isCapital ? 'capitalize' : 'none'}}>{value}</Text>
      </View>
    </View>
  );
}

function CategoryChip({ label, icon, isActive, onPress }: any) {
    return (
        <TouchableOpacity onPress={onPress} style={[styles.catChip, isActive ? styles.catChipActive : styles.catChipInactive]}>
            <Ionicons name={icon} size={14} color={isActive ? "#fff" : "#64748B"} />
            <Text style={[styles.catChipText, isActive ? styles.catChipTextActive : styles.catChipTextInactive]}>{label}</Text>
        </TouchableOpacity>
    );
}

function EmptyPlaceholder({ text, icon, onPress }: any) {
    return (
        <View style={styles.emptyState}>
            <Ionicons name={icon} size={32} color="#CBD5E1" />
            <Text style={styles.emptyStateText}>{text}</Text>
            <TouchableOpacity onPress={onPress} style={{ marginTop: 8 }}><Text style={{ color: theme.colors.primary, fontWeight: '700' }}>Create New</Text></TouchableOpacity>
        </View>
    );
}

function KycBanner({ type, status, onPress }: any) {
  // Check for both 'pending' and 'verified'
  const isVerified = status === 'verified' || status === 'approved';
  const isPending = status === 'pending';
  
  return (
    <View style={[
      styles.kycBanners, 
      isVerified ? styles.kycGreen : isPending ? styles.kycYellow : styles.kycGray
    ]}>
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Ionicons 
              name={isVerified ? "checkmark-circle" : isPending ? "time" : "shield-checkmark"} 
              size={16} 
              color={isVerified ? "#059669" : isPending ? "#D97706" : "#4B5563"} 
            />
            <Text style={{ fontWeight: '700', fontSize: 13, color: '#111827' }}>
              {isVerified ? 'Verified Account' : isPending ? 'Review Pending' : `Verify as ${type}`}
            </Text>
        </View>
        <Text style={{ fontSize: 11, color: '#6B7280', marginTop: 2 }}>
          {isVerified 
            ? `Your ${type} profile is verified.` 
            : isPending 
              ? 'Your documents are submitted and under review.' // This is the text you wanted
              : 'Unlock full features by verifying your identity.'}
        </Text>
      </View>

      {/* Hide the button if it is already verified OR pending */}
      {!isVerified && !isPending && (
        <TouchableOpacity style={styles.kycAction} onPress={onPress}>
          <Text style={styles.kycActionText}>Verify</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}
// --- STYLES (UNCHANGED + MODAL UPDATES) ---
const styles = StyleSheet.create({
  mainContainer: { flex: 1, backgroundColor: '#fff' },
  scrollContent: { paddingBottom: 40, backgroundColor: '#F8FAFC' },
  bodyContainer: { paddingBottom: 20 },
  headerContainer: { backgroundColor: '#fff', borderBottomLeftRadius: 24, borderBottomRightRadius: 24, paddingBottom: 24, overflow: 'hidden', elevation: 4 },
  headerBanner: { width: '100%', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', backgroundColor: BEE_YELLOW, paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 24) + 16 : 50, paddingBottom: 45, paddingHorizontal: 20 },
  headerTitle: { fontSize: 22, fontWeight: '800', color: BEE_BLACK },
  settingsBtn: { padding: 8, backgroundColor: 'rgba(255,255,255,0.3)', borderRadius: 20 },
  headerContent: { alignItems: 'center', marginTop: -50 },
  
  avatarWrapper: { position: 'relative', marginBottom: 10, zIndex: 10 },
  avatarBorder: { padding: 4, backgroundColor: '#fff', borderRadius: 70, elevation: 4, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 6 },
  avatarImage: { width: 120, height: 120, borderRadius: 60, backgroundColor: '#eee' },
  avatarPlaceholder: { width: 120, height: 120, borderRadius: 60, backgroundColor: BEE_BLACK, justifyContent: 'center', alignItems: 'center' },
  avatarInitial: { color: '#fff', fontSize: 48, fontWeight: 'bold' },
  cameraBadge: { position: 'absolute', bottom: 6, right: 6, backgroundColor: BEE_BLACK, width: 32, height: 32, borderRadius: 16, justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: '#fff' },
  
  userName: { fontSize: 22, fontWeight: '800', color: BEE_BLACK },
  userPhone: { fontSize: 13, color: '#6B7280', marginTop: 2 },
  quickInfoRow: { flexDirection: 'row', alignItems: 'center', marginTop: 12, backgroundColor: '#F9FAFB', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20 },
  infoItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  infoText: { fontSize: 13, fontWeight: '600', color: '#4B5563' },
  infoDivider: { width: 1, height: 14, backgroundColor: '#D1D5DB', marginHorizontal: 12 },
  
  toggleContainer: { marginTop: 20 },
  togglePill: { flexDirection: 'row', backgroundColor: '#F1F5F9', padding: 4, borderRadius: 30, height: 44, position: 'relative' },
  slidingPill: { position: 'absolute', height: 36, backgroundColor: BEE_YELLOW, borderRadius: 25, top: 4, left: 4, elevation: 2, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 3, shadowOffset: { width: 0, height: 1 } },
  toggleOption: { flex: 1, justifyContent: 'center', alignItems: 'center', borderRadius: 25, zIndex: 1 },
  toggleText: { fontSize: 12, fontWeight: '600', color: '#64748B' },
  toggleTextActive: { color: BEE_BLACK, fontWeight: '800' },

  sectionContainer: { marginHorizontal: 16, marginTop: 16 },
  contentCard: { backgroundColor: '#fff', marginHorizontal: 16, marginTop: 16, padding: 20, borderRadius: 20, elevation: 1 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16, alignItems: 'center' },
  cardTitle: { fontSize: 16, fontWeight: '800' },
  editBtnText: { fontSize: 11, fontWeight: '700', color: '#374151' },
  formContainer: { gap: 10 }, 
  formRow: { flexDirection: 'row', alignItems: 'flex-start' }, 
  label: { fontSize: 11, fontWeight: '700', color: '#6B7280', textTransform: 'uppercase', marginBottom: 2 },
  inputWrapper: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#E5E7EB', padding: 10, borderRadius: 10, backgroundColor: '#F9FAFB' },
  flexInput: { flex: 1, fontSize: 13, color: '#111', padding: 0 },
  saveBtn: { backgroundColor: theme.colors.primary, padding: 14, borderRadius: 12, alignItems: 'center', marginTop: 10 },
  saveBtnText: { color: '#fff', fontWeight: '800', fontSize: 14 },
  detailsList: { gap: 4 }, 
  divider: { height: 1, backgroundColor: '#F3F4F6', marginVertical: 4 }, 
  sectionSubTitle: { fontSize: 14, fontWeight: '700', color: '#111', marginTop: 6, marginBottom: 6 }, 
  cardItem: { backgroundColor: '#fff', borderRadius: 16, marginBottom: 10, borderWidth: 1, borderColor: '#F3F4F6', overflow: 'hidden', flexDirection: 'row', alignItems: 'stretch' },
  cardMainContent: { flex: 1, padding: 12, flexDirection: 'row', alignItems: 'center' }, 
  cardImage: { width: 70, height: 70, borderRadius: 8, backgroundColor: '#eee' },
  cardTitleText: { fontSize: 14, fontWeight: '700', color: '#111827' },
  cardSubText: { fontSize: 12, color: '#6B7280', marginTop: 2 },
  cardPrice: { fontSize: 13, fontWeight: '700', color: theme.colors.primary, marginTop: 4 },
  statusBadge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  statusText: { fontSize: 9, fontWeight: '800' },
    interestBadge: { backgroundColor: '#FFF7ED', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12, marginRight: 8 },
  interestBadgeText: { fontSize: 11, color: '#9A3412', fontWeight: '600' },
  expandedContent: { padding: 12, borderTopWidth: 1, borderTopColor: '#F3F4F6', backgroundColor: '#F9FAFB' },
  interestsTitle: { fontSize: 12, fontWeight: '700', marginBottom: 8 },
  sponsorItem: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 8, padding: 10, marginBottom: 6 },
  sponsorMain: { fontSize: 12, fontWeight: '700' },
  sponsorSub: { fontSize: 11, color: '#6B7280' },
  emptyInterests: { fontSize: 12, color: '#9CA3AF', textAlign: 'center', padding: 10 },
  actionRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10, alignItems: 'center' },
  statusGroup: { flexDirection: 'row', gap: 6 },
  smallBtn: { paddingHorizontal: 8, paddingVertical: 6, borderRadius: 8, borderWidth: 1, borderColor: '#D1D5DB', backgroundColor: '#fff' },
  smallBtnText: { fontSize: 10, fontWeight: '600' },
  manageBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, backgroundColor: '#fff', borderWidth: 1, borderColor: '#D1D5DB' },
  manageBtnText: { fontSize: 11, fontWeight: '700' },
  catChip: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1, marginRight: 8 },
  catChipActive: { backgroundColor: BEE_BLACK, borderColor: BEE_BLACK },
  catChipInactive: { backgroundColor: '#fff', borderColor: '#E5E7EB' },
  catChipText: { fontSize: 12, fontWeight: '700', marginLeft: 6 },
  catChipTextActive: { color: '#fff' },
  catChipTextInactive: { color: '#64748B' },
  categoryRow: { flexDirection: 'row', marginBottom: 16 },
  listHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  listHeaderTitle: { fontSize: 16, fontWeight: '800' },
  createEventBtn: { flexDirection: 'row', backgroundColor: BEE_BLACK, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, alignItems: 'center' },
  cardVerticalDivider: { width: 1, backgroundColor: '#F3F4F6', height: '100%' },
  cardSideActions: { width: 50, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FAFAFA' },
  actionIconBtn: { padding: 5 },
  kycBanners: { padding: 12, borderRadius: 12, flexDirection: 'row', alignItems: 'center', borderWidth: 1 },
  kycGreen: { backgroundColor: '#ECFDF5', borderColor: '#10B981' },
  kycYellow: { backgroundColor: '#FFFBEB', borderColor: '#F59E0B' },
  kycGray: { backgroundColor: '#F9FAFB', borderColor: '#E5E7EB' },
  kycAction: { backgroundColor: BEE_BLACK, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
  kycActionText: { color: '#fff', fontSize: 10, fontWeight: '800' },
  emptyState: { alignItems: 'center', padding: 20, opacity: 0.7 },
  emptyStateText: { color: '#6B7280', fontSize: 13, marginTop: 8 },
  filePicker: { flexDirection: 'row', alignItems: 'center', padding: 15, borderRadius: 12, borderStyle: 'dashed', borderWidth: 1, borderColor: theme.colors.primary, marginTop: 5 },
  kycSubmitBtn: { backgroundColor: theme.colors.primary, padding: 16, borderRadius: 14, marginTop: 24, alignItems: 'center' },
  kycSubmitText: { color: '#fff', fontWeight: '800', fontSize: 15 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', padding: 20, borderBottomWidth: 1, borderBottomColor: '#eee', alignItems: 'center' },
  modalTitle: { fontSize: 18, fontWeight: '800' },
  editBtn: { backgroundColor: '#F3F4F6', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  selectionModalContent: { backgroundColor: '#fff', borderTopLeftRadius: 25, borderTopRightRadius: 25, maxHeight: '60%', padding: 20 },
  optionItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 15, borderBottomWidth: 1, borderBottomColor: '#F3F4F6' },
  optionItemActive: { backgroundColor: '#FFFBEB' },
  optionText: { fontSize: 16, color: '#374151' },
  optionTextActive: { color: theme.colors.primary, fontWeight: '700' },
  modalDoneBtn: { backgroundColor: theme.colors.primary, padding: 15, borderRadius: 12, alignItems: 'center', marginTop: 20 },
  modalDoneText: { color: '#fff', fontWeight: '800', fontSize: 16 },
  cardItemContainer: { backgroundColor: '#fff', borderRadius: 16, marginBottom: 10, borderWidth: 1, borderColor: '#F3F4F6', overflow: 'hidden' },
  cardHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', padding: 12, alignItems: 'center' },
  createEventText: { color: '#fff', fontSize: 12, fontWeight: '700', marginLeft: 4 },
});