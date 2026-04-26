import React, { useState, useCallback, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  Image,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Dimensions,
  TextInput,
  Modal,
  ScrollView,
  StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useFocusEffect, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { theme } from '../theme'; 

const API_BASE = 'https://api.beeechoo.com'; 

const { width } = Dimensions.get('window');
const GAP = 12;
const PADDING = 16;
const CARD_WIDTH = (width - (PADDING * 2) - GAP) / 2;

const DUMMY_STUDIOS = [
  { id: '1', name: 'LightBox Pro', area: 'Andheri', city: 'Mumbai', hourlyRate: 1500, displayImage: 'https://images.unsplash.com/photo-1598488035139-bdbb2231ce04' },
  { id: '2', name: 'Skyline Lofts', area: 'Indiranagar', city: 'Bengaluru', hourlyRate: 2500, displayImage: 'https://images.unsplash.com/photo-1527011046414-4781f1f94f8c' },
  { id: '3', name: 'Neon Space', area: 'Hauz Khas', city: 'Delhi', hourlyRate: 1200, displayImage: 'https://images.unsplash.com/photo-1552664730-d307ca884978' },
  { id: '4', name: 'Green Screen Hub', area: 'Jubilee Hills', city: 'Hyderabad', hourlyRate: 3000, displayImage: 'https://images.unsplash.com/photo-1582738411706-bfc8e691d1c2' },
];

function FilterModal({ visible, onClose, onApply }: { visible: boolean, onClose: () => void, onApply: (filters: any) => void }) {
  const insets = useSafeAreaInsets();
  
  const [city, setCity] = useState('');
  const [priceSort, setPriceSort] = useState(''); 
  const [amenities, setAmenities] = useState<string[]>([]);

  const toggleSelection = (item: string, list: string[], setList: any) => {
    if (list.includes(item)) setList(list.filter(i => i !== item));
    else setList([...list, item]);
  };

  const handleApply = () => {
    onApply({ city, priceSort, amenities });
    onClose();
  };

  const handleReset = () => {
    setCity(''); setPriceSort(''); setAmenities([]);
  };

  const renderSectionTitle = (title: string) => <Text style={styles.filterSectionTitle}>{title}</Text>;

  const renderChip = (label: string, selected: boolean, onPress: () => void) => (
    <TouchableOpacity 
      style={[styles.filterChip, selected && styles.filterChipSelected]} 
      onPress={onPress}
    >
      <Text style={[styles.filterChipText, selected && styles.filterChipTextSelected]}>{label}</Text>
    </TouchableOpacity>
  );

  return (
    <Modal visible={visible} animationType="slide" transparent={true}>
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { paddingBottom: insets.bottom + 20 }]}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Filter Studios</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close-circle" size={28} color="#6B7280" />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            {renderSectionTitle("Sort by Price")}
            <View style={styles.chipRow}>
              {['Low to High', 'High to Low'].map(s => 
                renderChip(s, priceSort === s, () => setPriceSort(s === priceSort ? '' : s))
              )}
            </View>

            {renderSectionTitle("City")}
            <TextInput 
              style={styles.filterInput} 
              placeholder="e.g. Mumbai, Bengaluru..." 
              value={city}
              onChangeText={setCity}
            />

            {renderSectionTitle("Amenities")}
            <View style={styles.chipRow}>
              {['WiFi', 'AC', 'Green Screen', 'Lighting Kit', 'Makeup Room'].map(a => 
                renderChip(a, amenities.includes(a), () => toggleSelection(a, amenities, setAmenities))
              )}
            </View>
          </ScrollView>

          <View style={styles.modalFooter}>
            <TouchableOpacity onPress={handleReset} style={styles.resetBtn}>
              <Text style={styles.resetBtnText}>Reset</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={handleApply} style={styles.applyBtn}>
              <Text style={styles.applyBtnText}>Apply Filters</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

export default function AllStudios() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const insets = useSafeAreaInsets();
  
  const [studios, setStudios] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  
  const [searchQuery, setSearchQuery] = useState('');
  const [isFilterVisible, setFilterVisible] = useState(false);
  const [activeFilters, setActiveFilters] = useState({ city: '', priceSort: '', amenities: [] });

  const fetchStudios = async () => {
    try {
      console.log("[AllStudios] 🔍 Attempting to fetch ALL studios from database...");
      const timestamp = Date.now();
      const random = Math.random();
      
      // 🔥 FIX: Try multiple endpoints and query parameters to fetch ALL studios
      const attempts = [
        { url: `${API_BASE}/studios?status=all&_t=${timestamp}&_r=${random}`, desc: "With status=all" },
        { url: `${API_BASE}/studios?take=1000&_t=${timestamp}&_r=${random}`, desc: "With take=1000" },
        { url: `${API_BASE}/studios?filter=none&_t=${timestamp}&_r=${random}`, desc: "With filter=none" },
        { url: `${API_BASE}/studios?includeInactive=true&_t=${timestamp}&_r=${random}`, desc: "With includeInactive" },
        { url: `${API_BASE}/studios?_t=${timestamp}&_r=${random}`, desc: "Default (no params)" },
        { url: `${API_BASE}/admin/studios?_t=${timestamp}&_r=${random}`, desc: "Admin endpoint" },
        { url: `${API_BASE}/all-studios?_t=${timestamp}&_r=${random}`, desc: "All-studios endpoint" },
      ];
      
      let bestResult = null;
      let maxStudios = 0;
      
      for (const attempt of attempts) {
        try {
          console.log(`[AllStudios] 📡 Trying: ${attempt.desc}`);
          console.log(`[AllStudios]    URL: ${attempt.url}`);
          
          const response = await fetch(attempt.url, {
            method: 'GET',
            headers: {
              'Cache-Control': 'no-cache, no-store, must-revalidate',
              'Pragma': 'no-cache',
              'Expires': '0'
            }
          });
          
          if (!response.ok) {
            console.log(`[AllStudios]    ❌ Failed with status: ${response.status}`);
            continue;
          }
          
          const json = await response.json();
          const studiosArray = json.data || json.studios || [];
          
          console.log(`[AllStudios]    ✅ Returned ${studiosArray.length} studios`);
          
          if (studiosArray.length > maxStudios) {
            maxStudios = studiosArray.length;
            bestResult = { json, url: attempt.url, desc: attempt.desc };
          }
          
          // If we got a lot of studios, we can stop trying
          if (studiosArray.length > 10) {
            console.log(`[AllStudios] 🎯 Found ${studiosArray.length} studios, using this result!`);
            break;
          }
          
        } catch (err) {
          console.log(`[AllStudios]    ❌ Error: ${err.message}`);
        }
      }
      
      if (!bestResult) {
        throw new Error("All endpoints failed");
      }
      
      console.log(`[AllStudios] ============================================`);
      console.log(`[AllStudios] 🏆 Best Result: ${bestResult.desc}`);
      console.log(`[AllStudios] 📊 Total Studios Found: ${maxStudios}`);
      console.log(`[AllStudios] ============================================`);
      
      const json = bestResult.json;
      
      if (json.data && Array.isArray(json.data)) {
        console.log(`[AllStudios] Studios Details:`);
        json.data.forEach((s, idx) => {
          console.log(`  ${idx + 1}. "${s.title}" - Status: ${s.status}, ID: ${s.id}`);
        });
        
        setStudios([...json.data].reverse());
        
        if (json.data.length === 1) {
          console.warn("⚠️ [AllStudios] WARNING: Only 1 studio found despite trying multiple endpoints!");
          console.warn("⚠️ The backend API might be hardcoded to filter by status='active'");
          console.warn("⚠️ You may need to modify the backend to remove the filter");
        }
      } else if (json.studios && Array.isArray(json.studios)) {
        setStudios([...json.studios].reverse());
      } else {
        console.log("❌ [AllStudios] Unexpected API format, using Dummy Data");
        setStudios(DUMMY_STUDIOS); 
      }
    } catch (error) {
      console.error('❌ [AllStudios] All attempts failed:', error);
      console.log("📋 Using Dummy Data as fallback");
      setStudios(DUMMY_STUDIOS);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // 🔥 FIX: Listen to route params for refresh trigger
  useEffect(() => {
    if (route.params?.refresh) {
      console.log("[AllStudios] Refresh triggered from navigation");
      setRefreshing(true);
      fetchStudios();
    }
  }, [route.params?.refresh]);

  // 🔥 FIX: Also refresh on screen focus
  useFocusEffect(
    useCallback(() => {
      console.log("[AllStudios] Screen focused, fetching data");
      fetchStudios();
    }, [])
  );

  const handleRefresh = useCallback(() => {
    console.log("[AllStudios] Manual refresh triggered");
    setRefreshing(true);
    fetchStudios();
  }, []);

  const filteredStudios = useMemo(() => {
    let result = studios.filter(studio => {
      const name = studio.title || studio.name || '';
      const studioCity = studio.city || '';

      const query = searchQuery.toLowerCase();
      const titleMatch = name.toLowerCase().includes(query);
      const cityMatch = studioCity.toLowerCase().includes(query);
      const matchesSearch = !query || titleMatch || cityMatch;

      const matchesCity = !activeFilters.city || 
        studioCity.toLowerCase().includes(activeFilters.city.toLowerCase());

      return matchesSearch && matchesCity;
    });

    if (activeFilters.priceSort === 'Low to High') {
      result.sort((a, b) => (a.hourlyRate || 0) - (b.hourlyRate || 0));
    } else if (activeFilters.priceSort === 'High to Low') {
      result.sort((a, b) => (b.hourlyRate || 0) - (a.hourlyRate || 0));
    }

    return result;
  }, [studios, searchQuery, activeFilters]);

  const renderItem = ({ item }: { item: any }) => {
    const displayName = item.title || item.name || 'Unnamed Studio';
    const displayImage = item.coverImageUrl || item.displayImage || item.bannerUrl || 'https://via.placeholder.com/300x200?text=Studio';
    const displayLocation = item.city 
        ? `${item.area ? item.area + ', ' : ''}${item.city}` 
        : (item.location || 'Unknown Location');

    let displayPrice = '';
    if (item.hourlyRate) {
        displayPrice = `₹${item.hourlyRate}/hr`;
    } else if (item.category && item.category.includes('₹')) {
        displayPrice = item.category;
    } else {
        displayPrice = 'On Request';
    }

    return (
      <TouchableOpacity 
        style={styles.card}
        activeOpacity={0.8}
        onPress={() => navigation.navigate('StudioDetails', { studioId: item.id || item._id })}
      >
        <Image 
          source={{ uri: displayImage }} 
          style={styles.cardImage} 
        />
        
        <View style={styles.priceBadge}>
            <Text style={styles.priceText}>{displayPrice}</Text>
        </View>

        <View style={styles.cardContent}>
          <Text numberOfLines={1} style={styles.title}>{displayName}</Text>
          <View style={styles.metaRow}>
            <Ionicons name="location-outline" size={12} color="#6B7280" />
            <Text numberOfLines={1} style={styles.metaText}>
                {displayLocation}
            </Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />
      
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#111827" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>All Studios</Text>
        <View style={{ width: 40 }} /> 
      </View>

      <View style={styles.searchContainer}>
        <View style={styles.searchBar}>
          <Ionicons name="search" size={20} color="#9CA3AF" style={{ marginRight: 8 }} />
          <TextInput 
            placeholder="Search studios..." 
            placeholderTextColor="#9CA3AF"
            style={styles.searchInput}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>
        <TouchableOpacity style={styles.filterButton} onPress={() => setFilterVisible(true)}>
           <Ionicons name="options-outline" size={22} color="#fff" />
        </TouchableOpacity>
      </View>

      <FilterModal 
        visible={isFilterVisible} 
        onClose={() => setFilterVisible(false)} 
        onApply={setActiveFilters} 
      />

      {loading && !refreshing ? (
        <View style={styles.center}>
            <ActivityIndicator size="large" color="#F6B100" />
        </View>
      ) : (
        <FlatList
            data={filteredStudios}
            keyExtractor={(item) => item.id || item._id || Math.random().toString()}
            renderItem={renderItem}
            numColumns={2} 
            columnWrapperStyle={styles.columnWrapper}
            contentContainerStyle={styles.listContainer}
            showsVerticalScrollIndicator={false}
            onRefresh={handleRefresh}
            refreshing={refreshing}
            ListEmptyComponent={
                <View style={styles.center}>
                    <Text style={{color: '#999', marginTop: 50}}>No studios found.</Text>
                </View>
            }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingVertical: 12, backgroundColor: '#fff',
    borderBottomWidth: 1, borderBottomColor: '#E5E7EB'
  },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#111827' },
  backBtn: { padding: 8, marginLeft: -8 },
  searchContainer: {
    flexDirection: 'row', padding: 16, paddingBottom: 10, alignItems: 'center',
    backgroundColor: '#fff', 
  },
  searchBar: {
    flex: 1, flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#F3F4F6', borderRadius: 12, paddingHorizontal: 12, height: 46, marginRight: 12
  },
  searchInput: { flex: 1, fontSize: 15, color: '#111' },
  filterButton: {
    width: 46, height: 46, backgroundColor: '#F6B100', borderRadius: 12,
    alignItems: 'center', justifyContent: 'center',
    shadowColor: '#F6B100', shadowOpacity: 0.3, shadowRadius: 5, elevation: 4
  },
  listContainer: { paddingHorizontal: PADDING, paddingTop: 16, paddingBottom: 40 },
  columnWrapper: { justifyContent: 'space-between', marginBottom: 16 },
  card: {
    width: CARD_WIDTH, backgroundColor: '#fff', borderRadius: 16, overflow: 'hidden',
    borderWidth: 1, borderColor: '#E5E7EB',
    elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 5
  },
  cardImage: { width: '100%', height: 120, backgroundColor: '#eee', resizeMode: 'cover' },
  priceBadge: {
    position: 'absolute', top: 8, right: 8, backgroundColor: 'rgba(255, 255, 255, 0.95)',
    paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6,
  },
  priceText: { fontSize: 10, fontWeight: '800', color: '#B45309' },
  cardContent: { padding: 10 },
  title: { fontSize: 14, fontWeight: '700', color: '#111', marginBottom: 6, height: 20, lineHeight: 20 },
  metaRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
  metaText: { fontSize: 11, color: '#6B7280', marginLeft: 4, flex: 1 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#fff', borderTopLeftRadius: 25, borderTopRightRadius: 25, height: '60%', padding: 20 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { fontSize: 20, fontWeight: '700' },
  filterSectionTitle: { fontSize: 16, fontWeight: '600', marginTop: 15, marginBottom: 10 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap' },
  filterChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: '#F3F4F6', marginRight: 8, marginBottom: 8, borderWidth: 1, borderColor: 'transparent' },
  filterChipSelected: { backgroundColor: '#FFFBEB', borderColor: '#F6B100' },
  filterChipText: { fontSize: 14, color: '#6B7280' },
  filterChipTextSelected: { color: '#B45309', fontWeight: '600' },
  filterInput: { backgroundColor: '#F3F4F6', borderRadius: 10, padding: 12, fontSize: 15 },
  modalFooter: { flexDirection: 'row', marginTop: 30, paddingTop: 15, borderTopWidth: 1, borderTopColor: '#E5E7EB' },
  resetBtn: { flex: 1, alignItems: 'center', padding: 15 },
  resetBtnText: { color: '#6B7280', fontWeight: '600' },
  applyBtn: { flex: 2, backgroundColor: '#F6B100', borderRadius: 12, alignItems: 'center', padding: 15 },
  applyBtnText: { color: '#fff', fontWeight: '700' },
});