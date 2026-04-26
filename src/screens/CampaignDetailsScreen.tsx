import React, { useEffect, useState, useContext } from 'react';
import { 
  View, Text, StyleSheet, ScrollView, ActivityIndicator, 
  TouchableOpacity, SafeAreaView, StatusBar, Alert, Linking, Image, Platform
} from 'react-native';
import { useRoute, useNavigation, RouteProp } from '@react-navigation/native';
import { Ionicons, FontAwesome, MaterialCommunityIcons } from '@expo/vector-icons';
import { AuthContext } from '../authState'; 

type RootStackParamList = {
  CampaignDetails: { campaignId: string; isSaved?: boolean; interestCount?: number };
};

type DetailsScreenRouteProp = RouteProp<RootStackParamList, 'CampaignDetails'>;

const BASE_URL = 'https://api.beeechoo.com';

export default function CampaignDetailsScreen() {
  const route = useRoute<DetailsScreenRouteProp>();
  const navigation = useNavigation();
  const { token } = useContext(AuthContext);

  const { campaignId, isSaved: initialSaved, interestCount: initialCount } = route.params;

  const [campaign, setCampaign] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  
  const [isSaved, setIsSaved] = useState(initialSaved || false);
  const [interestCount, setInterestCount] = useState(initialCount || 0);
  
  const [hasApplied, setHasApplied] = useState(false); 
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    fetch(`${BASE_URL}/campaigns/${campaignId}`)
      .then((res) => res.json())
      .then((data) => {
        const result = data.data || data;
        setCampaign(result);
        if (result.interestCount !== undefined) setInterestCount(result.interestCount);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Error fetching details:", err);
        setLoading(false);
      });
  }, [campaignId]);

  const handleToggleSave = async () => {
    if (!token) return Alert.alert("Login Required", "Please login.");
    if (actionLoading) return;

    const previousSaved = isSaved;
    setIsSaved(!previousSaved);
    setActionLoading(true);

    try {
        const method = previousSaved ? 'DELETE' : 'POST';
        const response = await fetch(`${BASE_URL}/campaigns/${campaignId}/save`, {
            method: method,
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }
        });
        if (!response.ok) throw new Error("Failed");
    } catch (error) {
        setIsSaved(previousSaved);
        Alert.alert("Error", "Could not update bookmark.");
    } finally {
        setActionLoading(false);
    }
  };

  const handleApply = async () => {
    if (!token) return Alert.alert("Login Required", "Please login.");
    
    Alert.alert(
        "Apply for Campaign",
        "Are you interested in this campaign? The host will be notified.",
        [
            { text: "Cancel", style: "cancel" },
            { 
                text: "Yes, I'm Interested", 
                onPress: async () => {
                    try {
                        const response = await fetch(`${BASE_URL}/campaigns/${campaignId}/interest`, {
                            method: 'POST',
                            headers: { 'Authorization': `Bearer ${token}` }
                        });
                        if (response.ok) {
                            setInterestCount(prev => prev + 1);
                            setHasApplied(true);
                            Alert.alert("Success", "Interest sent to host!");
                        } else {
                            const json = await response.json();
                             if(json.error === "Already interested" || json.ok) {
                                 setHasApplied(true);
                             } else {
                                 Alert.alert("Error", "Failed to send interest.");
                             }
                        }
                    } catch (e) {
                        Alert.alert("Error", "Network failed.");
                    }
                }
            }
        ]
    );
  };

  const handleCall = () => {
    const phoneNumber = campaign?.hostPhone || ''; 
    if(!phoneNumber) return Alert.alert("Unavailable", "Host phone number not available");
    Linking.openURL(`tel:${phoneNumber}`);
  };

  const handleWhatsApp = () => {
    const whatsappNumber = campaign?.hostWhatsapp || campaign?.hostPhone || '';
    if(!whatsappNumber) return Alert.alert("Unavailable", "WhatsApp number not available");
    const text = `Hi, I saw your campaign "${campaign?.title}" on BeeEchoo.`;
    const url = `whatsapp://send?phone=${whatsappNumber}&text=${encodeURIComponent(text)}`;
    Linking.openURL(url).catch(() => Alert.alert("Error", "WhatsApp not installed."));
  };

  const renderInfoItem = (icon: any, label: string, value: string) => (
    <View style={styles.infoItem}>
        <View style={styles.infoIconBox}>{icon}</View>
        <View>
            <Text style={styles.infoLabel}>{label}</Text>
            <Text style={styles.infoValue}>{value || 'N/A'}</Text>
        </View>
    </View>
  );

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" color="#FFB800" /></View>;
  if (!campaign) return <View style={styles.center}><Text>Campaign not found</Text></View>;

  return (
    <SafeAreaView style={styles.container}>
      <View style={{ backgroundColor: '#fff', height: Platform.OS === 'android' ? StatusBar.currentHeight : 0 }} />
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />
      
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.iconButton}>
          <Ionicons name="arrow-back" size={24} color="#1F2937" />
        </TouchableOpacity>
        
        <TouchableOpacity onPress={handleToggleSave} disabled={actionLoading} style={styles.iconButton}>
            <Ionicons name={isSaved ? "bookmark" : "bookmark-outline"} size={24} color={isSaved ? "#FFB800" : "#1F2937"} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.imageContainer}>
             {campaign.imageUrl ? (
                <Image source={{ uri: campaign.imageUrl }} style={styles.coverImage} resizeMode="cover" />
            ) : (
                <View style={[styles.coverImage, styles.imagePlaceholder]} />
            )}
            <View style={styles.categoryBadge}>
                 <Text style={styles.categoryText}>{campaign.category}</Text>
            </View>
        </View>

        <View style={styles.detailsContainer}>
            <View style={styles.titleRow}>
                 <Text style={styles.title}>{campaign.title}</Text>
            </View>
            
            <View style={styles.payCard}>
                <View style={{flexDirection:'row', alignItems:'center'}}>
                    <View style={styles.payIcon}>
                        <Ionicons name="wallet-outline" size={24} color="#047857" />
                    </View>
                    <View>
                        <Text style={styles.payLabel}>Pay Per Creator</Text>
                        <Text style={styles.payAmount}>
                            {campaign.payPerCreator ? `${campaign.currency || 'INR'} ${campaign.payPerCreator}` : 'Negotiable / Barter'}
                        </Text>
                    </View>
                </View>
                {campaign.payTotal && (
                    <View style={styles.totalBadge}>
                        <Text style={styles.totalBadgeText}>Total: {campaign.payTotal}</Text>
                    </View>
                )}
            </View>

            <View style={styles.gridContainer}>
                {renderInfoItem(<Ionicons name="location-outline" size={20} color="#4B5563" />, "Location", campaign.location)}
                {renderInfoItem(<Ionicons name="language-outline" size={20} color="#4B5563" />, "Language", campaign.language)}
                {renderInfoItem(<Ionicons name="logo-instagram" size={20} color="#4B5563" />, "Platform", campaign.platform)}
                {renderInfoItem(<Ionicons name="people-outline" size={20} color="#4B5563" />, "Openings", campaign.openings ? `${campaign.openings} Spots` : '1 Spot')}
                {renderInfoItem(<MaterialCommunityIcons name="gender-male-female" size={20} color="#4B5563" />, "Gender", campaign.preferredGender)}
            </View>

            <View style={styles.sectionDivider} />

            <View style={styles.hostSection}>
                 <View style={styles.hostAvatar}>
                    <Text style={styles.hostInitial}>{(campaign.hostName || 'A').charAt(0).toUpperCase()}</Text>
                 </View>
                 <View style={styles.hostTextContainer}>
                    <Text style={styles.hostedBy}>Hosted by</Text>
                    <Text style={styles.hostName}>{campaign.hostName || 'Unknown Host'}</Text>
                 </View>
            </View>

            <Text style={styles.sectionHeader}>Description</Text>
            <Text style={styles.description}>{campaign.description || "No description provided."}</Text>

            <View style={styles.interestCard}>
                <Ionicons name="flame" size={20} color="#FFB800" />
                <Text style={styles.interestCount}> {interestCount} people interested</Text>
            </View>
        </View>
      </ScrollView>

      {/* FOOTER */}
      <View style={styles.footer}>
        {/* Call Button (Increased Size) */}
        <TouchableOpacity style={[styles.button, styles.secondaryButton]} onPress={handleCall}>
            <Ionicons name="call-outline" size={22} color="#1F2937" />
        </TouchableOpacity>

        {/* WhatsApp Button (Increased Size) */}
        <TouchableOpacity style={[styles.button, styles.secondaryButton]} onPress={handleWhatsApp}>
            <FontAwesome name="whatsapp" size={22} color="#1F2937" />
        </TouchableOpacity>

        {/* Interested Button (Decreased Size) */}
        <TouchableOpacity 
            style={[styles.button, styles.primaryButton, hasApplied && styles.disabledButton]} 
            onPress={handleApply}
            disabled={hasApplied}
        >
            <Text style={styles.primaryButtonText} numberOfLines={1}>
                {hasApplied ? 'Sent' : "I'm Interested"}
            </Text>
            {hasApplied && <Ionicons name="checkmark-circle" size={18} color="#fff" style={{marginLeft:5}} />}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 10, paddingBottom: 10, backgroundColor: '#fff', zIndex: 10 },
  iconButton: { padding: 10, borderRadius: 50, backgroundColor: '#F3F4F6' },
  content: { paddingBottom: 100 }, 
  imageContainer: { marginHorizontal: 16, marginTop: 10, marginBottom: 20, borderRadius: 20, backgroundColor: '#fff', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 10, elevation: 5, position: 'relative' },
  coverImage: { width: '100%', height: 220, borderRadius: 20 },
  imagePlaceholder: { backgroundColor: '#E5E7EB' },
  categoryBadge: { position: 'absolute', top: 16, left: 16, backgroundColor: 'rgba(255, 255, 255, 0.95)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
  categoryText: { color: '#D97706', fontSize: 12, fontWeight: '700' },
  detailsContainer: { paddingHorizontal: 20 },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 },
  title: { fontSize: 24, fontWeight: '800', color: '#111827', flex: 1, marginRight: 10 },
  statusDot: { width: 10, height: 10, borderRadius: 5 },
  statusLabel: { fontSize: 14, color: '#6B7280', fontWeight: '500', marginBottom: 20 },
  payCard: { backgroundColor: '#ECFDF5', borderWidth: 1, borderColor: '#A7F3D0', borderRadius: 16, padding: 16, marginBottom: 24, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  payIcon: { backgroundColor: '#D1FAE5', padding: 10, borderRadius: 12, marginRight: 12 },
  payLabel: { fontSize: 12, color: '#065F46', fontWeight: '600' },
  payAmount: { fontSize: 18, color: '#064E3B', fontWeight: '800' },
  totalBadge: { backgroundColor: '#059669', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  totalBadgeText: { color: '#fff', fontSize: 10, fontWeight: '700' },
  gridContainer: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: 10 },
  infoItem: { width: '48%', flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  infoIconBox: { width: 36, height: 36, borderRadius: 10, backgroundColor: '#F3F4F6', justifyContent: 'center', alignItems: 'center', marginRight: 10 },
  infoLabel: { fontSize: 11, color: '#9CA3AF', fontWeight: '600' },
  infoValue: { fontSize: 13, color: '#1F2937', fontWeight: '600', textTransform: 'capitalize' },
  sectionDivider: { height: 1, backgroundColor: '#E5E7EB', marginVertical: 20 },
  hostSection: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F9FAFB', padding: 12, borderRadius: 16, marginBottom: 24 },
  hostAvatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#FFEDD5', justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  hostInitial: { fontSize: 18, fontWeight: '700', color: '#C2410C' },
  hostTextContainer: { flex: 1 },
  hostedBy: { fontSize: 12, color: '#6B7280' },
  hostName: { fontSize: 15, fontWeight: '600', color: '#1F2937' },
  sectionHeader: { fontSize: 18, fontWeight: '700', color: '#111827', marginBottom: 8 },
  description: { fontSize: 15, color: '#4B5563', lineHeight: 24, marginBottom: 20 },
  interestCard: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  interestCount: { color: '#6B7280', fontWeight: '500', fontSize: 14, marginLeft: 6 },
  
  // Footer
  footer: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: '#fff', padding: 16, paddingBottom: Platform.OS === 'ios' ? 24 : 16, borderTopWidth: 1, borderTopColor: '#F3F4F6', flexDirection: 'row', gap: 12, shadowColor: '#000', shadowOffset: { width: 0, height: -4 }, shadowOpacity: 0.05, shadowRadius: 10, elevation: 10 },
  button: { justifyContent: 'center', alignItems: 'center', paddingVertical: 16, borderRadius: 14, flexDirection: 'row' },
  
  // 🟡 Adjusted Flex Ratios here
  primaryButton: { backgroundColor: '#FFB800', flex: 2, shadowColor: '#FFB800', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 4 },
  secondaryButton: { backgroundColor: '#F3F4F6', flex: 1.3 }, // Increased slightly
  
  disabledButton: { backgroundColor: '#10B981', shadowOpacity: 0 }, 
  primaryButtonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});