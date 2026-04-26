import React, { JSX, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  ScrollView,
  FlatList,
  SafeAreaView,
  Animated,
  Dimensions,
  ActivityIndicator,
  StyleSheet,
  TextInput,
  Modal,
  Platform,
  Easing
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import Svg, {
  Ellipse,
  Circle,
  Path,
  G,
  Defs,
  RadialGradient,
  Stop,
} from 'react-native-svg';
// --- IMPORT LINEAR GRADIENT ---
import { LinearGradient } from 'expo-linear-gradient';

// --- Theme ---
const theme = {
  colors: {
    bg: '#F8FAFC',
    primary: '#F6B100',
    text: '#111827',
    subtext: '#6B7280',
    border: '#E5E7EB',
    white: '#FFFFFF',
    inputBg: '#F3F4F6'
  },
  shadow: {
    card: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.05,
      shadowRadius: 10,
      elevation: 2,
    },
    float: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.1,
      shadowRadius: 12,
      elevation: 5,
    }
  }
};

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// --- ANIMATED SVG COMPONENTS ---
// We create animated versions of SVG components to bind Animated.Values directly to props/transforms
const AnimatedG = Animated.createAnimatedComponent(G);
const AnimatedEllipse = Animated.createAnimatedComponent(Ellipse);
const AnimatedPath = Animated.createAnimatedComponent(Path);

/** ------------------------- API Helpers ------------------------- **/
// Ensure these paths match your project structure
import { listEvents, EventDto } from '../eventsApi';
import { listCreators, CreatorDto } from '../creatorsApi';

/** ------------------------- Dummy Data ------------------------- **/
const DUMMY_STUDIOS = [
  {
    id: 'st1',
    name: 'LightBox Pro Rental Studio',
    area: 'Andheri West',
    city: 'Mumbai',
    category: '₹1,500 / hr',
    displayImage: 'https://vgstudios.in/wp-content/uploads/2020/01/Studio-on-rent-for-photography-vgstudios.jpg',
  },
  {
    id: 'st2',
    name: 'Skyline Film & Photo Studio',
    area: 'Indiranagar',
    city: 'Bengaluru',
    category: '₹12,000',
    displayImage: 'https://content.jdmagicbox.com/v2/comp/mumbai/f6/022pxx22.xx22.220706194425.e5f6/catalogue/photofit-studios-andheri-west-mumbai-recording-studios-9eqk0pmk1z.jpg',
  }
];

/** ------------------------- New Components (Search & Filter) ------------------------- **/

