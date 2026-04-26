import React, { useEffect, useState } from 'react';
import { 
  View, Text, Image, ScrollView, TouchableOpacity, 
  StyleSheet, ActivityIndicator, Linking, Dimensions 
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRoute, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getCreatorById, CreatorDto } from '../creatorsApi';

const { width } = Dimensions.get('window');

export default function CreatorProfile() {
  const route = useRoute();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  
  const { creatorId } = route.params as { creatorId: string };
  
  const [creator, setCreator] = useState<CreatorDto | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const data = await getCreatorById(creatorId);
        setCreator(data);
      } finally {
        setLoading(false);
      }
    })();
  }, [creatorId]);

  const openLink = (url: string | null) => {
    if (!url) return;
    Linking.openURL(url.startsWith('http') ? url : `https://${url}`);
  };

  const formatFollowers = (count: number | null) => {
    if (!count) return 'N/A';
    if (count >= 1000000) return (count / 1000000).toFixed(1) + 'M';
    if (count >= 1000) return (count / 1000).toFixed(1) + 'k';
    return count.toString();
  };

  if (loading) return <View style={styles.center}><ActivityIndicator color="#F6B100" size="large" /></View>;
  if (!creator) return <View style={styles.center}><Text>Creator not found</Text></View>;

  return (
    <View style={[styles.container, { paddingBottom: insets.bottom }]}>
      <ScrollView showsVerticalScrollIndicator={false} bounces={false}>
        
        {/* Cover Image */}
        <View style={styles.coverContainer}>
          <Image 
            source={{ uri: creator.coverPhotoUrl || 'https://via.placeholder.com/800x300?text=BeeEchoo' }} 
            style={styles.coverPhoto} 
            resizeMode="cover"
          />
          <TouchableOpacity 
            style={[styles.backBtn, { top: insets.top + 10 }]} 
            onPress={() => navigation.goBack()}
          >
            <Ionicons name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity>
        </View>

        {/* Profile Card */}
        <View style={styles.profileCard}>
          <Image 
            source={{ uri: creator.avatarUrl || 'https://i.pravatar.cc/150' }} 
            style={styles.avatar} 
          />
          
          <View style={styles.nameRow}>
            <Text style={styles.name}>{creator.brandName || creator.name}</Text>
            {/* Verification Badge */}
            {(creator.creatorPlatform === 'instagram' || creator.creatorPlatform === 'both') && 
              <Ionicons name="logo-instagram" size={20} color="#E1306C" style={{marginLeft: 6}} />
            }
            {(creator.creatorPlatform === 'youtube' || creator.creatorPlatform === 'both') && 
              <Ionicons name="logo-youtube" size={20} color="#FF0000" style={{marginLeft: 6}} />
            }
          </View>

          <View style={styles.categoryBadge}>
            <Text style={styles.categoryText}>{creator.category || 'Creator'}</Text>
          </View>

          {/* Stats Row */}
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{formatFollowers(creator.followersCount)}</Text>
              <Text style={styles.statLabel}>Followers</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text 
                numberOfLines={1} 
                style={[styles.statValue, { maxWidth: 100 }]}
              >
                {creator.city || 'Remote'}
              </Text>
              <Text style={styles.statLabel}>Location</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { textTransform: 'capitalize' }]}>
                {creator.gender || 'N/A'}
              </Text>
              <Text style={styles.statLabel}>Gender</Text>
            </View>
          </View>

          {/* Languages */}
          {creator.contentLanguages && creator.contentLanguages.length > 0 && (
            <View style={styles.langContainer}>
              <Text style={styles.sectionLabel}>Languages spoken:</Text>
              <View style={styles.langRow}>
                {creator.contentLanguages.map((lang, index) => (
                  <View key={index} style={styles.langChip}>
                    <Text style={styles.langText}>{lang}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}
          
          <Text style={styles.sectionHeader}>About</Text>
          <Text style={styles.bio}>{creator.bio || "No bio description available yet."}</Text>

          {/* Social Links */}
          <View style={styles.socialContainer}>
            <Text style={styles.sectionHeader}>Socials</Text>
            <View style={styles.socialRow}>
              {creator.instagram && (
                <TouchableOpacity onPress={() => openLink(creator.instagram)} style={styles.socialIcon}>
                  <Ionicons name="logo-instagram" size={28} color="#E1306C" />
                </TouchableOpacity>
              )}
              {creator.youtube && (
                <TouchableOpacity onPress={() => openLink(creator.youtube)} style={styles.socialIcon}>
                  <Ionicons name="logo-youtube" size={28} color="#FF0000" />
                </TouchableOpacity>
              )}
              {creator.facebook && (
                <TouchableOpacity onPress={() => openLink(creator.facebook)} style={styles.socialIcon}>
                  <Ionicons name="logo-facebook" size={28} color="#1877F2" />
                </TouchableOpacity>
              )}
              {creator.whatsapp && (
                <TouchableOpacity onPress={() => openLink(`https://wa.me/${creator.whatsapp}`)} style={styles.socialIcon}>
                  <Ionicons name="logo-whatsapp" size={28} color="#25D366" />
                </TouchableOpacity>
              )}
            </View>
          </View>

          <TouchableOpacity 
             style={styles.contactBtn}
             onPress={() => creator.whatsapp ? openLink(`https://wa.me/${creator.whatsapp}`) : null}
          >
            <Text style={styles.contactBtnText}>Collab with Creator</Text>
            <Ionicons name="arrow-forward" size={20} color="#fff" style={{marginLeft: 8}} />
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  
  coverContainer: { height: 240, width: '100%', backgroundColor: '#111' },
  coverPhoto: { width: '100%', height: '100%', opacity: 0.8 },
  backBtn: { position: 'absolute', left: 20, backgroundColor: 'rgba(0,0,0,0.3)', borderRadius: 20, padding: 8 },
  
  profileCard: { 
    marginTop: -40, 
    flex: 1,
    backgroundColor: '#fff', 
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingHorizontal: 24,
    paddingTop: 0,
    paddingBottom: 40,
    alignItems: 'center',
  },
  avatar: { 
    width: 120, height: 120, borderRadius: 60, 
    borderWidth: 4, borderColor: '#fff', 
    marginTop: -60, backgroundColor: '#f0f0f0' 
  },
  
  nameRow: { flexDirection: 'row', alignItems: 'center', marginTop: 12 },
  name: { fontSize: 24, fontWeight: '800', color: '#111827' },
  
  categoryBadge: { backgroundColor: '#FEF3C7', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 12, marginTop: 8 },
  categoryText: { color: '#92400E', fontWeight: '700', fontSize: 13 },

  // Stats
  statsRow: { 
    flexDirection: 'row', justifyContent: 'space-between', width: '100%', 
    marginTop: 24, paddingVertical: 16, borderTopWidth: 1, borderBottomWidth: 1, borderColor: '#F1F5F9' 
  },
  statItem: { alignItems: 'center', flex: 1 },
  statValue: { fontSize: 16, fontWeight: '700', color: '#111' },
  statLabel: { fontSize: 12, color: '#6B7280', marginTop: 2 },
  statDivider: { width: 1, height: '80%', backgroundColor: '#E5E7EB' },

  // Languages
  langContainer: { marginTop: 20, width: '100%' },
  sectionLabel: { fontSize: 14, color: '#6B7280', marginBottom: 8, fontWeight: '600' },
  langRow: { flexDirection: 'row', flexWrap: 'wrap' },
  langChip: { backgroundColor: '#F3F4F6', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, marginRight: 8, marginBottom: 8 },
  langText: { fontSize: 12, color: '#374151', fontWeight: '600' },

  sectionHeader: { fontSize: 18, fontWeight: '800', color: '#111', marginTop: 24, alignSelf: 'flex-start' },
  bio: { alignSelf: 'flex-start', color: '#4B5563', marginTop: 8, lineHeight: 24, fontSize: 15 },

  socialContainer: { width: '100%', marginTop: 8 },
  socialRow: { flexDirection: 'row', marginTop: 12, gap: 16 },
  socialIcon: { backgroundColor: '#F9FAFB', padding: 12, borderRadius: 50, borderWidth: 1, borderColor: '#E5E7EB' },

  contactBtn: { 
    flexDirection: 'row',
    backgroundColor: '#F6B100', width: '100%', padding: 18, borderRadius: 16, 
    alignItems: 'center', justifyContent: 'center', marginTop: 40,
    shadowColor: '#F6B100', shadowOffset: {width: 0, height: 4}, shadowOpacity: 0.3, shadowRadius: 8, elevation: 5
  },
  contactBtnText: { color: '#fff', fontSize: 16, fontWeight: '800' }
});