import React, { useState, useMemo, useEffect, useContext, useRef } from 'react';
import { 
  View, Text, StyleSheet, TextInput, TouchableOpacity, 
  StatusBar, Modal, SafeAreaView, RefreshControl, 
  Alert, Image, Platform, Animated, Dimensions
} from 'react-native';
import { Ionicons, MaterialCommunityIcons, FontAwesome5 } from '@expo/vector-icons';
import { useNavigation, useIsFocused } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AuthContext } from '../authState'; 

const BASE_URL = 'https://api.beeechoo.com'; 
const ITEM_SIZE = 280; 

// --- TYPES ---
type RootStackParamList = {
  CampaignDetails: { campaignId: string }; 
  CreateCampaign: { editMode?: boolean, campaignData?: any }; 
};

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

interface Campaign {
  id: string;
  title: string;
  description: string | null;
  category: string;
  status: 'live' | 'closed' | 'expired';
  createdAt: string;
  hostId: string | null;
  hostName: string | null;
  hostAvatar: string | null;
  imageUrl: string | null; 
  interestCount: number;
  isSaved?: boolean;
  payPerCreator: number | null;
  currency: string | null;
  openings: number;
  location: string | null;
  platform: 'online' | 'offline' | 'both';
  preferredGender: string | null;
}

const CATEGORIES = ['All', 'Music', 'Tech', 'Dance', 'Art', 'Fashion', 'Gaming', 'Food', 'Lifestyle'];
type ViewMode = 'feed' | 'mine' | 'saved';

