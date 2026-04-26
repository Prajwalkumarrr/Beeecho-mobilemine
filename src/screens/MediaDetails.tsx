import React from "react";
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, SafeAreaView, Image, Linking, StatusBar } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation, useRoute } from "@react-navigation/native";
import { theme } from "../theme";

const DUMMY_MEDIA_ROWS = [
    { id: "media-mag-1", name: "India Today Group", city: "New Delhi", focus: "Print Advertising", services: ["Full-page ads", "Sponsored features"], image: "https://images.pexels.com/photos/6335/man-coffee-cup-pen.jpg", pricing: "from ₹2,50,000", description: "Top level magazine advertising company.", contact: "+91 98765 43210", website: "indiatoday.in" },
    { id: "media-mag-2", name: "Vogue India Media", city: "Mumbai", focus: "Fashion & Lifestyle", services: ["Cover inserts", "Ad placements"], image: "https://images.pexels.com/photos/1005324/literature-book-open-pages-1005324.jpeg", pricing: "from ₹5,00,000", description: "Leading fashion magazine.", contact: "+91 98765 43211", website: "vogue.in" },
];

export default function MediaDetails() {
    const route = useRoute<any>();
    const navigation = useNavigation<any>();
    const id = route.params?.id;

    // Find dummy or fallback
    const media = DUMMY_MEDIA_ROWS.find((m) => m.id === id) || DUMMY_MEDIA_ROWS[0];

    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: "#fff" }}>
            <StatusBar barStyle="dark-content" />
            <ScrollView showsVerticalScrollIndicator={false}>
                <View style={styles.imageContainer}>
                    <Image source={{ uri: media.image }} style={styles.image} />
                    <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
                        <Ionicons name="arrow-back" size={24} color="#111827" />
                    </TouchableOpacity>
                </View>

                <View style={styles.content}>
                    <Text style={styles.title}>{media.name}</Text>

                    <View style={styles.statsRow}>
                        <View style={styles.statBox}>
                            <Text style={styles.statLabel}>FOCUS AREA</Text>
                            <Text style={styles.statValue}>{media.focus}</Text>
                        </View>
                        <View style={styles.statBox}>
                            <Text style={styles.statLabel}>LOCATION</Text>
                            <Text style={styles.statValue}>{media.city}</Text>
                        </View>
                        <View style={styles.statBox}>
                            <Text style={styles.statLabel}>PRICING</Text>
                            <Text style={[styles.statValue, { color: theme.colors.primary }]}>{media.pricing}</Text>
                        </View>
                    </View>

                    <View style={styles.sectionCard}>
                        <Text style={styles.descText}>{media.description}</Text>
                    </View>

                    <Text style={styles.sectionTitle}>Services</Text>
                    <View style={styles.servicesRow}>
                        {media.services.map((s, i) => (
                            <View key={i} style={styles.serviceChip}>
                                <Text style={styles.serviceChipText}>{s}</Text>
                            </View>
                        ))}
                    </View>

                    <View style={styles.contactCard}>
                        <View style={styles.contactItem}>
                            <Text style={styles.statLabel}>CONTACT</Text>
                            <TouchableOpacity onPress={() => Linking.openURL(`tel:${media.contact}`)}>
                                <Text style={styles.linkText}>{media.contact}</Text>
                            </TouchableOpacity>
                        </View>
                        <View style={styles.contactItem}>
                            <Text style={styles.statLabel}>WEBSITE</Text>
                            <TouchableOpacity onPress={() => Linking.openURL(`https://${media.website}`)}>
                                <Text style={styles.linkText}>{media.website}</Text>
                            </TouchableOpacity>
                        </View>
                    </View>

                    <View style={styles.actionRow}>
                        <TouchableOpacity style={styles.primaryBtn}><Text style={styles.primaryBtnText}>Inquire Now</Text></TouchableOpacity>
                        <TouchableOpacity style={styles.secondaryBtn}><Text style={styles.secondaryBtnText}>Save</Text></TouchableOpacity>
                    </View>
                </View>
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    imageContainer: { width: "100%", height: 300, position: "relative" },
    image: { width: "100%", height: "100%", resizeMode: "cover" },
    backBtn: { position: "absolute", top: 40, left: 16, backgroundColor: "rgba(255,255,255,0.8)", padding: 8, borderRadius: 20 },
    content: { padding: 20, paddingTop: 24, paddingBottom: 60, backgroundColor: "#fff", borderTopLeftRadius: 24, borderTopRightRadius: 24, marginTop: -20 },
    title: { fontSize: 26, fontWeight: "800", color: "#111827", marginBottom: 16 },
    statsRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 20 },
    statBox: { flex: 1 },
    statLabel: { fontSize: 10, fontWeight: "700", color: "#6B7280", letterSpacing: 0.5 },
    statValue: { fontSize: 15, fontWeight: "700", color: "#111827", marginTop: 4 },
    sectionCard: { backgroundColor: "#FFFBEB", padding: 16, borderRadius: 12, borderWidth: 1, borderColor: "#E5E7EB", marginBottom: 20 },
    descText: { fontSize: 14, color: "#374151", lineHeight: 22 },
    sectionTitle: { fontSize: 18, fontWeight: "700", color: "#111827", marginBottom: 12 },
    servicesRow: { flexDirection: "row", flexWrap: "wrap", marginBottom: 20 },
    serviceChip: { backgroundColor: theme.colors.primary, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, marginRight: 8, marginBottom: 8 },
    serviceChipText: { fontSize: 12, fontWeight: "700", color: "#111827" },
    contactCard: { backgroundColor: "#F9FAFB", padding: 16, borderRadius: 12, borderWidth: 1, borderColor: "#E5E7EB", marginBottom: 24 },
    contactItem: { marginVertical: 6 },
    linkText: { fontSize: 15, fontWeight: "700", color: theme.colors.primary, marginTop: 4 },
    actionRow: { flexDirection: "row", gap: 12, marginTop: 10 },
    primaryBtn: { flex: 1, backgroundColor: theme.colors.primary, padding: 14, borderRadius: 12, alignItems: "center" },
    primaryBtnText: { color: "#111827", fontSize: 15, fontWeight: "700" },
    secondaryBtn: { flex: 1, backgroundColor: "#F9FAFB", borderWidth: 1, borderColor: "#E5E7EB", padding: 14, borderRadius: 12, alignItems: "center" },
    secondaryBtnText: { color: "#111827", fontSize: 15, fontWeight: "700" },
});
