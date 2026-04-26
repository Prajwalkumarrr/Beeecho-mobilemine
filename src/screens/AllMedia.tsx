import React, { useEffect, useState } from 'react';
import {
  View, Text, FlatList, Image, TouchableOpacity, StyleSheet,
  Dimensions, StatusBar, ActivityIndicator
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';

const DUMMY_MEDIA = [
  {
    id: 'mh1',
    name: 'BrightFrame Media House',
    area: 'Koramangala',
    city: 'Bengaluru',
    category: '₹50,000',
    displayImage: 'https://images.pexels.com/photos/1181467/pexels-photo-1181467.jpeg',
  },
  {
    id: 'mh2',
    name: 'CineMagic Productions',
    area: 'Juhu',
    city: 'Mumbai',
    category: '₹75,000',
    displayImage: 'https://images.pexels.com/photos/2510428/pexels-photo-2510428.jpeg',
  },
  {
    id: 'mh3',
    name: 'Indie Lens',
    area: 'Whitefield',
    city: 'Bengaluru',
    category: '₹30,000',
    displayImage: 'https://images.pexels.com/photos/3062545/pexels-photo-3062545.jpeg',
  }
];

const { width } = Dimensions.get('window');
const GAP = 12;
const PADDING = 16;
const CARD_WIDTH = (width - (PADDING * 2) - GAP) / 2;

export default function AllMedia() {
  const navigation = useNavigation<any>();
  const [media, setMedia] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setTimeout(() => { setMedia(DUMMY_MEDIA); setLoading(false); }, 500);
  }, []);

  const renderItem = ({ item }: { item: any }) => (
    <TouchableOpacity style={styles.card} activeOpacity={0.8}>
      <Image source={{ uri: item.displayImage }} style={styles.cardImage} />
      <View style={styles.categoryBadge}>
          <Text style={styles.categoryText}>{item.category}</Text>
      </View>
      <View style={styles.cardContent}>
        <Text numberOfLines={2} style={styles.title}>{item.name}</Text>
        <View style={styles.metaRow}>
          <Ionicons name="location-outline" size={12} color="#6B7280" />
          <Text numberOfLines={1} style={styles.metaText}>{item.area}, {item.city}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#111827" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>All Media Houses</Text>
        <View style={{ width: 40 }} /> 
      </View>
      {loading ? (
        <View style={styles.center}><ActivityIndicator size="large" color="#F6B100" /></View>
      ) : (
        <FlatList
            data={media}
            keyExtractor={(item) => item.id}
            renderItem={renderItem}
            numColumns={2}
            columnWrapperStyle={styles.columnWrapper}
            contentContainerStyle={styles.listContainer}
            showsVerticalScrollIndicator={false}
        />
      )}
    </SafeAreaView>
  );
}

// Reusing same styles for consistency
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
  listContainer: { paddingHorizontal: PADDING, paddingTop: 16, paddingBottom: 40 },
  columnWrapper: { justifyContent: 'space-between', marginBottom: 16 },
  card: {
    width: CARD_WIDTH, backgroundColor: '#fff', borderRadius: 16, overflow: 'hidden',
    borderWidth: 1, borderColor: '#E5E7EB', elevation: 2,
  },
  cardImage: { width: '100%', height: 120, backgroundColor: '#eee', resizeMode: 'cover' },
  categoryBadge: {
    position: 'absolute', top: 8, right: 8, backgroundColor: 'rgba(255, 255, 255, 0.95)',
    paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6,
  },
  categoryText: { fontSize: 10, fontWeight: '700', color: '#B45309' },
  cardContent: { padding: 10 },
  title: { fontSize: 14, fontWeight: '700', color: '#111827', marginBottom: 6, height: 36 },
  metaRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
  metaText: { fontSize: 12, color: '#6B7280', marginLeft: 4, flex: 1 },
});