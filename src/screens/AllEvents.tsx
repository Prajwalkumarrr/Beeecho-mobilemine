import React, { useState, useCallback, useContext, useMemo } from 'react';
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
  Platform,
  StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AuthContext } from '../authState';

const API_BASE = 'https://api.beeechoo.com'; 
const { width } = Dimensions.get('window');

const GAP = 12;
const PADDING = 16;
const CARD_WIDTH = (width - (PADDING * 2) - GAP) / 2;

// --- Filter Modal Component ---
function FilterModal({ visible, onClose, onApply }: { visible: boolean, onClose: () => void, onApply: (filters: any) => void }) {
  const insets = useSafeAreaInsets();
  const [categories, setCategories] = useState<string[]>([]);
  const [eventType, setEventType] = useState(''); 
  const [sortBy, setSortBy] = useState('Date'); 

  const toggleSelection = (item: string, list: string[], setList: any) => {
    if (list.includes(item)) setList(list.filter(i => i !== item));
    else setList([...list, item]);
  };

  const handleApply = () => {
    onApply({ categories, eventType, sortBy });
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent={true}>
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { paddingBottom: insets.bottom + 20 }]}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Filter & Sort</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close-circle" size={28} color="#6B7280" />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            <Text style={styles.filterSectionTitle}>Sort By</Text>
            <View style={styles.chipRow}>
              {['Date', 'Name', 'Location'].map(s => (
                <TouchableOpacity 
                  key={s}
                  style={[styles.filterChip, sortBy === s && styles.filterChipSelected]} 
                  onPress={() => setSortBy(s)}
                >
                  <Text style={[styles.filterChipText, sortBy === s && styles.filterChipTextSelected]}>{s}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.filterSectionTitle}>Category</Text>
            <View style={styles.chipRow}>
              {['AI & ML', 'Web3', 'Tech', 'Healthcare Tech', 'Startup', 'Design'].map(cat => (
                <TouchableOpacity 
                  key={cat}
                  style={[styles.filterChip, categories.includes(cat) && styles.filterChipSelected]} 
                  onPress={() => toggleSelection(cat, categories, setCategories)}
                >
                  <Text style={[styles.filterChipText, categories.includes(cat) && styles.filterChipTextSelected]}>{cat}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>

          <View style={styles.modalFooter}>
            <TouchableOpacity onPress={() => {setCategories([]); setEventType(''); setSortBy('Date');}} style={styles.resetBtn}>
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

export default function AllEvents() {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { token, user } = useContext(AuthContext); 
  
  const [allEvents, setAllEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isFilterVisible, setFilterVisible] = useState(false);
  const [activeTab, setActiveTab] = useState('All'); 
  const [activeFilters, setActiveFilters] = useState({ categories: [], eventType: '', sortBy: 'Date' });

  const fetchEvents = async () => {
    try {
      const headers: HeadersInit = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      // FETCH 1: All public events from everyone
      const publicReq = fetch(`${API_BASE}/events?take=100&status=scheduled&t=${Date.now()}`, { headers });
      
      // FETCH 2: User's specific host events (even if draft/private)
      const myReq = token 
        ? fetch(`${API_BASE}/host/events?t=${Date.now()}`, { headers }).then(r => r.json()).catch(() => ({ data: [] }))
        : Promise.resolve({ data: [] });

      const [publicResRaw, myData] = await Promise.all([publicReq, myReq]);
      const publicJson = await publicResRaw.json();

      const publicEvents = publicJson.data || [];
      const myEvents = myData.data || [];
      const currentUserId = user?.id;

      // Use a Map to merge lists and avoid duplicates by ID
      const eventMap = new Map();
      
      // Add public events first
      publicEvents.forEach((e: any) => {
        const isMyEvent = currentUserId && (e.userId === currentUserId || e.organizerId === currentUserId);
        eventMap.set(e.id, { ...e, isMine: !!isMyEvent });
      });
      
      // Override or add my specific host events
      myEvents.forEach((e: any) => {
        eventMap.set(e.id, { ...e, isMine: true });
      });

      setAllEvents(Array.from(eventMap.values()));
    } catch (err) {
      console.error("❌ Error loading events", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(useCallback(() => { fetchEvents(); }, [token]));

  const filteredEvents = useMemo(() => {
    const now = new Date();
    let result = allEvents.filter(event => {
      const query = searchQuery.toLowerCase();
      const titleMatch = (event.title || '').toLowerCase().includes(query);
      const locMatch = (event.location || '').toLowerCase().includes(query);
      if (!titleMatch && !locMatch) return false;

      const eventDate = new Date(event.startAt);
      if (activeTab === 'My Events' && !event.isMine) return false;
      if (activeTab === 'Upcoming' && eventDate <= now) return false;
      if (activeTab === 'Missed' && eventDate >= now) return false;

      // if (activeFilters.categories.length > 0) {
      //   if (!event.categories || !event.categories.some((c: string) => activeFilters.categories.includes(c))) return false;
      // }
      return true;
    });

    result.sort((a, b) => {
      if (activeFilters.sortBy === 'Name') return (a.title || '').localeCompare(b.title || '');
      const dateA = new Date(a.startAt).getTime();
      const dateB = new Date(b.startAt).getTime();
      return activeTab === 'Missed' ? dateB - dateA : dateA - dateB;
    });

    return result;
  }, [allEvents, searchQuery, activeTab, activeFilters]);

  const renderItem = ({ item }: { item: any }) => (
    <TouchableOpacity 
      style={styles.card} 
      onPress={() => navigation.navigate('EventDetails', { eventId: item.id })}
    >
      <Image source={{ uri: item.bannerUrl || 'https://via.placeholder.com/300' }} style={styles.cardImage} />
      {item.isMine && <View style={styles.myEventBadge}><Text style={styles.myEventText}>My Event</Text></View>}
      <View style={styles.cardContent}>
        <Text numberOfLines={2} style={styles.title}>{item.title}</Text>
        <Text style={styles.metaText}><Ionicons name="calendar-outline" size={10} /> {new Date(item.startAt).toDateString()}</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}><Ionicons name="arrow-back" size={24} /></TouchableOpacity>
        <Text style={styles.headerTitle}>Explore Events</Text>
        <View style={{ width: 24 }} />
      </View>

      <View style={styles.searchContainer}>
        <View style={styles.searchBar}>
          <Ionicons name="search" size={20} color="#9CA3AF" />
          <TextInput placeholder="Search..." style={styles.searchInput} value={searchQuery} onChangeText={setSearchQuery} />
        </View>
        <TouchableOpacity style={styles.filterButton} onPress={() => setFilterVisible(true)}>
          <Ionicons name="options-outline" size={22} color="#fff" />
        </TouchableOpacity>
      </View>

      <View style={styles.tabsContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 10 }}>
          {['All', 'My Events', 'Upcoming', 'Missed'].map(tab => (
            <TouchableOpacity key={tab} onPress={() => setActiveTab(tab)} style={[styles.tabBtn, activeTab === tab && styles.tabBtnActive]}>
              <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>{tab}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <FilterModal visible={isFilterVisible} onClose={() => setFilterVisible(false)} onApply={setActiveFilters} />

      {loading && !refreshing ? (
        <ActivityIndicator size="large" color="#F6B100" style={{ marginTop: 50 }} />
      ) : (
        <FlatList
          data={filteredEvents}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderItem}
          numColumns={2} 
          columnWrapperStyle={styles.columnWrapper}
          contentContainerStyle={styles.listContainer}
          refreshing={refreshing}
          onRefresh={() => {setRefreshing(true); fetchEvents();}}
          ListEmptyComponent={<Text style={{ textAlign: 'center', marginTop: 50 }}>No events found.</Text>}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, backgroundColor: '#fff' },
  headerTitle: { fontSize: 18, fontWeight: '800' },
  searchContainer: { flexDirection: 'row', padding: 16, alignItems: 'center', backgroundColor: '#fff' },
  searchBar: { flex: 1, flexDirection: 'row', alignItems: 'center', backgroundColor: '#F3F4F6', borderRadius: 12, paddingHorizontal: 12, height: 46, marginRight: 12 },
  searchInput: { flex: 1, marginLeft: 8 },
  filterButton: { width: 46, height: 46, backgroundColor: '#F6B100', borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  tabsContainer: { backgroundColor: '#fff', paddingBottom: 12 },
  tabBtn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, backgroundColor: '#F3F4F6' },
  tabBtnActive: { backgroundColor: '#FFFBEB', borderColor: '#F6B100', borderWidth: 1 },
  tabText: { fontSize: 13, fontWeight: '600', color: '#6B7280' },
  tabTextActive: { color: '#B45309' },
  listContainer: { padding: PADDING },
  columnWrapper: { justifyContent: 'space-between', marginBottom: 16 },
  card: { width: CARD_WIDTH, backgroundColor: '#fff', borderRadius: 16, overflow: 'hidden', elevation: 3 },
  cardImage: { width: '100%', height: 110 },
  myEventBadge: { position: 'absolute', top: 8, left: 8, backgroundColor: '#22C55E', paddingHorizontal: 6, paddingVertical: 3, borderRadius: 6 },
  myEventText: { fontSize: 9, fontWeight: '700', color: '#fff' },
  cardContent: { padding: 10 },
  title: { fontSize: 13, fontWeight: '700', height: 34 },
  metaText: { fontSize: 10, color: '#6B7280', marginTop: 4 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#fff', borderTopLeftRadius: 25, borderTopRightRadius: 25, padding: 20 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  modalTitle: { fontSize: 20, fontWeight: '700' },
  filterSectionTitle: { fontSize: 16, fontWeight: '600', marginTop: 20 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 10 },
  filterChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: '#F3F4F6', marginRight: 8, marginBottom: 8 },
  filterChipSelected: { backgroundColor: '#FFFBEB', borderColor: '#F6B100', borderWidth: 1 },
  filterChipText: { fontSize: 14, color: '#6B7280' },
  filterChipTextSelected: { color: '#B45309', fontWeight: '600' },
  modalFooter: { flexDirection: 'row', marginTop: 30 },
  resetBtn: { flex: 1, alignItems: 'center', padding: 15 },
  resetBtnText: { color: '#6B7280' },
  applyBtn: { flex: 2, backgroundColor: '#F6B100', borderRadius: 12, alignItems: 'center', padding: 15 },
  applyBtnText: { color: '#fff', fontWeight: '700' },
});