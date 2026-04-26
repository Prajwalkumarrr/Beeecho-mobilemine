import React, { useEffect, useState, useMemo } from 'react';
import { 
  View, Text, FlatList, Image, TouchableOpacity, 
  StyleSheet, ActivityIndicator, Dimensions, 
  TextInput, Modal, ScrollView
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { listCreators, CreatorDto } from '../creatorsApi';

const { width } = Dimensions.get('window');
const CARD_WIDTH = (width - 48) / 2; 

// --- Types ---
interface FilterState {
  categories: string[];
  location: string;
  gender: string;
  platforms: string[];
  languages: string[];
  // ✅ Added Follower Range
  minFollowers: string;
  maxFollowers: string;
}

// --- Filter Modal Component ---
function FilterModal({ 
  visible, onClose, onApply, currentFilters 
}: { 
  visible: boolean, 
  onClose: () => void, 
  onApply: (filters: FilterState) => void,
  currentFilters: FilterState
}) {
  const insets = useSafeAreaInsets();
  
  const [categories, setCategories] = useState<string[]>(currentFilters?.categories || []);
  const [location, setLocation] = useState(currentFilters?.location || '');
  const [gender, setGender] = useState(currentFilters?.gender || '');
  const [platforms, setPlatforms] = useState<string[]>(currentFilters?.platforms || []);
  const [languages, setLanguages] = useState<string[]>(currentFilters?.languages || []);
  
  // ✅ Follower State
  const [minFollowers, setMinFollowers] = useState(currentFilters?.minFollowers || '');
  const [maxFollowers, setMaxFollowers] = useState(currentFilters?.maxFollowers || '');

  const toggleSelection = (item: string, list: string[], setList: any) => {
    if (list.includes(item)) setList(list.filter((i: string) => i !== item));
    else setList([...list, item]);
  };

  const handleApply = () => {
    onApply({ 
      categories, location, gender, platforms, languages, 
      minFollowers, maxFollowers 
    });
    onClose();
  };

  const handleReset = () => {
    setCategories([]); 
    setLocation(''); 
    setGender(''); 
    setPlatforms([]); 
    setLanguages([]);
    setMinFollowers('');
    setMaxFollowers('');
  };

  const renderSectionTitle = (title: string) => (
    <Text style={styles.filterSectionTitle}>{title}</Text>
  );

  const renderChip = (label: string, isSelected: boolean, onPress: () => void, key: string) => (
    <TouchableOpacity 
      key={key}
      style={[styles.filterChip, isSelected ? styles.filterChipSelected : null]} 
      onPress={onPress}
    >
      <Text style={[styles.filterChipText, isSelected ? styles.filterChipTextSelected : null]}>
        {label}
      </Text>
    </TouchableOpacity>
  );

  return (
    <Modal visible={visible} animationType="slide" transparent={true} onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { paddingBottom: insets.bottom + 10 }]}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Filter Creators</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close-circle" size={28} color="#6B7280" />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            
            {/* 1. PLATFORM */}
            {renderSectionTitle("Platform")}
            <View style={styles.chipRow}>
              {['instagram', 'youtube'].map(p => (
                <TouchableOpacity 
                  key={p}
                  style={[styles.filterChip, platforms.includes(p) ? styles.filterChipSelected : null]} 
                  onPress={() => toggleSelection(p, platforms, setPlatforms)}
                >
                  <Ionicons 
                    name={p === 'instagram' ? 'logo-instagram' : 'logo-youtube'} 
                    size={16} 
                    color={platforms.includes(p) ? '#B45309' : '#6B7280'} 
                    style={{ marginRight: 6 }}
                  />
                  <Text style={[styles.filterChipText, platforms.includes(p) ? styles.filterChipTextSelected : null]}>
                    {p.charAt(0).toUpperCase() + p.slice(1)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* 2. FOLLOWER RANGE (NEW) */}
            {renderSectionTitle("Follower Count")}
            <View style={styles.rangeRow}>
              <View style={styles.rangeInputWrapper}>
                <Text style={styles.rangeLabel}>Min</Text>
                <TextInput 
                  style={styles.rangeInput} 
                  placeholder="0" 
                  keyboardType="numeric"
                  value={minFollowers}
                  onChangeText={setMinFollowers}
                />
              </View>
              <View style={styles.rangeDash} />
              <View style={styles.rangeInputWrapper}>
                <Text style={styles.rangeLabel}>Max</Text>
                <TextInput 
                  style={styles.rangeInput} 
                  placeholder="Any" 
                  keyboardType="numeric"
                  value={maxFollowers}
                  onChangeText={setMaxFollowers}
                />
              </View>
            </View>

            {/* 3. GENDER */}
            {renderSectionTitle("Gender")}
            <View style={styles.chipRow}>
              {['male', 'female', 'other'].map(g => 
                renderChip(
                  g.charAt(0).toUpperCase() + g.slice(1), 
                  gender === g, 
                  () => setGender(gender === g ? '' : g),
                  g 
                )
              )}
            </View>

            {/* 4. LANGUAGES (Multi-Select) */}
            {renderSectionTitle("Languages (Select multiple)")}
            <View style={styles.chipRow}>
              {['English', 'Hindi', 'Tamil', 'Malayalam', 'Telugu', 'Kannada', 'Bengali', 'Marathi', 'Punjabi'].map(lang => 
                renderChip(
                  lang, 
                  languages.includes(lang), 
                  () => toggleSelection(lang, languages, setLanguages),
                  lang 
                )
              )}
            </View>

            {/* 5. LOCATION */}
            {renderSectionTitle("Location (City)")}
            <TextInput 
              style={styles.filterInput} 
              placeholder="e.g. Mumbai, Dubai..." 
              value={location}
              onChangeText={setLocation}
            />

            {/* 6. CATEGORY */}
            {renderSectionTitle("Category")}
            <View style={styles.chipRow}>
              {['Acting', 'Beauty', 'Comedy', 'Tech', 'Music', 'Dance', 'Lifestyle', 'Fashion', 'Food', 'Travel', 'Vlog'].map(cat => 
                renderChip(
                  cat, 
                  categories.includes(cat), 
                  () => toggleSelection(cat, categories, setCategories),
                  cat 
                )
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

// --- Main Screen ---
export default function AllCreators() {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  
  const [allCreators, setAllCreators] = useState<CreatorDto[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [searchQuery, setSearchQuery] = useState('');
  const [isFilterVisible, setFilterVisible] = useState(false);
  const [activeFilters, setActiveFilters] = useState<FilterState>({ 
    categories: [], location: '', gender: '', platforms: [], languages: [],
    minFollowers: '', maxFollowers: '' 
  });

  useEffect(() => {
    fetchCreators();
  }, []);

  const fetchCreators = async () => {
    try {
      const res = await listCreators(100);
      setAllCreators(res.data || []);
    } catch (error) {
      console.error("Failed to load creators", error);
    } finally {
      setLoading(false);
    }
  };

  // --- FILTERING LOGIC ---
  const filteredCreators = useMemo(() => {
    return allCreators.filter(creator => {
      // 1. Search Query
      const query = searchQuery.toLowerCase().trim();
      const matchesSearch = !query || 
        (creator.brandName || '').toLowerCase().includes(query) ||
        (creator.name || '').toLowerCase().includes(query) ||
        (creator.category || '').toLowerCase().includes(query);

      // 2. Category Filter
      let matchesCategory = true;
      if (activeFilters.categories.length > 0) {
        const creatorCat = (creator.category || '').toLowerCase().trim();
        const selectedCats = activeFilters.categories.map(c => c.toLowerCase().trim());
        matchesCategory = selectedCats.includes(creatorCat);
      }
      
      // 3. Location Filter
      const matchesLocation = !activeFilters.location || 
        (creator.city || '').toLowerCase().includes(activeFilters.location.toLowerCase().trim());

      // 4. Gender Filter
      const matchesGender = !activeFilters.gender || 
        (creator.gender || '').toLowerCase() === activeFilters.gender.toLowerCase();

      // 5. Platform Filter
      let matchesPlatform = true;
      if (activeFilters.platforms.length > 0) {
        if (!creator.creatorPlatform) {
          matchesPlatform = false;
        } else if (creator.creatorPlatform === 'both') {
          matchesPlatform = true;
        } else {
          matchesPlatform = activeFilters.platforms.includes(creator.creatorPlatform);
        }
      }

      // 6. Language Filter (Array Intersection)
      let matchesLang = true;
      if (activeFilters.languages.length > 0) {
        const langs = Array.isArray(creator.contentLanguages) ? creator.contentLanguages : [];
        if (langs.length === 0) {
          matchesLang = false;
        } else {
          const creatorLangs = langs.map(l => l.toLowerCase().trim());
          const filterLangs = activeFilters.languages.map(l => l.toLowerCase().trim());
          matchesLang = filterLangs.some(fLang => creatorLangs.includes(fLang));
        }
      }

      // 7. ✅ Follower Range Filter
      let matchesFollowers = true;
      const count = creator.followersCount || 0;
      const min = parseInt(activeFilters.minFollowers, 10);
      const max = parseInt(activeFilters.maxFollowers, 10);

      if (!isNaN(min) && count < min) matchesFollowers = false;
      if (!isNaN(max) && count > max) matchesFollowers = false;

      return matchesSearch && matchesCategory && matchesLocation && matchesGender && matchesPlatform && matchesLang && matchesFollowers;
    });
  }, [allCreators, searchQuery, activeFilters]);

  const formatFollowers = (count: number | null) => {
    if (!count) return null;
    if (count >= 1000000) return (count / 1000000).toFixed(1) + 'M';
    if (count >= 1000) return (count / 1000).toFixed(1) + 'k';
    return count.toString();
  };

  const renderCreator = ({ item }: { item: CreatorDto }) => {
    const followerText = formatFollowers(item.followersCount);
    
    return (
      <TouchableOpacity 
        activeOpacity={0.9}
        style={styles.card}
        onPress={() => navigation.navigate('CreatorProfile', { creatorId: item.id })}
      >
        <View style={styles.imageContainer}>
          <Image 
            source={{ uri: item.avatarUrl || 'https://i.pravatar.cc/150' }} 
            style={styles.avatar} 
          />
          {/* Platform Badge */}
          {(item.creatorPlatform === 'instagram' || item.creatorPlatform === 'both') && (
            <View style={[styles.platformBadge, { right: item.creatorPlatform === 'both' ? 26 : 4 }]}>
              <Ionicons name="logo-instagram" size={12} color="#fff" />
            </View>
          )}
          {(item.creatorPlatform === 'youtube' || item.creatorPlatform === 'both') && (
            <View style={[styles.platformBadge, { backgroundColor: '#FF0000', right: 4 }]}>
              <Ionicons name="logo-youtube" size={12} color="#fff" />
            </View>
          )}
        </View>

        <View style={styles.info}>
          <Text numberOfLines={1} style={styles.name}>{item.brandName || item.name}</Text>
          
          <View style={styles.subInfoRow}>
            <Text numberOfLines={1} style={styles.category}>{item.category || 'Creator'}</Text>
            {item.city && (
              <>
                <Text style={styles.dot}>•</Text>
                <Text numberOfLines={1} style={styles.city}>{item.city}</Text>
              </>
            )}
          </View>

          {followerText && (
            <View style={styles.followerTag}>
              <Ionicons name="people" size={12} color="#92400E" />
              <Text style={styles.followerText}>{followerText} Fans</Text>
            </View>
          )}

          <TouchableOpacity style={styles.viewBtn} onPress={() => navigation.navigate('CreatorProfile', { creatorId: item.id })}>
             <Text style={styles.viewBtnText}>View Profile</Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    );
  };

  const hasActiveFilters = useMemo(() => {
    const defaultState = { categories: [], location: '', gender: '', platforms: [], languages: [], minFollowers: '', maxFollowers: '' };
    return JSON.stringify(activeFilters) !== JSON.stringify(defaultState);
  }, [activeFilters]);

  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#111" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Discover Creators</Text>
        <View style={{ width: 40 }} /> 
      </View>

      {/* Search & Filter */}
      <View style={styles.searchContainer}>
        <View style={styles.searchBar}>
          <Ionicons name="search" size={20} color="#9CA3AF" style={{ marginRight: 8 }} />
          <TextInput 
            placeholder="Search creators..." 
            placeholderTextColor="#9CA3AF"
            style={styles.searchInput}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>
        <TouchableOpacity 
          style={[styles.filterButton, hasActiveFilters && styles.filterButtonActive]} 
          onPress={() => setFilterVisible(true)}
        >
           <Ionicons 
             name={hasActiveFilters ? "options" : "options-outline"} 
             size={22} color="#fff" 
           />
        </TouchableOpacity>
      </View>

      <FilterModal 
        visible={isFilterVisible} 
        onClose={() => setFilterVisible(false)} 
        onApply={setActiveFilters} 
        currentFilters={activeFilters}
      />

      {loading ? (
        <View style={styles.center}><ActivityIndicator size="large" color="#F6B100" /></View>
      ) : (
        <FlatList
          data={filteredCreators}
          keyExtractor={(item) => item.id}
          renderItem={renderCreator}
          numColumns={2}
          columnWrapperStyle={styles.row}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.center}>
              <Text style={styles.emptyText}>No creators found.</Text>
              <TouchableOpacity onPress={() => setActiveFilters({categories: [], location: '', gender: '', platforms: [], languages: [], minFollowers: '', maxFollowers: ''})} style={{marginTop: 10}}>
                <Text style={{color: '#F6B100', fontWeight: 'bold'}}>Clear Filters</Text>
              </TouchableOpacity>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  header: { 
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', 
    paddingHorizontal: 16, paddingVertical: 12, backgroundColor: '#fff', 
    borderBottomWidth: 1, borderBottomColor: '#F1F5F9' 
  },
  headerTitle: { fontSize: 18, fontWeight: '800', color: '#111827' },
  backBtn: { padding: 8 },
  
  searchContainer: {
    flexDirection: 'row', padding: 16, alignItems: 'center',
    backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#F1F5F9'
  },
  searchBar: {
    flex: 1, flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#F3F4F6', borderRadius: 12, paddingHorizontal: 12, height: 46, marginRight: 12
  },
  searchInput: { flex: 1, fontSize: 15, color: '#111' },
  filterButton: {
    width: 46, height: 46, backgroundColor: '#FFB800', borderRadius: 12,
    alignItems: 'center', justifyContent: 'center',
  },
  filterButtonActive: {
    backgroundColor: '#F6B100',
    shadowColor: '#F6B100', shadowOpacity: 0.3, shadowRadius: 5, elevation: 4
  },

  center: { flex: 1, justifyContent: 'center', alignItems: 'center', marginTop: 50 },
  listContent: { padding: 16, paddingBottom: 40 },
  row: { justifyContent: 'space-between' },
  emptyText: { color: '#999', fontSize: 16 },

  card: {
    width: CARD_WIDTH,
    backgroundColor: '#fff',
    borderRadius: 16,
    marginBottom: 16,
    padding: 12,
    alignItems: 'center',
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2,
    borderWidth: 1, borderColor: '#F1F5F9'
  },
  imageContainer: {
    shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 4, elevation: 3, marginBottom: 10,
    position: 'relative'
  },
  avatar: { width: 80, height: 80, borderRadius: 40, backgroundColor: '#f0f0f0' },
  platformBadge: {
    position: 'absolute', bottom: 0, 
    width: 20, height: 20, borderRadius: 10, 
    backgroundColor: '#E1306C', justifyContent: 'center', alignItems: 'center',
    borderWidth: 1.5, borderColor: '#fff'
  },
  
  info: { alignItems: 'center', width: '100%' },
  name: { fontSize: 15, fontWeight: '700', color: '#111827', marginBottom: 4, textAlign: 'center' },
  subInfoRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  category: { fontSize: 12, color: '#6B7280', fontWeight: '600', maxWidth: 80 },
  city: { fontSize: 12, color: '#9CA3AF', maxWidth: 60 },
  dot: { fontSize: 12, color: '#D1D5DB', marginHorizontal: 4 },
  
  followerTag: { 
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFBEB', 
    paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8, marginBottom: 10 
  },
  followerText: { fontSize: 11, color: '#92400E', fontWeight: '700', marginLeft: 4 },

  viewBtn: { 
    backgroundColor: '#F3F4F6', paddingVertical: 8, paddingHorizontal: 12, borderRadius: 12, width: '100%', alignItems: 'center' 
  },
  viewBtnText: { color: '#374151', fontSize: 12, fontWeight: '700' },

  // Modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#fff', borderTopLeftRadius: 25, borderTopRightRadius: 25, height: '85%', padding: 20 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { fontSize: 20, fontWeight: '700' },
  filterSectionTitle: { fontSize: 15, fontWeight: '600', marginTop: 20, marginBottom: 10, color: '#374151' },
  
  chipRow: { flexDirection: 'row', flexWrap: 'wrap' },
  filterChip: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: '#F3F4F6', marginRight: 8, marginBottom: 8, borderWidth: 1, borderColor: 'transparent' },
  filterChipSelected: { backgroundColor: '#FFFBEB', borderColor: '#F6B100' },
  filterChipText: { fontSize: 14, color: '#6B7280' },
  filterChipTextSelected: { color: '#B45309', fontWeight: '600' },
  filterInput: { backgroundColor: '#F3F4F6', borderRadius: 10, padding: 12, fontSize: 15 },
  
  // Follower Range Styles
  rangeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rangeInputWrapper: { flex: 1 },
  rangeLabel: { fontSize: 12, color: '#6B7280', marginBottom: 4, marginLeft: 4 },
  rangeInput: { backgroundColor: '#F3F4F6', borderRadius: 10, padding: 12, fontSize: 15, textAlign: 'center' },
  rangeDash: { width: 10, height: 1, backgroundColor: '#9CA3AF', marginHorizontal: 10, marginTop: 18 },

  modalFooter: { flexDirection: 'row', marginTop: 30, paddingTop: 15, borderTopWidth: 1, borderTopColor: '#E5E7EB' },
  resetBtn: { flex: 1, alignItems: 'center', padding: 15 },
  resetBtnText: { color: '#6B7280', fontWeight: '600' },
  applyBtn: { flex: 2, backgroundColor: '#F6B100', borderRadius: 12, alignItems: 'center', padding: 15 },
  applyBtnText: { color: '#fff', fontWeight: '700' },
});