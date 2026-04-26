import React, { useState, useMemo } from "react";
import {
    View, Text, TouchableOpacity, ScrollView, StyleSheet,
    Dimensions, StatusBar, FlatList, TextInput, Image, Platform
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation, useRoute } from "@react-navigation/native";
import { theme } from "../theme";

/* ─── dummy data ─── */
const MEDIA_CATEGORIES = [
    { id: "magazines", label: "Magazines", description: "Print & digital magazine advertising", color: "#D97706", icon: "book-outline" },
    { id: "newspapers", label: "Newspapers", description: "National & regional newspaper ads", color: "#D97706", icon: "newspaper-outline" },
    { id: "television", label: "Television", description: "TV commercials & sponsored content", color: "#D97706", icon: "tv-outline" },
    { id: "cinema", label: "Cinema", description: "In-theater ads & movie promotions", color: "#D97706", icon: "film-outline" },
    { id: "outdoor", label: "Outdoor", description: "Billboards, hoardings & transit ads", color: "#D97706", icon: "image-outline" },
    { id: "digital", label: "Digital", description: "Social media, web & app advertising", color: "#D97706", icon: "globe-outline" },
];

const DUMMY_MEDIA_ROWS = [
    { id: "media-mag-1", name: "India Today Group", city: "New Delhi", focus: "Print Advertising", services: ["Full-page ads", "Sponsored features"], image: "https://images.pexels.com/photos/6335/man-coffee-cup-pen.jpg", pricing: "from ₹2,50,000", category: "magazines" },
    { id: "media-mag-2", name: "Vogue India Media", city: "Mumbai", focus: "Fashion & Lifestyle", services: ["Cover inserts", "Ad placements"], image: "https://images.pexels.com/photos/1005324/literature-book-open-pages-1005324.jpeg", pricing: "from ₹5,00,000", category: "magazines" },
    { id: "media-news-1", name: "Times of India Network", city: "Mumbai", focus: "National Newspaper", services: ["Front-page ads", "Classified ads"], image: "https://images.pexels.com/photos/518543/pexels-photo-518543.jpeg", pricing: "from ₹3,00,000", category: "newspapers" },
    { id: "media-tv-1", name: "Star Network Advertising", city: "Mumbai", focus: "Entertainment Channel", services: ["Ad spots", "Sponsored segments"], image: "https://images.pexels.com/photos/1181467/pexels-photo-1181467.jpeg", pricing: "from ₹10,00,000", category: "television" },
    { id: "media-cin-1", name: "PVR Cinemas Advertising", city: "New Delhi", focus: "Multiplex Advertising", services: ["Pre-show ads", "Lobby branding"], image: "https://images.pexels.com/photos/7991464/pexels-photo-7991464.jpeg", pricing: "from ₹4,00,000", category: "cinema" },
    { id: "media-out-1", name: "Times OOH", city: "Mumbai", focus: "Outdoor Advertising", services: ["Billboards", "Bus shelters"], image: "https://images.pexels.com/photos/2559941/pexels-photo-2559941.jpeg", pricing: "from ₹6,00,000", category: "outdoor" },
    { id: "media-dig-1", name: "BrightFrame Digital", city: "Bengaluru", focus: "Social Media Marketing", services: ["Instagram campaigns", "YouTube ads"], image: "https://images.pexels.com/photos/607812/pexels-photo-607812.jpeg", pricing: "from ₹50,000", category: "digital" },
];

const { width } = Dimensions.get("window");
const PADDING = 16;
const CARD_WIDTH = (width - PADDING * 3) / 2;

function CategoryGrid({ onSelect }: { onSelect: (id: string) => void }) {
    return (
        <ScrollView contentContainerStyle={styles.container}>
            <View style={styles.headerCentered}>
                <Text style={styles.title}>Media & Advertising</Text>
                <Text style={styles.subtitle}>Choose a media category to explore advertising partners and opportunities</Text>
            </View>
            <View style={styles.grid}>
                {MEDIA_CATEGORIES.map((cat) => (
                    <TouchableOpacity key={cat.id} style={styles.gridItem} onPress={() => onSelect(cat.id)}>
                        <View style={styles.iconCircle}>
                            <Ionicons name={cat.icon as any} size={28} color="#B45309" />
                        </View>
                        <Text style={styles.catLabel}>{cat.label}</Text>
                        <Text style={styles.catDesc} numberOfLines={2}>{cat.description}</Text>
                    </TouchableOpacity>
                ))}
            </View>
        </ScrollView>
    );
}