// 1. FILTER MODAL COMPONENT
function FilterModal({ visible, onClose, onApply }: { visible: boolean, onClose: () => void, onApply: (filters: any) => void }) {
  // Local state for filters
  const [sortBy, setSortBy] = useState(''); // 'A-Z'
  const [platform, setPlatform] = useState<string[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [location, setLocation] = useState('');
  const [followerCount, setFollowerCount] = useState('');
  const [gender, setGender] = useState('');
  const [language, setLanguage] = useState('');
  const [creatorType, setCreatorType] = useState('');

  // Helper for multi-select toggles
  const toggleSelection = (item: string, list: string[], setList: any) => {
    if (list.includes(item)) {
      setList(list.filter(i => i !== item));
    } else {
      setList([...list, item]);
    }
  };

  const handleApply = () => {
    onApply({ sortBy, platform, categories, location, followerCount, gender, language, creatorType });
    onClose();
  };

  const handleReset = () => {
    setSortBy(''); setPlatform([]); setCategories([]); setLocation('');
    setFollowerCount(''); setGender(''); setLanguage(''); setCreatorType('');
  };

  const renderSectionTitle = (title: string) => <Text style={styles.filterSectionTitle}>{title}</Text>;

  const renderChip = (label: string, selected: boolean, onPress: () => void) => (
    <TouchableOpacity
      style={[styles.filterChip, selected && styles.filterChipSelected]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <Text style={[styles.filterChipText, selected && styles.filterChipTextSelected]}>{label}</Text>
    </TouchableOpacity>
  );

  return (
    <Modal visible={visible} animationType="slide" transparent={true}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          {/* Header */}
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Filters</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close-circle" size={28} color={theme.colors.subtext} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 20 }}>

            {/* Sort By Name */}
            {renderSectionTitle("Sort Order")}
            <View style={styles.chipRow}>
              {renderChip("Name (A-Z)", sortBy === 'asc', () => setSortBy(sortBy === 'asc' ? '' : 'asc'))}
            </View>

            {/* Platform */}
            {renderSectionTitle("Platform")}
            <View style={styles.chipRow}>
              {['Instagram', 'YouTube', 'TikTok', 'LinkedIn'].map(p =>
                renderChip(p, platform.includes(p), () => toggleSelection(p, platform, setPlatform))
              )}
            </View>

            {/* Category */}
            {renderSectionTitle("Category")}
            <View style={styles.chipRow}>
              {['Acting', 'Beauty', 'Comedy', 'Tech', 'Music', 'Dance', 'Lifestyle'].map(cat =>
                renderChip(cat, categories.includes(cat), () => toggleSelection(cat, categories, setCategories))
              )}
            </View>

            {/* Location Input */}
            {renderSectionTitle("Location")}
            <TextInput
              style={styles.filterInput}
              placeholder="e.g. Mumbai, Bengaluru..."
              value={location}
              onChangeText={setLocation}
            />

            {/* Creator Type */}
            {renderSectionTitle("Creator Type")}
            <View style={styles.chipRow}>
              {['Influencer', 'Publisher', 'Brand'].map(t =>
                renderChip(t, creatorType === t, () => setCreatorType(creatorType === t ? '' : t))
              )}
            </View>

            {/* Follower Count */}
            {renderSectionTitle("Follower Count")}
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.chipRow}>
                {['Nano (1k-10k)', 'Micro (10k-100k)', 'Macro (100k-1M)', 'Mega (1M+)'].map(f =>
                  renderChip(f, followerCount === f, () => setFollowerCount(followerCount === f ? '' : f))
                )}
              </View>
            </ScrollView>

            {/* Gender */}
            {renderSectionTitle("Gender")}
            <View style={styles.chipRow}>
              {['Male', 'Female', 'Non-Binary', 'Any'].map(g =>
                renderChip(g, gender === g, () => setGender(gender === g ? '' : g))
              )}
            </View>

            {/* Language */}
            {renderSectionTitle("Language")}
            <TextInput
              style={styles.filterInput}
              placeholder="e.g. English, Hindi..."
              value={language}
              onChangeText={setLanguage}
            />

          </ScrollView>

          {/* Footer Actions */}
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



/** ------------------------- Sub-Components ------------------------- **/

// --- Quick Access Floating Buttons (UPDATED EMOJIS) ---
function QuickAccessBar() {
  const navigation = useNavigation<any>();

  const actions = [
    {
      id: 'creators',
      label: 'Creators',
      // 3D Artist Palette / Person
      image: 'https://raw.githubusercontent.com/Tarikul-Islam-Anik/Animated-Fluent-Emojis/master/Emojis/People/Artist.png',
      route: 'AllCreators'
    },
    {
      id: 'studios',
      label: 'Studios',
      // 3D Clapper Board
      image: 'https://raw.githubusercontent.com/Tarikul-Islam-Anik/Animated-Fluent-Emojis/master/Emojis/Objects/Clapper%20Board.png',
      route: 'AllStudios'
    },
    {
      id: 'events',
      label: 'Events',
      // 3D Admission Tickets
      image: 'https://raw.githubusercontent.com/Tarikul-Islam-Anik/Animated-Fluent-Emojis/master/Emojis/Activities/Admission%20Tickets.png',
      route: 'AllEvents'
    },
    {
      id: 'media',
      label: 'Media',
      // 3D Television
      image: 'https://raw.githubusercontent.com/Tarikul-Islam-Anik/Animated-Fluent-Emojis/master/Emojis/Objects/Television.png',
      route: 'Media'
    },
  ];

  return (
    <View style={styles.quickAccessContainer}>
      {actions.map((action) => (
        <TouchableOpacity
          key={action.id}
          style={styles.quickAccessBtn}
          activeOpacity={0.7}
          onPress={() => {
            try {
              navigation.navigate(action.route);
            } catch (e) {
              console.log(`Route ${action.route} not found`);
            }
          }}
        >
          {/* REPLACED TEXT EMOJI WITH IMAGE */}
          <Image
            source={{ uri: action.image }}
            style={{ width: 40, height: 40, marginBottom: 8 }}
            resizeMode="contain"
          />
          <Text style={styles.quickAccessLabel}>{action.label}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

function SectionHeader({ title, subtitle, onSeeAll }: { title: string; subtitle?: string; onSeeAll: () => void }) {
  return (
    <View style={styles.sectionHeader}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text style={styles.sectionTitle}>{title}</Text>
        <TouchableOpacity onPress={onSeeAll}>
          <Text style={styles.seeAllText}>View All →</Text>
        </TouchableOpacity>
      </View>
      {subtitle && <Text style={styles.sectionSubtitle}>{subtitle}</Text>}
    </View>
  );
}

function ItemCard({ item, onPress, type = 'event' }: { item: any; onPress: () => void; type?: 'event' | 'studio' | 'media' }) {
  const isEvent = type === 'event';
  return (
    <TouchableOpacity activeOpacity={0.9} onPress={onPress} style={styles.card}>
      <Image
        source={{ uri: item.bannerUrl || item.displayImage || 'https://via.placeholder.com/300x150?text=BeeEchoo' }}
        style={styles.cardImage}
      />
      <View style={styles.cardContent}>
        <Text numberOfLines={1} style={styles.cardTitle}>{item.title || item.name}</Text>

        <View style={styles.cardLocationRow}>
          <Ionicons name="location-outline" size={14} color={theme.colors.subtext} />
          <Text numberOfLines={1} style={styles.cardLocationText}>
            {isEvent ? (item.location || 'Online') : `${item.area}, ${item.city}`}
          </Text>
        </View>

        {(item.category || isEvent) && (
          <View style={styles.pricePill}>
            <Text style={styles.priceText}>
              {isEvent ? (item.categories?.[0] || 'Event') : item.category}
            </Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
}

// --------------------------- COMPLEX ANIMATED BEE --------------------------- //

function AnimatedBee() {
  const flightProgress = useRef(new Animated.Value(0)).current;
  const wingFlap = useRef(new Animated.Value(0)).current;
  const legWiggle = useRef(new Animated.Value(0)).current;
  const antennaWiggle = useRef(new Animated.Value(0)).current;
  const eyeBlink = useRef(new Animated.Value(0)).current;

  // Use a safer width calculation
  // Bee width is ~120px. We need to ensure it stays fully on screen.
  // The bee's center of transformation is roughly its middle.
  const BEE_WIDTH = 80; // Visual width approximation
  const SAFE_MARGIN = 20;
  // Calculate exact drawable width
  const drawableWidth = SCREEN_WIDTH - BEE_WIDTH - (SAFE_MARGIN * 2);

  useEffect(() => {
    // A. Flight Path Loop
    Animated.loop(
      Animated.timing(flightProgress, {
        toValue: 1,
        duration: 12000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    ).start();

    // B. Wing Flap
    Animated.loop(
      Animated.sequence([
        Animated.timing(wingFlap, { toValue: 1, duration: 60, useNativeDriver: true }),
        Animated.timing(wingFlap, { toValue: 0, duration: 60, useNativeDriver: true }),
      ])
    ).start();

    // C. Leg Wiggle
    Animated.loop(
      Animated.sequence([
        Animated.timing(legWiggle, { toValue: 1, duration: 200, useNativeDriver: true }),
        Animated.timing(legWiggle, { toValue: 0, duration: 200, useNativeDriver: true }),
      ])
    ).start();

    // D. Antenna Wiggle
    Animated.loop(
      Animated.sequence([
        Animated.timing(antennaWiggle, { toValue: 1, duration: 350, useNativeDriver: true }),
        Animated.timing(antennaWiggle, { toValue: -1, duration: 350, useNativeDriver: true }),
        Animated.timing(antennaWiggle, { toValue: 0, duration: 350, useNativeDriver: true }),
      ])
    ).start();

    // E. Eye Blink
    Animated.loop(
      Animated.sequence([
        Animated.timing(eyeBlink, { toValue: 0, duration: 3000, useNativeDriver: true }),
        Animated.timing(eyeBlink, { toValue: 1, duration: 150, useNativeDriver: true }),
        Animated.timing(eyeBlink, { toValue: 0, duration: 150, useNativeDriver: true }),
      ])
    ).start();

  }, []);

  // --- Interpolations ---

  // X Path: Mapped strictly 0 to drawableWidth
  const translateX = flightProgress.interpolate({
    inputRange: [0, 0.1, 0.25, 0.45, 0.5, 0.55, 0.75, 0.9, 1],
    outputRange: [
      SAFE_MARGIN,                      // Start Left
      drawableWidth * 0.3,              // Move Right
      drawableWidth * 0.6,              // Continue Right
      drawableWidth,                    // Max Right
      drawableWidth * 0.9,              // Turn slightly
      drawableWidth * 0.8,              // Start Return
      drawableWidth * 0.4,              // Return Left
      SAFE_MARGIN + 20,                 // Near Start
      SAFE_MARGIN                       // Loop Closed
    ]
  });

  const translateY = flightProgress.interpolate({
    inputRange: [0, 0.2, 0.4, 0.6, 0.8, 1],
    outputRange: [40, 80, 40, 90, 50, 40] // Gentle bobbing
  });

  // Rotation: Flip when changing X direction
  // Moving Right (0 -> 0.45) = 180deg (Face Right)
  // Moving Left (0.45 -> 1) = 0deg (Face Left)
  const rotateY = flightProgress.interpolate({
    inputRange: [0, 0.44, 0.46, 0.99, 1],
    outputRange: ['180deg', '180deg', '0deg', '0deg', '180deg']
  });

  const backWingScale = wingFlap.interpolate({ inputRange: [0, 1], outputRange: [1, 1.4] });
  const backWingRotate = wingFlap.interpolate({ inputRange: [0, 1], outputRange: ['-10deg', '-15deg'] });
  const frontWingScale = wingFlap.interpolate({ inputRange: [0, 1], outputRange: [1, 1.4] });
  const frontWingRotate = wingFlap.interpolate({ inputRange: [0, 1], outputRange: ['-5deg', '-10deg'] });
  const legRotate = legWiggle.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '5deg'] });
  const antRotate = antennaWiggle.interpolate({ inputRange: [-1, 1], outputRange: ['-8deg', '8deg'] });
  const eyeScaleY = eyeBlink.interpolate({ inputRange: [0, 1], outputRange: [4.5, 0.5] });

  return (
    <Animated.View style={{
      position: 'absolute',
      zIndex: 20,
      width: 120, // Keep container fixed size
      height: 80,
      pointerEvents: 'none',
      transform: [{ translateX }, { translateY }, { rotateY }]
    }}>
      <Svg width="60" height="60" viewBox="0 0 120 80" style={{ overflow: 'visible' }}>
        <Defs>
          <RadialGradient id="beeGradient" cx="40%" cy="30%" rx="50%" ry="50%">
            <Stop offset="0%" stopColor="#FFD54F" stopOpacity="0.8" />
            <Stop offset="100%" stopColor="#FFB800" stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <AnimatedG origin="30, 35" rotation={backWingRotate} transform={[{ scaleY: backWingScale }]}>
          <Ellipse cx="35" cy="30" rx="18" ry="12" fill="rgba(255, 255, 255, 0.75)" stroke="rgba(200, 200, 200, 0.5)" strokeWidth="1" />
          <Ellipse cx="32" cy="28" rx="8" ry="5" fill="rgba(255, 255, 255, 0.4)" />
        </AnimatedG>
        <Ellipse cx="60" cy="40" rx="35" ry="18" fill="#FFB800" />
        <Ellipse cx="45" cy="40" rx="8" ry="16" fill="#2B2B2B" opacity="0.9" />
        <Ellipse cx="60" cy="40" rx="8" ry="18" fill="#2B2B2B" opacity="0.9" />
        <Ellipse cx="75" cy="40" rx="8" ry="16" fill="#2B2B2B" opacity="0.9" />
        <Ellipse cx="35" cy="38" rx="15" ry="14" fill="#FFB800" />
        <Ellipse cx="35" cy="38" rx="15" ry="14" fill="#2B2B2B" opacity="0.15" />
        <Circle cx="20" cy="35" r="11" fill="#FFB800" />
        <Circle cx="20" cy="35" r="11" fill="url(#beeGradient)" opacity="0.3" />
        <G>
          <AnimatedEllipse cx="17" cy="33" rx="4" ry={eyeScaleY} fill="#2B2B2B" />
          <Ellipse cx="16" cy="31.5" rx="1.5" ry="2" fill="white" opacity="0.8" />
        </G>
        <AnimatedG origin="18, 26" rotation={antRotate}>
          <Path d="M 18 26 Q 14 18 12 12" stroke="#2B2B2B" strokeWidth="2.5" fill="none" strokeLinecap="round" />
          <Circle cx="12" cy="12" r="2.5" fill="#2B2B2B" />
        </AnimatedG>
        <AnimatedG origin="45, 30" rotation={frontWingRotate} transform={[{ scaleY: frontWingScale }]}>
          <Ellipse cx="50" cy="25" rx="20" ry="14" fill="rgba(255, 255, 255, 0.9)" stroke="rgba(200, 200, 200, 0.6)" strokeWidth="1" />
          <Ellipse cx="48" cy="23" rx="10" ry="7" fill="rgba(255, 255, 255, 0.5)" />
          <Path d="M 35 25 L 60 25 M 40 20 L 58 30 M 40 30 L 58 20" stroke="rgba(200, 200, 200, 0.4)" strokeWidth="0.5" fill="none" />
        </AnimatedG>
        <AnimatedG origin="35, 50" rotation={legRotate}>
          <Path d="M 28 45 L 22 52 L 20 58" stroke="#2B2B2B" strokeWidth="2" fill="none" strokeLinecap="round" />
          <Path d="M 38 48 L 35 56 L 33 62" stroke="#2B2B2B" strokeWidth="2" fill="none" strokeLinecap="round" />
          <Path d="M 55 48 L 58 56 L 60 62" stroke="#2B2B2B" strokeWidth="2" fill="none" strokeLinecap="round" />
        </AnimatedG>
        <Path d="M 90 40 L 98 40 L 100 40" stroke="#2B2B2B" strokeWidth="2.5" fill="none" strokeLinecap="round" opacity="0.7" />
      </Svg>
    </Animated.View>
  );
}
/** ------------------------- Main Home Screen ------------------------- **/

export default function Home(): JSX.Element {
  const navigation = useNavigation<any>();
  const [events, setEvents] = useState<EventDto[]>([]);
  const [creators, setCreators] = useState<CreatorDto[]>([]);
  const [loading, setLoading] = useState(true);

  // -- Filter State Logic --
  const [isFilterVisible, setFilterVisible] = useState(false);
  const [activeFilters, setActiveFilters] = useState({});

  const rotatingWords = ['Creative', 'Studios', 'Creators', 'Media', 'Brands'];
  const [wordIndex, setWordIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setWordIndex((prev) => (prev + 1) % rotatingWords.length);
    }, 1800);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const [eRes, cRes] = await Promise.all([listEvents(6), listCreators(10)]);
        setEvents(eRes.data || []);
        setCreators(cRes.data || []);
      } catch (err) {
        console.error("Home load error:", err);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // Handler for applying filters
  const handleApplyFilters = (filters: any) => {
    console.log("Filters Applied:", filters);
    setActiveFilters(filters);
    // TODO: Call your API here with these filters to update lists
    // e.g., listCreators(10, filters)
  };

  return (
    // REMOVE SOLID BACKGROUND COLOR HERE
    <SafeAreaView style={{ flex: 1 }}>

      {/* --- ADD LINEAR GRADIENT BACKGROUND --- */}
      {/* This sits absolutely behind the ScrollView */}
      <LinearGradient
        colors={['#FFFFFF', '#FFF9C4', '#FBC02D']} // White -> Cream -> Gold
        locations={[0.3, 0.7, 1]}
        style={StyleSheet.absoluteFillObject}
      />

      <ScrollView showsVerticalScrollIndicator={false} stickyHeaderIndices={[0]}>

        {/* HERO SECTION */}
        <View style={styles.heroContainer}>

          {/* === COMPLEX ANIMATED BEE ADDED HERE === */}
          <AnimatedBee />

          <View style={styles.heroContent}>

            {/* === Notification Icon === */}
            <TouchableOpacity
              style={styles.notificationIcon}
              onPress={() => { /* navigation.navigate('Notifications') */ }}
              activeOpacity={0.7}
            >
              <Ionicons name="notifications" size={28} color={theme.colors.primary} />
            </TouchableOpacity>
            {/* ========================= */}

            <Text style={styles.heroLabel}>Your</Text>
            <Text style={styles.heroWord}>{rotatingWords[wordIndex]}</Text>
            <Text style={styles.heroMarketplace}>Marketplace</Text>
            <Text style={styles.heroDescription}>
              Connect with studios, creators, equipment, and events — all in one buzzing ecosystem.
            </Text>
          </View>
        </View>

        {/* Filter Modal */}
        <FilterModal
          visible={isFilterVisible}
          onClose={() => setFilterVisible(false)}
          onApply={handleApplyFilters}
        />

        {loading ? (
          <ActivityIndicator color={theme.colors.primary} size="large" style={{ marginTop: 60 }} />
        ) : (
          <View style={styles.sectionsWrapper}>

            {/* QUICK ACCESS BAR (GIGS IS HERE) */}
            <QuickAccessBar />

            {/* TRENDING CREATORS */}
            <SectionHeader
              title="Trending Creators"
              subtitle="Meet the most buzzing creators"
              onSeeAll={() => { navigation.navigate('AllCreators'); }}
            />
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingLeft: 16, paddingBottom: 15 }}
            >
              {/* === LIMITED TO 8 PROFILES, OVERLAPPING STYLE REMOVED IN PREV STEP === */}
              {creators.slice(0, 8).map((c, i) => (
                <TouchableOpacity
                  key={c.id}
                  style={[styles.creatorAvatar, { marginRight: -12 }]}
                  onPress={() => navigation.navigate('CreatorProfile', { creatorId: c.id })}
                >
                  <Image source={{ uri: c.avatarUrl || 'https://i.pravatar.cc/100' }} style={styles.avatarImg} />
                </TouchableOpacity>
              ))}
              <TouchableOpacity style={styles.creatorMore}>
                <Text style={styles.moreText}>+More</Text>
              </TouchableOpacity>
            </ScrollView>

            {/* STUDIOS SECTION */}
            <SectionHeader
              title="Featured Studios"
              subtitle="Explore photography and video spaces"
              onSeeAll={() => { navigation.navigate('AllStudios'); }}
            />
            <FlatList
              horizontal
              showsHorizontalScrollIndicator={false}
              data={DUMMY_STUDIOS}
              keyExtractor={(item) => item.id}
              contentContainerStyle={{ paddingLeft: 16, paddingBottom: 5 }}
              renderItem={({ item }) => (
                <ItemCard
                  type="studio"
                  item={item}
                  onPress={() => { /* details */ }}
                />
              )}
            />
            {/* EVENTS SECTION */}
            <SectionHeader
              title="Trending Events"
              subtitle="Popular creative events near you"
              onSeeAll={() => { navigation.navigate('AllEvents'); }}
            />
            <FlatList
              horizontal
              showsHorizontalScrollIndicator={false}
              data={events}
              keyExtractor={(item) => item.id}
              contentContainerStyle={{ paddingLeft: 16, paddingBottom: 5 }}
              renderItem={({ item }) => (
                <ItemCard
                  item={item}
                  onPress={() => {
                    const eventId = item.id || (item as any)._id;
                    navigation.navigate('EventDetails', { eventId });
                  }}
                />
              )}
            />

          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  // === HERO STYLE ===
  heroContainer: {
    backgroundColor: '#fff',
    marginTop: Platform.OS === 'android' ? 40 : 0,
    marginHorizontal: Platform.OS === 'ios' ? 0 : 0,
    borderRadius: 30,
    paddingTop: Platform.OS === 'ios' ? 20 : 30,
    paddingBottom: Platform.OS === 'ios' ? 20 : 50,
    paddingHorizontal: 20,
    position: 'relative',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.05,
    shadowRadius: 20,
    elevation: 8,
    marginBottom: 5,
  },
  heroContent: {
    marginTop: 10,
    position: 'relative',
    zIndex: 10 // Ensure text is clickable above bee
  },
  notificationIcon: {
    position: 'absolute',
    top: 0,
    right: 0,
    zIndex: 20,
    padding: 5,
  },
  heroLabel: {
    fontSize: Platform.OS === 'ios' ? 16 : 20,
    color: theme.colors.text,
    fontWeight: '600'
  },
  heroWord: {
    // Use a smaller base for iOS
    fontSize: Platform.OS === 'ios' ? 34 : 44,
    fontWeight: '900',
    color: theme.colors.text,
    lineHeight: Platform.OS === 'ios' ? 40 : 50
  },
  heroMarketplace: {
    fontSize: Platform.OS === 'ios' ? 36 : 44,
    fontWeight: '900',
    color: theme.colors.primary,
    lineHeight: Platform.OS === 'ios' ? 40 : 50
  },
  heroDescription: { color: theme.colors.subtext, fontSize: Platform.OS === 'ios' ? 10 : 16, marginTop: 15, lineHeight: Platform.OS === 'ios' ? 15 : 22, maxWidth: '100%' },
  sectionsWrapper: { paddingBottom: 40 },

  // --- Filter Modal Styles ---
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    height: SCREEN_HEIGHT * 0.85,
    padding: 24,
    paddingTop: 10,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    paddingTop: 10,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: theme.colors.text,
  },
  filterSectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: theme.colors.text,
    marginTop: 20,
    marginBottom: 12,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: theme.colors.inputBg,
    borderRadius: 25,
    marginRight: 10,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  filterChipSelected: {
    backgroundColor: '#FFF8E1', // Light yellow bg
    borderColor: theme.colors.primary,
  },
  filterChipText: {
    fontSize: 14,
    color: theme.colors.subtext,
    fontWeight: '500',
  },
  filterChipTextSelected: {
    color: '#B45309', // Darker yellow/orange text
    fontWeight: '700',
  },
  filterInput: {
    backgroundColor: theme.colors.inputBg,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 15,
    color: theme.colors.text,
  },
  modalFooter: {
    flexDirection: 'row',
    marginTop: 10,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  resetBtn: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 16,
  },
  resetBtnText: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.colors.subtext,
  },
  applyBtn: {
    flex: 2,
    backgroundColor: theme.colors.primary,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 16,
    ...theme.shadow.float,
  },
  applyBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
  },

  // --- Quick Access Styles ---
  quickAccessContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: Platform.OS === 'ios' ? 4 : 5,
    marginTop: Platform.OS === 'ios' ? 10 : 15,
    marginBottom: 8,
  },
  quickAccessBtn: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 16,
    paddingVertical: Platform.OS === 'ios' ? 12 : 16,
    marginHorizontal: 5, // Creates spacing between buttons
    alignItems: 'center',
    justifyContent: 'center',
    // Shadow
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
    borderWidth: 1.5,
    borderColor: '#F1F5F9',
  },
  quickAccessLabel: {
    fontSize: Platform.OS === 'ios' ? 10 : 14,
    fontWeight: Platform.OS === 'ios' ? '600' : '800',
    color: theme.colors.text,
  },
  // -------------------------

  sectionHeader: { paddingHorizontal: 16, marginTop: Platform.OS === 'ios' ? 18 : 20, marginBottom: 10 },
  sectionTitle: { fontSize: Platform.OS === 'ios' ? 18 : 25, fontWeight: '600', color: theme.colors.text },
  sectionSubtitle: { fontSize: Platform.OS === 'ios' ? 10 : 13, color: theme.colors.subtext, marginTop: 4 },
  seeAllText: { color: theme.colors.primary, fontWeight: '700', fontSize: Platform.OS === 'ios' ? 9 : 14 },
  card: {
    width: Platform.OS === 'ios' ? 220 : 260,
    backgroundColor: '#fff',
    borderRadius: 20,
    marginRight: 16,
    borderWidth: 1,
    borderColor: theme.colors.border,
    overflow: 'hidden',
    ...theme.shadow.card,
  },
  cardImage: { width: '100%', height: 140, backgroundColor: '#f1f1f1' },
  cardContent: { padding: 16 },
  cardTitle: { fontSize: 16, fontWeight: '700', color: theme.colors.text },
  cardLocationRow: { flexDirection: 'row', alignItems: 'center', marginTop: 8 },
  cardLocationText: { fontSize: 13, color: theme.colors.subtext, marginLeft: 4 },
  pricePill: {
    marginTop: 12,
    backgroundColor: '#FFFBEB',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  priceText: { color: '#B45309', fontWeight: '800', fontSize: 12 },
  creatorAvatar: {
    width: 54,
    height: 54,
    borderRadius: 27,
    borderWidth: 3,
    borderColor: '#fff',
    overflow: 'hidden',
    backgroundColor: '#eee',
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 5,
    elevation: 3,
  },
  avatarImg: { width: '100%', height: '100%' },
  creatorMore: {
    marginLeft: 12,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
    width: 50,
    height: 50,
    borderRadius: 25,
    borderWidth: 1,
    borderColor: theme.colors.border
  },
  moreText: { fontWeight: '800', color: theme.colors.primary, fontSize: 14 }
});