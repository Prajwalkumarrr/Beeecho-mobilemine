import React, { useState, useRef, useEffect } from "react";
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, SafeAreaView, Dimensions, StatusBar, Image, Animated, Easing, Platform, ActivityIndicator } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation, useRoute } from "@react-navigation/native";
import axios from "axios";
import { API_BASE } from "../config";

const { width } = Dimensions.get("window");

function FaqItem({ q, a }: { q: string, a: string }) {
    const [open, setOpen] = useState(false);
    return (
        <TouchableOpacity activeOpacity={0.7} onPress={() => setOpen(!open)} style={styles.faqItem}>
            <View style={styles.faqHeader}>
                <Text style={styles.faqQ}>{q}</Text>
                <Ionicons name={open ? "chevron-up" : "chevron-down"} size={18} color="#F6B100" />
            </View>
            {open && <Text style={styles.faqA}>{a}</Text>}
        </TouchableOpacity>
    );
}

export default function MagazineDetails() {
    const route = useRoute<any>();
    const navigation = useNavigation<any>();
    const id = route.params?.id; // which is the slug
    
    const [mag, setMag] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);

    useEffect(() => {
        if (!id) {
            setLoading(false);
            setError(true);
            return;
        }

        axios.get(`${API_BASE}/magazines/${id}`)
            .then(res => {
                setMag(res.data);
                setLoading(false);
            })
            .catch(err => {
                console.error("Fetch mag error", err);
                setError(true);
                setLoading(false);
            });
    }, [id]);

    // Animations
    const scrollY = useRef(new Animated.Value(0)).current;

    if (loading) {
        return (
            <SafeAreaView style={styles.centerCont}>
                <ActivityIndicator size="large" color="#F6B100" />
            </SafeAreaView>
        );
    }

    if (!mag || error) {
        return (
            <SafeAreaView style={styles.centerCont}>
                <Text style={styles.notFoundText}>Magazine Not Found</Text>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.primaryBtn}>
                    <Text style={styles.primaryBtnText}>Go Back</Text>
                </TouchableOpacity>
            </SafeAreaView>
        );
    }

    const imageScale = scrollY.interpolate({
        inputRange: [-100, 0, 100],
        outputRange: [1.3, 1, 1],
        extrapolate: 'clamp',
    });

    const headerOpacity = scrollY.interpolate({
        inputRange: [0, 150],
        outputRange: [1, 0],
        extrapolate: 'clamp',
    });

    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: "#fff", paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0 }}>
            <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

            <View style={styles.absoluteHeader}>
                <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
                    <Ionicons name="arrow-back" size={20} color="#111827" />
                </TouchableOpacity>
            </View>

            <Animated.ScrollView
                showsVerticalScrollIndicator={false}
                onScroll={Animated.event(
                    [{ nativeEvent: { contentOffset: { y: scrollY } } }],
                    { useNativeDriver: true }
                )}
                scrollEventThrottle={16}
            >
                {/* Header Image Parallax */}
                <Animated.View style={[styles.imageContainer, { transform: [{ scale: imageScale }], opacity: headerOpacity }]}>
                    <View style={styles.imageOverlay} />
                    <Image source={{ uri: mag.coverImageUrl || "https://images.pexels.com/photos/1005324/literature-book-open-pages-1005324.jpeg" }} style={styles.image} />
                </Animated.View>

                <View style={styles.content}>
                    <View style={styles.dragHandle} />

                    <Text style={styles.title}>Advertising in {mag.name}</Text>
                    {mag.category && (
                        <View style={styles.categoryBadge}><Text style={styles.categoryBadgeText}>{mag.category.toUpperCase()}</Text></View>
                    )}

                    <View style={styles.statsRow}>
                        <View style={styles.statBox}>
                            <View style={styles.iconCircle}><Ionicons name="bar-chart" size={16} color="#D97706" /></View>
                            <View>
                                <Text style={styles.statLabel}>CIRCULATION</Text>
                                <Text style={styles.statNum}>{mag.circulation || "—"}</Text>
                            </View>
                        </View>
                        <View style={styles.vDivider} />
                        <View style={styles.statBox}>
                            <View style={styles.iconCircle}><Ionicons name="time" size={16} color="#D97706" /></View>
                            <View>
                                <Text style={styles.statLabel}>FREQUENCY</Text>
                                <Text style={styles.statNum}>{mag.frequency || "—"}</Text>
                            </View>
                        </View>
                    </View>

                    {mag.description ? (
                        <>
                            <Text style={styles.sectionTitle}>About {mag.name}</Text>
                            <Text style={styles.descText}>{mag.description}</Text>
                        </>
                    ) : null}

                    {mag.options && mag.options.length > 0 && (
                        <>
                            <Text style={styles.sectionTitle}>Premium Ad Placements</Text>
                            <View style={styles.optionsGrid}>
                                {mag.options.map((opt: any, i: number) => (
                                    <View key={i} style={styles.optionCard}>
                                        <Text style={styles.optionType}>{opt.type}</Text>
                                        <View style={{ marginTop: "auto" }}>
                                            <Text style={styles.optionLabel}>STARTING AT</Text>
                                            <Text style={styles.optionPrice}>₹ {opt.basePrice?.toLocaleString("en-IN") || "—"}</Text>
                                            <TouchableOpacity style={styles.addToBagBtn}>
                                                <Text style={styles.addToBagText}>Request Quote</Text>
                                            </TouchableOpacity>
                                        </View>
                                    </View>
                                ))}
                            </View>
                        </>
                    )}

                    <View style={styles.infoBlock}>
                        <Text style={styles.infoTitle}>Advertising Cost Model</Text>
                        <Text style={styles.infoDesc}>Costs may vary depending on the chosen placement like Cover Page, Full Page, etc. Our models for {mag.name} are tailored to maximize your ROI. Add requirements to your bag for discounted quotes.</Text>

                        <View style={styles.divider} />

                        <Text style={styles.infoTitle}>Why Advertise In {mag.name}?</Text>
                        <View style={styles.bullets}>
                            <View style={styles.bulletRow}>
                                <Ionicons name="color-palette" size={16} color="#F6B100" style={styles.bulletIcon} />
                                <Text style={styles.bulletItem}><Text style={{ fontWeight: '700', color: '#111827' }}>High Impact:</Text> Full-page print ads are rich and immersive.</Text>
                            </View>
                            <View style={styles.bulletRow}>
                                <Ionicons name="magnet" size={16} color="#F6B100" style={styles.bulletIcon} />
                                <Text style={styles.bulletItem}><Text style={{ fontWeight: '700', color: '#111827' }}>Targeted Audience:</Text> Engages a deeply invested readership.</Text>
                            </View>
                            <View style={styles.bulletRow}>
                                <Ionicons name="repeat" size={16} color="#F6B100" style={styles.bulletIcon} />
                                <Text style={styles.bulletItem}><Text style={{ fontWeight: '700', color: '#111827' }}>Longevity:</Text> High shelf life guarantees repeated exposure.</Text>
                            </View>
                        </View>
                    </View>

                    {mag.faqs && mag.faqs.length > 0 && (
                        <>
                            <Text style={styles.sectionTitle}>Frequently Asked Questions</Text>
                            <View style={styles.faqBlock}>
                                {mag.faqs.map((faq: any, i: number) => (
                                    <FaqItem key={i} q={faq.question} a={faq.answer} />
                                ))}
                            </View>
                        </>
                    )}

                </View>
            </Animated.ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    centerCont: { flex: 1, backgroundColor: "#FFFBEB", alignItems: "center", justifyContent: "center", padding: 20 },
    notFoundText: { fontSize: 18, fontWeight: "700", marginBottom: 16, color: "#111827" },
    primaryBtn: { backgroundColor: "#F6B100", padding: 12, borderRadius: 8 },
    primaryBtnText: { color: "#111827", fontWeight: "700", fontSize: 14 },

    absoluteHeader: { position: 'absolute', top: Platform.OS === 'android' ? StatusBar.currentHeight! + 10 : 40, left: 16, zIndex: 100 },
    backBtn: { backgroundColor: "rgba(255,255,255,0.9)", padding: 8, borderRadius: 20, shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.2, shadowRadius: 4, elevation: 3 },

    imageContainer: { width: "100%", height: 300, position: "relative" },
    image: { width: "100%", height: "100%", resizeMode: "cover" },
    imageOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.15)", zIndex: 10 },

    content: { padding: 20, paddingTop: 16, backgroundColor: "#FAFAFA", borderTopLeftRadius: 24, borderTopRightRadius: 24, marginTop: -24, minHeight: 600, shadowColor: "#000", shadowOffset: { width: 0, height: -8 }, shadowOpacity: 0.1, shadowRadius: 10, elevation: 8 },
    dragHandle: { width: 36, height: 4, backgroundColor: "#D1D5DB", borderRadius: 10, alignSelf: "center", marginBottom: 16 },

    title: { fontSize: 24, fontWeight: "800", color: "#111827", marginBottom: 10 },
    categoryBadge: { alignSelf: "flex-start", backgroundColor: "#FEF3C7", paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, marginBottom: 24 },
    categoryBadgeText: { fontSize: 11, fontWeight: "800", color: "#B45309", letterSpacing: 0.5 },

    statsRow: { flexDirection: "row", justifyContent: "space-between", backgroundColor: "#fff", padding: 16, borderRadius: 16, borderWidth: 1, borderColor: "#FDE68A", marginBottom: 32, shadowColor: "#FDE68A", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 10, elevation: 3 },
    statBox: { flexDirection: "row", alignItems: "center", flex: 1 },
    iconCircle: { width: 36, height: 36, borderRadius: 18, backgroundColor: "#FFFBEB", alignItems: "center", justifyContent: "center", marginRight: 10 },
    statNum: { fontSize: 15, fontWeight: "800", color: "#111827", marginTop: 2 },
    statLabel: { fontSize: 9, fontWeight: "800", color: "#6B7280", letterSpacing: 0.5 },
    vDivider: { width: 1, height: "100%", backgroundColor: "#F3F4F6", marginHorizontal: 12 },

    sectionTitle: { fontSize: 18, fontWeight: "800", color: "#111827", marginBottom: 12, marginTop: 8 },
    descText: { fontSize: 14, color: "#4B5563", lineHeight: 22, marginBottom: 24, fontWeight: "500" },

    optionsGrid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", marginBottom: 24 },
    optionCard: { width: (width - 40 - 12) / 2, backgroundColor: "#fff", padding: 16, borderRadius: 16, borderWidth: 1, borderColor: "#E5E7EB", marginBottom: 12, elevation: 1, shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 6 },
    optionType: { fontSize: 14, fontWeight: "800", color: "#111827", marginBottom: 16 },
    optionLabel: { fontSize: 9, fontWeight: "800", color: "#9CA3AF", letterSpacing: 0.5, marginBottom: 4 },
    optionPrice: { fontSize: 15, fontWeight: "800", color: "#111827", marginBottom: 12 },
    addToBagBtn: { backgroundColor: "#111827", padding: 10, borderRadius: 10, alignItems: "center" },
    addToBagText: { color: "#F6B100", fontWeight: "700", fontSize: 11 },

    infoBlock: { backgroundColor: "#fff", padding: 20, borderRadius: 20, borderWidth: 1, borderColor: "#E5E7EB", marginBottom: 32, shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 6, elevation: 1 },
    infoTitle: { fontSize: 16, fontWeight: "800", color: "#111827", marginBottom: 10 },
    infoDesc: { fontSize: 13, color: "#4B5563", lineHeight: 20, marginBottom: 16, fontWeight: "500" },
    divider: { height: 1, backgroundColor: "#F3F4F6", marginVertical: 16 },
    bullets: { marginTop: 8 },
    bulletRow: { flexDirection: "row", alignItems: "flex-start", marginBottom: 12 },
    bulletIcon: { marginRight: 10, marginTop: 2 },
    bulletItem: { fontSize: 13, color: "#4B5563", lineHeight: 20, flex: 1 },

    faqBlock: { backgroundColor: "#fff", borderRadius: 20, borderWidth: 1, borderColor: "#E5E7EB", marginBottom: 40, overflow: 'hidden' },
    faqItem: { borderBottomWidth: 1, borderBottomColor: "#F3F4F6", padding: 16, backgroundColor: "#fff" },
    faqHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
    faqQ: { flex: 1, fontSize: 14, fontWeight: "700", color: "#111827", paddingRight: 12 },
    faqA: { fontSize: 13, color: "#4B5563", lineHeight: 20, marginTop: 12, fontWeight: "500" },

});
