import React, { useEffect, useState, useContext } from 'react';
import {
  View,
  Text,
  Image,
  ScrollView,
  TouchableOpacity,
  Linking,
  StyleSheet,
  SafeAreaView,
  ActivityIndicator,
  Dimensions,
  Modal,
  TextInput,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native'; // 🟢 Added RouteProp
import { getEventById, EventDto } from '../eventsApi';
import { AuthContext } from '../authState';

const { width } = Dimensions.get('window');
const API_BASE = 'https://api.beeechoo.com';

// Define Sponsorship Tier Type
type SponsorshipTier = {
  tier: string;
  description?: string;
  cost?: string | number;
  price?: string | number;
  amount?: string | number;
};

// 🟢 Define the expected params type
type EventDetailsParams = {
  eventId?: string;
  id?: string;
  _id?: string;
};

export default function EventDetails() {
  const navigation = useNavigation();
  
  // 🟢 FIXED: Safe Route Extraction
  const route = useRoute<RouteProp<{ params: EventDetailsParams }, 'params'>>();
  
  // 🟢 Get Token and User from Context
  const { token, user } = useContext(AuthContext);

  // 🟢 Robust ID Resolution
  // We check route.params first to ensure it exists, then look for variations of the ID
  const params = route.params || {}; 
  const eventId = params.eventId || params.id || params._id;

  // Debugging
  useEffect(() => {
    console.log("EventDetails Params:", params);
    console.log("Resolved Event ID:", eventId);
  }, [params, eventId]);

  const [event, setEvent] = useState<EventDto | null>(null);
  const [loading, setLoading] = useState(true);

  // Modal State
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedTier, setSelectedTier] = useState<SponsorshipTier | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form State
  const [form, setForm] = useState({
    name: '',
    email: '',
    brandName: '',
    city: ''
  });

  // Fetch Data
  useEffect(() => {
    // If no ID is found, stop loading immediately
    if (!eventId) {
        console.warn("No Event ID found in route params");
        setLoading(false);
        return;
    }

    let isMounted = true;

    (async () => {
      try {
        const data = await getEventById(eventId);
        if (isMounted) {
            setEvent(data);
        }
      } catch (err) {
        console.error("Fetch error:", err);
        if (isMounted) {
            Alert.alert("Error", "Could not load event details.");
        }
      } finally {
        if (isMounted) {
            setLoading(false);
        }
      }
    })();

    return () => { isMounted = false; };
  }, [eventId]);

  // Helper to get cost safely
  const getCostRaw = (s: SponsorshipTier) => {
    return s.cost ?? s.price ?? s.amount ?? null;
  };

  const getCostDisplay = (s: SponsorshipTier) => {
    const raw = getCostRaw(s);
    if (raw == null || raw === '') return null;
    return raw.toLocaleString('en-IN');
  };

  // Pre-fill Form
  const openInterestModal = (tier: SponsorshipTier) => {
    setSelectedTier(tier);

    setForm({
      name: user?.name || '',
      email: user?.email || '',
      brandName: user?.brandName || '',
      city: user?.city || ''
    });

    setModalVisible(true);
  };

  // Handle Form Submission
  const handleSubmitInterest = async () => {
    if (!form.name || !form.email || !form.city) {
      Alert.alert("Required", "Please fill in Name, Email, and City.");
      return;
    }

    if (!token) {
      Alert.alert("Sign In Required", "You must be logged in to send interest.");
      // Optional: navigation.navigate('Login');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        eventId: eventId,
        tier: selectedTier?.tier,
        cost: selectedTier ? getCostRaw(selectedTier) : null,
        name: form.name,
        email: form.email,
        brandName: form.brandName,
        city: form.city,
      };

      const response = await fetch(`${API_BASE}/events/${eventId}/sponsorship-interest`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to send interest.");
      }

      Alert.alert("Success", "Your interest has been sent! The organizer will see it in their profile.");
      setModalVisible(false);

    } catch (error: any) {
      console.error(error);
      Alert.alert("Error", error.message || "Failed to connect to server.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // --- RENDERS ---

  // 1. Handle Missing ID case specifically
  if (!eventId) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.center}>
          <Ionicons name="alert-circle-outline" size={48} color="#9CA3AF" />
          <Text style={{ marginTop: 12, color: '#4B5563', fontSize: 16 }}>Event ID missing.</Text>
          <Text style={{ marginTop: 4, color: '#9CA3AF', fontSize: 12 }}>
            Debug Params: {JSON.stringify(route.params)}
          </Text>
          <TouchableOpacity
            style={styles.errorBackBtn}
            onPress={() => navigation.goBack()}
          >
            <Text style={styles.errorBackText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  if (loading) {
    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.center}>
                <ActivityIndicator size="large" color="#F6B100" />
            </View>
        </SafeAreaView>
    );
  }

  if (!event) {
    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.center}>
                <Text>Event not found in database.</Text>
                <TouchableOpacity style={styles.errorBackBtn} onPress={() => navigation.goBack()}>
                    <Text style={styles.errorBackText}>Go Back</Text>
                </TouchableOpacity>
            </View>
        </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView 
        showsVerticalScrollIndicator={false} 
        contentContainerStyle={{ paddingBottom: 40 }}
      >
        {/* Banner */}
        <View style={styles.heroContainer}>
          <Image
            source={{ uri: event.bannerUrl || event.banner || 'https://via.placeholder.com/800x400' }}
            style={styles.bannerImg}
          />
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={24} color="#111827" />
          </TouchableOpacity>
        </View>

        {/* Header Content */}
        <View style={styles.headerCard}>
          <View style={styles.tagContainer}>
            {event.categories?.slice(0, 3).map((c) => (
              <View key={c} style={styles.tag}><Text style={styles.tagText}>{c}</Text></View>
            ))}
          </View>

          <Text style={styles.title}>{event.title}</Text>

          <View style={styles.metaContainer}>
            <View style={styles.metaItem}>
              <Ionicons name="calendar-outline" size={16} color="#6B7280" />
              <Text style={styles.metaText}>
                {new Date(event.startAt).toLocaleDateString(undefined, { dateStyle: 'long' })}
              </Text>
            </View>
            {event.location && (
              <View style={styles.metaItem}>
                <Ionicons name="location-outline" size={16} color="#6B7280" />
                <Text style={styles.venueText} numberOfLines={2}>{event.location}</Text>
              </View>
            )}
          </View>

          <TouchableOpacity
            style={[styles.buyBtn, !event.ticketLink && { backgroundColor: '#E5E7EB' }]}
            disabled={!event.ticketLink}
            onPress={() => event.ticketLink && Linking.openURL(event.ticketLink)}
          >
            <Ionicons name="ticket-outline" size={20} color={event.ticketLink ? "#111827" : "#9CA3AF"} style={{ marginRight: 8 }} />
            <Text style={[styles.buyBtnText, !event.ticketLink && { color: '#9CA3AF' }]}>
              {event.ticketLink ? 'Buy Ticket Now' : 'Tickets Unavailable'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* About Section */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>About This Event</Text>
          <Text style={styles.description}>{event.description || 'Details to be announced soon.'}</Text>
        </View>

        {/* Sponsorship Section */}
        {event.sponsorships && (event.sponsorships as SponsorshipTier[]).length > 0 && (
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Sponsorship Opportunities</Text>
            <View style={styles.sponsorGrid}>
              {(event.sponsorships as SponsorshipTier[]).map((s, i) => {
                const costDisplay = getCostDisplay(s);
                return (
                  <View key={i} style={styles.sponsorCard}>
                    <View style={styles.sponsorTop}>
                      <Text style={styles.sponsorTier}>{s.tier}</Text>
                      {s.description?.split(',').map((desc, idx) => (
                        <View key={idx} style={styles.bulletRow}>
                          <View style={styles.bullet} />
                          <Text style={styles.bulletText}>{desc.trim()}</Text>
                        </View>
                      ))}
                    </View>

                    <View style={styles.sponsorBottom}>
                      {costDisplay && (
                        <Text style={styles.sponsorCost}>₹{costDisplay}</Text>
                      )}
                      <TouchableOpacity
                        style={styles.interestBtn}
                        onPress={() => openInterestModal(s)}
                      >
                        <Text style={styles.interestBtnText}>I'm Interested</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })}
            </View>
          </View>
        )}
      </ScrollView>

      {/* 5. Sponsorship Interest Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={styles.modalOverlay}
        >
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Sponsorship Interest</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color="#111827" />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalSubtitle}>
              Target: {event.title} • {selectedTier?.tier}
            </Text>

            <ScrollView 
                style={styles.modalForm}
                keyboardShouldPersistTaps="handled" 
            >
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Name *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Your full name"
                  value={form.name}
                  onChangeText={(val) => setForm({ ...form, name: val })}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Email *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="you@email.com"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  value={form.email}
                  onChangeText={(val) => setForm({ ...form, email: val })}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Brand / Company (optional)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Your brand name"
                  value={form.brandName}
                  onChangeText={(val) => setForm({ ...form, brandName: val })}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>City *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Your city"
                  value={form.city}
                  onChangeText={(val) => setForm({ ...form, city: val })}
                />
              </View>

              <TouchableOpacity
                style={[styles.submitBtn, isSubmitting && { opacity: 0.7 }]}
                onPress={handleSubmitInterest}
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <ActivityIndicator color="#111827" />
                ) : (
                  <Text style={styles.submitBtnText}>Send Interest</Text>
                )}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  heroContainer: { width: '100%', height: 300, backgroundColor: '#111' },
  bannerImg: { width: '100%', height: '100%', resizeMode: 'cover' },
  backBtn: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 10 : 40,
    left: 20,
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 8,
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 5
  },

  errorBackBtn: { marginTop: 15, backgroundColor: '#E5E7EB', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 8 },
  errorBackText: { color: '#111', fontWeight: '600' },

  headerCard: {
    backgroundColor: '#fff',
    marginHorizontal: 16,
    marginTop: -40,
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 5,
    borderWidth: 1,
    borderColor: '#E5E7EB'
  },
  tagContainer: { flexDirection: 'row', gap: 8, marginBottom: 12, flexWrap: 'wrap', justifyContent: 'center' },
  tag: { backgroundColor: '#F6B100', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 20 },
  tagText: { color: '#111827', fontSize: 12, fontWeight: '700' },
  title: { fontSize: 26, textAlign: 'center', color: '#111827', fontWeight: 'bold', marginBottom: 12 },

  metaContainer: {
    alignItems: 'center',
    marginBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    borderStyle: 'dashed',
    paddingBottom: 20,
    width: '100%'
  },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 },
  metaText: { color: '#6B7280', fontSize: 14, fontWeight: '600' },
  venueText: { color: '#111827', fontSize: 14, fontWeight: '700', textAlign: 'center', maxWidth: width - 80 },

  buyBtn: { backgroundColor: '#F6B100', width: '100%', height: 50, borderRadius: 25, flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  buyBtnText: { color: '#111827', fontSize: 16, fontWeight: '800' },

  sectionCard: { backgroundColor: '#fff', marginHorizontal: 16, marginTop: 16, padding: 20, borderRadius: 12, borderWidth: 1, borderColor: '#E5E7EB' },
  sectionTitle: { fontSize: 18, fontWeight: '800', color: '#111827', marginBottom: 12 },
  description: { color: '#6B7280', lineHeight: 22, fontSize: 15 },

  sponsorGrid: { gap: 16 },
  sponsorCard: { backgroundColor: '#F9FAFB', borderRadius: 12, borderWidth: 2, borderColor: '#E5E7EB', minHeight: 180, overflow: 'hidden' },
  sponsorTop: { padding: 16, flex: 1 },
  sponsorTier: { fontSize: 18, fontWeight: '800', color: '#111827', marginBottom: 10 },
  bulletRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 6 },
  bullet: { width: 6, height: 6, backgroundColor: '#F6B100', borderRadius: 3, marginTop: 6, marginRight: 8 },
  bulletText: { color: '#6B7280', fontSize: 13, flex: 1 },

  sponsorBottom: { alignItems: 'center', backgroundColor: '#F3F4F6', paddingTop: 12 },
  sponsorCost: { fontSize: 22, fontWeight: '900', color: '#F6B100', marginBottom: 10 },
  interestBtn: { backgroundColor: '#F6B100', width: '100%', height: 45, justifyContent: 'center', alignItems: 'center' },
  interestBtnText: { color: '#111827', fontWeight: '700' },

  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  modalTitle: { fontSize: 20, fontWeight: '800', color: '#111827' },
  modalSubtitle: { fontSize: 14, color: '#6B7280', marginBottom: 20 },
  modalForm: { marginBottom: 20 },
  inputGroup: { marginBottom: 16 },
  inputLabel: { fontSize: 12, fontWeight: '700', color: '#6B7280', marginBottom: 8 },
  input: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: '#111827',
    backgroundColor: '#F9FAFB'
  },
  submitBtn: {
    backgroundColor: '#F6B100',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 40
  },
  submitBtnText: { color: '#111827', fontSize: 16, fontWeight: '800' }
});