function CategoryProducts({ categoryId }: { categoryId: string }) {
    const navigation = useNavigation<any>();
    const category = MEDIA_CATEGORIES.find((c) => c.id === categoryId);
    const products = DUMMY_MEDIA_ROWS.filter((m) => m.category === categoryId);

    const [search, setSearch] = useState("");

    const filteredRows = useMemo(() => {
        const q = search.toLowerCase();
        return products.filter((m) => {
            if (q) {
                const hay = `${m.name} ${m.city} ${m.focus}`.toLowerCase();
                if (!hay.includes(q)) return false;
            }
            return true;
        });
    }, [search, products]);

    const renderItem = ({ item }: { item: any }) => (
        <TouchableOpacity style={styles.card} activeOpacity={0.8} onPress={() => navigation.navigate("MediaDetails", { id: item.id })}>
            <Image source={{ uri: item.image }} style={styles.cardImage} />
            <View style={styles.categoryBadge}><Text style={styles.categoryBadgeText}>{item.focus}</Text></View>
            <View style={styles.cardContent}>
                <Text numberOfLines={1} style={styles.cardTitle}>{item.name}</Text>
                <View style={styles.metaRow}>
                    <Ionicons name="location-outline" size={12} color="#6B7280" />
                    <Text numberOfLines={1} style={styles.metaText}>{item.city}</Text>
                </View>
                <Text style={styles.priceText}>{item.pricing}</Text>
            </View>
        </TouchableOpacity>
    );

    return (
        <View style={styles.flex1}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <Ionicons name="arrow-back" size={24} color="#B45309" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>{category?.label || "Media"} Partners</Text>
                <View style={{ width: 40 }} />
            </View>
            <View style={styles.searchContainer}>
                <Ionicons name="search" size={20} color="#9CA3AF" />
                <TextInput
                    placeholder={`Search ${category?.label} partners...`}
                    value={search} onChangeText={setSearch}
                    style={styles.searchInput}
                />
            </View>
            {filteredRows.length === 0 ? (
                <View style={styles.emptyState}>
                    <Ionicons name="search-outline" size={48} color="#D1D5DB" />
                    <Text style={styles.emptyTitle}>No partners found</Text>
                </View>
            ) : (
                <FlatList
                    data={filteredRows}
                    keyExtractor={(item) => item.id}
                    renderItem={renderItem}
                    numColumns={2}
                    contentContainerStyle={styles.listContainer}
                    columnWrapperStyle={styles.columnWrapper}
                    showsVerticalScrollIndicator={false}
                />
            )}
        </View>
    );
}

export default function Media() {
    const route = useRoute<any>();
    const navigation = useNavigation<any>();
    const category = route.params?.category;

    return (
        <SafeAreaView style={styles.flex1}>
            <StatusBar barStyle="dark-content" backgroundColor="#FFFBEB" />
            {!category ? (
                <View style={styles.flex1}>
                    <View style={styles.header}>
                        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                            <Ionicons name="arrow-back" size={24} color="#111827" />
                        </TouchableOpacity>
                        <Text style={[styles.headerTitle, { color: "#111827" }]}>Media Categories</Text>
                        <View style={{ width: 40 }} />
                    </View>
                    <CategoryGrid onSelect={(id) => {
                        if (id === "magazines") {
                            navigation.navigate("MagazineCategory");
                        } else {
                            navigation.navigate("Media", { category: id });
                        }
                    }} />
                </View>
            ) : (
                <CategoryProducts categoryId={category} />
            )}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    flex1: { flex: 1, backgroundColor: "#FFFBEB" },
    container: { padding: PADDING, paddingBottom: 40 },
    headerCentered: { alignItems: "center", marginBottom: 24, marginTop: 10 },
    title: { fontSize: 24, fontWeight: "800", color: "#111827", textAlign: "center" },
    subtitle: { fontSize: 13, color: "#6B7280", textAlign: "center", marginTop: 8, paddingHorizontal: 20 },
    grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between" },
    gridItem: { width: "48%", backgroundColor: "#fff", borderRadius: 16, padding: 16, marginBottom: PADDING, alignItems: "center", borderWidth: 2, borderColor: "#FDE68A", elevation: 2 },
    iconCircle: { width: 56, height: 56, borderRadius: 28, backgroundColor: "#FEF3C7", alignItems: "center", justifyContent: "center", marginBottom: 12 },
    catLabel: { fontSize: 16, fontWeight: "700", color: "#111827", marginBottom: 4 },
    catDesc: { fontSize: 12, color: "#6B7280", textAlign: "center" },
    header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingVertical: 12, backgroundColor: "#FFFBEB" },
    headerTitle: { fontSize: 18, fontWeight: "700", color: "#B45309" },
    backBtn: { padding: 4, marginLeft: -8 },
    searchContainer: { flexDirection: "row", alignItems: "center", backgroundColor: "#fff", marginHorizontal: 16, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1, borderColor: "#E5E7EB", marginBottom: 16, height: 44 },
    searchInput: { flex: 1, marginLeft: 8, fontSize: 14, color: "#111827" },
    listContainer: { paddingHorizontal: 16, paddingBottom: 40 },
    columnWrapper: { justifyContent: "space-between", marginBottom: 16 },
    card: { width: CARD_WIDTH, backgroundColor: "#fff", borderRadius: 12, overflow: "hidden", borderWidth: 1, borderColor: "#E5E7EB", elevation: 1 },
    cardImage: { width: "100%", height: 110, backgroundColor: "#eee" },
    categoryBadge: { position: "absolute", top: 8, left: 8, backgroundColor: "rgba(255,255,255,0.9)", paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
    categoryBadgeText: { fontSize: 10, fontWeight: "700", color: "#B45309" },
    cardContent: { padding: 10 },
    cardTitle: { fontSize: 14, fontWeight: "700", color: "#111827", marginBottom: 4 },
    metaRow: { flexDirection: "row", alignItems: "center", marginBottom: 6 },
    metaText: { fontSize: 12, color: "#6B7280", marginLeft: 4, flex: 1 },
    priceText: { fontSize: 13, fontWeight: "700", color: "#D97706" },
    emptyState: { flex: 1, justifyContent: "center", alignItems: "center" },
    emptyTitle: { fontSize: 16, fontWeight: "600", color: "#6B7280", marginTop: 12 },
});