export default function LiveCampaignFeed() {
  const navigation = useNavigation<NavigationProp>();
  const isFocused = useIsFocused(); 
  const { token } = useContext(AuthContext);
  const scrollY = useRef(new Animated.Value(0)).current;

  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [filterModalVisible, setFilterModalVisible] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>('feed');

  // --- API CALLS ---
  const fetchCampaigns = async (isRefresh = false, mode = viewMode) => {
    try {
      if (isRefresh) setLoading(true);
      let url = '';
      if (mode === 'feed') url = `${BASE_URL}/campaigns?take=20`;
      if (mode === 'mine') url = `${BASE_URL}/host/campaigns`;
      if (mode === 'saved') url = `${BASE_URL}/me/saved-campaigns`;

      if (!isRefresh && nextCursor && mode === 'feed') url += `&cursor=${nextCursor}`;

      const headers: HeadersInit = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const response = await fetch(url, { headers });
      const json = await response.json();

      if (json.data) {
        if (isRefresh) setCampaigns(json.data);
        else {
          setCampaigns(prev => {
            const newIds = new Set(json.data.map((c: Campaign) => c.id));
            return [...prev.filter(c => !newIds.has(c.id)), ...json.data];
          });
        }
        setNextCursor(json.nextCursor);
      } else if (isRefresh) setCampaigns([]);
    } catch (error) {
      console.error("Fetch error:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleDelete = (campaignId: string) => {
    Alert.alert("Delete", "Are you sure you want to delete this campaign?", [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Delete", style: "destructive",
          onPress: async () => {
            try {
              await fetch(`${BASE_URL}/campaigns/${campaignId}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` }
              });
              setCampaigns(prev => prev.filter(c => c.id !== campaignId));
            } catch (err) { Alert.alert("Error", "Network error."); }
          }
        }
      ]
    );
  };

  const handleToggleSave = async (campaignId: string, currentStatus: boolean) => {
    if (!token) return Alert.alert("Login Required", "Please login.");
    
    setCampaigns(prev => prev.map(c => c.id === campaignId ? { ...c, isSaved: !currentStatus } : c));
    if (viewMode === 'saved' && currentStatus === true) {
        setCampaigns(prev => prev.filter(c => c.id !== campaignId));
    }

    try {
        await fetch(`${BASE_URL}/campaigns/${campaignId}/save`, { 
            method: currentStatus ? 'DELETE' : 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }
        });
    } catch (error) { console.error(error); }
  };

  useEffect(() => { 
      setCampaigns([]); 
      fetchCampaigns(true, viewMode); 
  }, [viewMode, token, isFocused]);
  
  const handleRefresh = () => { 
      setRefreshing(true); 
      setNextCursor(null); 
      fetchCampaigns(true, viewMode); 
  };

  const filteredData = useMemo(() => {
    return campaigns.filter(item => {
      const matchesSearch = item.title.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory = selectedCategory === 'All' || item.category.toLowerCase() === selectedCategory.toLowerCase();
      return matchesSearch && matchesCategory;
    });
  }, [campaigns, searchQuery, selectedCategory]);

  const getTimeAgo = (dateString: string) => {
    const diff = Math.floor((new Date().getTime() - new Date(dateString).getTime()) / (1000 * 60 * 60));
    if (diff < 24) return `${diff}h`;
    return `${Math.floor(diff / 24)}d`;
  };

  const formatCurrency = (amount: number | null, currency: string | null) => {
      if (!amount) return 'Barter';
      return `${currency || '₹'}${amount.toLocaleString()}`;
  };

  const renderItem = ({ item, index }: { item: Campaign, index: number }) => {
    const inputRange = [-1, 0, ITEM_SIZE * index, ITEM_SIZE * (index + 2)];
    const scale = scrollY.interpolate({ inputRange, outputRange: [1, 1, 1, 0.98] });

    return (
        <Animated.View style={{ transform: [{ scale }] }}>
            <TouchableOpacity 
                activeOpacity={0.95}
                style={styles.card}
                onPress={() => navigation.navigate('CampaignDetails', { campaignId: item.id })}
            >
                {/* 🟡 TOP STRIP */}
                <View style={[styles.cardHeaderStrip, { backgroundColor: item.status === 'live' ? '#FFB800' : '#9CA3AF' }]}>
                    <Text style={styles.headerStripText}>
                        {item.status === 'live' ? 'LIVE NOW' : item.status.toUpperCase()}
                    </Text>
                </View>

                <View style={styles.cardContent}>
                    <View style={styles.headerRow}>
                        {item.hostAvatar ? (
                            <Image source={{ uri: item.hostAvatar }} style={styles.avatar} />
                        ) : (
                            <View style={styles.placeholderAvatar}>
                                <Text style={styles.avatarLetter}>{(item.hostName || 'H').charAt(0).toUpperCase()}</Text>
                            </View>
                        )}
                        
                        <View style={styles.headerInfo}>
                            <View style={styles.nameRow}>
                                <Text style={styles.hostName} numberOfLines={1}>{item.hostName || 'Unknown'}</Text>
                                <MaterialCommunityIcons name="check-decagram" size={14} color="#10B981" style={{marginLeft: 4}} />
                            </View>
                            <Text style={styles.timeText}>{getTimeAgo(item.createdAt)} ago</Text>
                        </View>

                        {viewMode === 'mine' ? (
                            <View style={{flexDirection: 'row', alignItems: 'center'}}>
                                <TouchableOpacity 
                                  onPress={() => navigation.navigate('CreateCampaign', { editMode: true, campaignData: item })} 
                                  style={{marginRight: 12}}
                                >
                                    <Ionicons name="create-outline" size={20} color="#4B5563" />
                                </TouchableOpacity>

                                <TouchableOpacity onPress={() => handleDelete(item.id)}>
                                    <Ionicons name="trash-outline" size={20} color="#EF4444" />
                                </TouchableOpacity>
                            </View>
                        ) : (
                            <TouchableOpacity onPress={() => handleToggleSave(item.id, !!item.isSaved)}>
                                <Ionicons name={item.isSaved ? "bookmark" : "bookmark-outline"} size={20} color={item.isSaved ? "#FFB800" : "#9CA3AF"} />
                            </TouchableOpacity>
                        )}
                    </View>

                    <Text style={styles.mainTitle} numberOfLines={2}>{item.title}</Text>

                    {/* 🆕 UPDATED ICONS IN GRID */}
                    <View style={styles.gridContainer}>
                        
                        {/* 1. Pay - Wallet Icon */}
                        <View style={styles.gridItem}>
                            <View style={styles.gridIconBox}>
                                <Ionicons name="wallet-outline" size={14} color="#374151" />
                            </View>
                            <Text style={styles.gridValue}>{formatCurrency(item.payPerCreator, item.currency)}</Text>
                        </View>

                        {/* 2. Platform - Globe/Business Icon */}
                        <View style={styles.gridItem}>
                            <View style={styles.gridIconBox}>
                                {item.platform === 'offline' ? (
                                    <Ionicons name="business-outline" size={14} color="#374151" />
                                ) : (
                                    <Ionicons name="globe-outline" size={14} color="#374151" />
                                )}
                            </View>
                            <Text style={[styles.gridValue, { textTransform: 'capitalize' }]}>{item.platform}</Text>
                        </View>

                        {/* 3. Location - Map Icon */}
                        <View style={styles.gridItem}>
                            <View style={styles.gridIconBox}>
                                <Ionicons name="map-outline" size={14} color="#374151" />
                            </View>
                            <Text style={styles.gridValue} numberOfLines={1}>{item.location || 'Remote'}</Text>
                        </View>

                        {/* 4. Openings - Person Add Icon */}
                        <View style={styles.gridItem}>
                             <View style={styles.gridIconBox}>
                                <Ionicons name="person-add-outline" size={14} color="#374151" />
                             </View>
                             <Text style={styles.gridValue}>{item.openings} Spot{item.openings > 1 ? 's' : ''}</Text>
                        </View>
                    </View>

                    <View style={styles.cardFooter}>
                        <View style={styles.interestContainer}>
                            {/* 🔥 INTEREST ICON UPDATED TO FLAME */}
                            <Ionicons name="flame" size={14} color="#FFB800" />
                            <Text style={styles.interestText}>{item.interestCount} Interested</Text>
                        </View>

                        <View style={styles.viewDetailsRow}>
                            <Text style={styles.viewDetailsText}>Details</Text>
                            <Ionicons name="arrow-forward-circle-outline" size={16} color="#B45309" />
                        </View>
                    </View>
                </View>
            </TouchableOpacity>
        </Animated.View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.statusBarPlaceholder} />
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />
      
      <View style={styles.topBar}>
        <View style={styles.searchContainer}>
          <Ionicons name="search" size={18} color="#9CA3AF" style={{marginRight: 6}} />
          <TextInput 
            style={styles.searchInput} 
            placeholder="Search..."
            placeholderTextColor="#9CA3AF" 
            value={searchQuery} 
            onChangeText={setSearchQuery} 
          />
        </View>
        <TouchableOpacity style={styles.filterBtn} onPress={() => setFilterModalVisible(true)}>
          <Ionicons name="options-outline" size={22} color="#374151" />
        </TouchableOpacity>
      </View>

      <View style={styles.tabContainer}>
        {['feed', 'mine', 'saved'].map((mode) => (
             <TouchableOpacity key={mode} style={[styles.tabBtn, viewMode === mode && styles.tabBtnActive]} onPress={() => setViewMode(mode as ViewMode)}>
                <Text style={[styles.tabText, viewMode === mode && styles.tabTextActive]}>
                    {mode === 'feed' ? 'Live Feed' : mode === 'mine' ? 'My Posts' : 'Saved'}
                </Text>
             </TouchableOpacity>
        ))}
      </View>

      <Animated.FlatList
        data={filteredData}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} colors={['#FFB800']} />}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: true })}
        ListEmptyComponent={!loading ? <View style={styles.emptyState}><Text style={styles.emptyText}>No campaigns found.</Text></View> : null}
      />

      <TouchableOpacity style={styles.fab} activeOpacity={0.9} onPress={() => navigation.navigate('CreateCampaign', {})}>
        <Ionicons name="add" size={32} color="#fff" />
      </TouchableOpacity>

      <Modal animationType="slide" transparent={true} visible={filterModalVisible} onRequestClose={() => setFilterModalVisible(false)}>
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setFilterModalVisible(false)}>
          <View style={styles.modalContent} onStartShouldSetResponder={() => true}>
            <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Filter by Category</Text>
                <TouchableOpacity onPress={() => setFilterModalVisible(false)}><Ionicons name="close" size={24} color="#1F2937" /></TouchableOpacity>
            </View>
            <View style={styles.categoryWrap}>
              {CATEGORIES.map((cat) => (
                <TouchableOpacity key={cat} style={[styles.categoryChip, selectedCategory === cat && styles.categoryChipActive]} onPress={() => { setSelectedCategory(cat); setFilterModalVisible(false); }}>
                  <Text style={[styles.categoryText, selectedCategory === cat && styles.categoryTextActive]}>{cat}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F3F4F6' },
  statusBarPlaceholder: { height: Platform.OS === 'android' ? StatusBar.currentHeight : 0, backgroundColor: '#fff' },
  topBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#F3F4F6' },
  searchContainer: { flex: 1, flexDirection: 'row', alignItems: 'center', backgroundColor: '#F9FAFB', borderRadius: 8, borderWidth: 1, borderColor: '#E5E7EB', paddingHorizontal: 10, height: 38, marginRight: 10 },
  searchInput: { flex: 1, fontSize: 14, color: '#1F2937' },
  filterBtn: { padding: 4 },
  
  tabContainer: { flexDirection: 'row', backgroundColor: '#fff', paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: '#F3F4F6' },
  tabBtn: { marginRight: 20, paddingVertical: 10 },
  tabBtnActive: { borderBottomWidth: 2, borderBottomColor: '#FFB800' },
  tabText: { fontSize: 13, fontWeight: '600', color: '#6B7280' },
  tabTextActive: { color: '#1F2937', fontWeight: '700' },
  listContent: { paddingBottom: 100, paddingTop: 12 },

  card: { 
    backgroundColor: '#fff', 
    marginHorizontal: 16, 
    marginBottom: 12, 
    borderRadius: 12, 
    shadowColor: '#000', 
    shadowOpacity: 0.05, 
    shadowOffset: { width: 0, height: 2 }, 
    shadowRadius: 4, 
    elevation: 2, 
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E5E7EB'
  },
  cardHeaderStrip: { height: 24, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 16 },
  headerStripText: { color: '#fff', fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },
  cardContent: { padding: 12 },
  headerRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  avatar: { width: 32, height: 32, borderRadius: 16, marginRight: 8 },
  placeholderAvatar: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#FEF3C7', justifyContent: 'center', alignItems: 'center', marginRight: 8 },
  avatarLetter: { fontSize: 14, fontWeight: '700', color: '#D97706' },
  headerInfo: { flex: 1 },
  nameRow: { flexDirection: 'row', alignItems: 'center' },
  hostName: { fontSize: 13, fontWeight: '700', color: '#111827' },
  timeText: { fontSize: 10, color: '#9CA3AF' },
  mainTitle: { fontSize: 15, fontWeight: '700', color: '#1F2937', marginBottom: 12, lineHeight: 20 },
  
  gridContainer: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: 8 },
  gridItem: { 
      width: '48%', 
      backgroundColor: '#F9FAFB', 
      borderRadius: 8, 
      paddingVertical: 6,
      paddingHorizontal: 8,
      marginBottom: 6,
      flexDirection: 'row',
      alignItems: 'center',
      borderWidth: 1,
      borderColor: '#F3F4F6'
  },
  gridIconBox: { 
      width: 20, height: 20, borderRadius: 5, backgroundColor: '#fff', 
      justifyContent: 'center', alignItems: 'center', marginRight: 6,
      borderWidth: 1, borderColor: '#E5E7EB'
  },
  gridValue: { fontSize: 11, fontWeight: '600', color: '#374151', flex: 1 },
  
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4, paddingTop: 8, borderTopWidth: 1, borderColor: '#F3F4F6' },
  interestContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FEF3C7', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8 },
  interestText: { fontSize: 10, fontWeight: '700', color: '#D97706', marginLeft: 4 },
  viewDetailsRow: { flexDirection: 'row', alignItems: 'center' },
  viewDetailsText: { fontSize: 12, fontWeight: '700', color: '#B45309', marginRight: 2 },
  
  emptyState: { alignItems: 'center', marginTop: 40 },
  emptyText: { color: '#9CA3AF' },
  
  fab: { position: 'absolute', bottom: 100, right: 20, width: 52, height: 52, borderRadius: 26, backgroundColor: '#FFB800', justifyContent: 'center', alignItems: 'center', elevation: 6, shadowColor: '#FFB800', shadowOpacity: 0.3, shadowOffset: {width: 0, height: 3} },
  
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, paddingBottom: 30 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  modalTitle: { fontSize: 16, fontWeight: '800', color: '#1F2937' },
  categoryWrap: { flexDirection: 'row', flexWrap: 'wrap' },
  categoryChip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, backgroundColor: '#F3F4F6', marginRight: 8, marginBottom: 8 },
  categoryChipActive: { backgroundColor: '#FFB800' },
  categoryText: { color: '#4B5563', fontWeight: '600', fontSize: 12 },
  categoryTextActive: { color: '#fff', fontWeight: '700' },
});