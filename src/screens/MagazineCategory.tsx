import React, { useState, useEffect, useMemo, useRef, useCallback } from "react";
import {
    View, Text, TouchableOpacity, ScrollView, StyleSheet,
    Dimensions, StatusBar, TextInput, Image,
    Animated, Easing, Platform, ActivityIndicator
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import axios from "axios";
import { API_BASE } from "../config";

const { width } = Dimensions.get("window");

type Magazine = {
    id: string;
    slug: string;
    name: string;
    category: string | null;
    readership: string | null;
    circulation: string | null;
    frequency: string | null;
    minSpend: number | null;
    coverImageUrl?: string | null;
};

type PricingRow = { id: string; option: string; rates: string };
type Insight = { id: string; title: string; amount: string; desc: string };
type Faq = { id: string; question: string; answer: string };

function FaqItem({ q, a }: { q: string; a: string }) {
    const [open, setOpen] = useState(false);
    return (
        <View style={styles.faqItem}>
            <TouchableOpacity
                style={styles.faqHeader}
                onPress={() => setOpen(!open)}
                activeOpacity={0.7}
            >
                <Text style={styles.faqQuestion}>{q}</Text>
                <Ionicons name={open ? "chevron-up" : "chevron-down"} size={20} color="#B45309" />
            </TouchableOpacity>
            {open && (
                <Text style={styles.faqAnswer}>{a}</Text>
            )}
        </View>
    );
}

export default function MagazineCategory() {
    const navigation = useNavigation<any>();

    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const [magazines, setMagazines] = useState<Magazine[]>([]);
    const [pricing, setPricing] = useState<PricingRow[]>([]);
    const [insights, setInsights] = useState<Insight[]>([]);
    const [faqs, setFaqs] = useState<Faq[]>([]);

    // Animations
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const slideAnim = useRef(new Animated.Value(20)).current;

    const fetchMagazines = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const res = await axios.get(`${API_BASE}/magazines`, {
                params: {
                    take: 100,
                    search: search || undefined,
                },
            });

            const list: Magazine[] = res.data?.data ?? [];
            setMagazines(list);

            if (list.length > 0) {
                const slug = list[0].slug;
                const d = await axios.get(`${API_BASE}/magazines/${slug}`);

                setPricing(d.data?.pricingRows ?? []);
                setInsights(d.data?.insights ?? []);
                setFaqs((d.data?.faqs ?? []).map((f: any) => ({
                    id: f.id ?? `${Math.random()}`,
                    question: f.question,
                    answer: f.answer,
                })));
            } else {
                setPricing([]);
                setInsights([]);
                setFaqs([]);
            }
        } catch (e: any) {
            setError(e?.response?.data?.error || e?.message || "Failed to load magazines");
        } finally {
            setLoading(false);
        }
    }, [search]);

    useEffect(() => {
        Animated.parallel([
            Animated.timing(fadeAnim, {
                toValue: 1,
                duration: 500,
                useNativeDriver: true,
                easing: Easing.out(Easing.ease)
            }),
            Animated.timing(slideAnim, {
                toValue: 0,
                duration: 500,
                useNativeDriver: true,
                easing: Easing.out(Easing.ease)
            })
        ]).start();

        fetchMagazines();
    }, []);

    const filteredMags = useMemo(() => {
        if (!search) return magazines;
        const s = search.toLowerCase();
        return magazines.filter((m) => {
            const n = (m.name || "").toLowerCase();
            const c = (m.category || "").toLowerCase();
            return n.includes(s) || c.includes(s);
        });
    }, [magazines, search]);

    const formatMinSpend = (minSpend: number | null) => {
        if (!minSpend) return "—";
        return `₹ ${minSpend.toLocaleString("en-IN")}`;
    };

    return (
        <SafeAreaView style={styles.flex1}>
            <StatusBar barStyle="dark-content" backgroundColor="#FFFBEB" />
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <Ionicons name="arrow-back" size={24} color="#D97706" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Magazines</Text>
                <View style={{ width: 40 }} />
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
                <Animated.View style={[styles.heroBanner, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
                    <Text style={styles.heroTitle}>Magazine Advertising</Text>
                    <Text style={styles.heroSub}>Reach premium audiences through India's top magazines.</Text>
                </Animated.View>

                <Animated.View style={[styles.searchContainer, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
                    <Ionicons name="search" size={18} color="#9CA3AF" />
                    <TextInput
                        placeholder="Search publications..."
                        value={search}
                        onChangeText={setSearch}
                        onSubmitEditing={fetchMagazines}
                        style={styles.searchInput}
                    />
                </Animated.View>

                {error && (
                    <View style={styles.errorContainer}>
                        <Text style={styles.errorText}>{error}</Text>
                    </View>
                )}

                <Animated.Text style={[styles.sectionTitle, { opacity: fadeAnim }]}>Featured Magazines</Animated.Text>

                {loading ? (
                    <ActivityIndicator size="large" color="#D97706" style={{ marginVertical: 30 }} />
                ) : (
                    <View style={{ gap: 14 }}>
                        {filteredMags.length === 0 && (
                            <Text style={{ textAlign: "center", color: "#92400e", marginVertical: 20 }}>No magazines found.</Text>
                        )}
                        {filteredMags.map((mag, index) => (
                            <Animated.View
                                key={mag.id}
                                style={{
                                    opacity: fadeAnim,
                                    transform: [{ translateY: slideAnim }]
                                }}
                            >
                                <TouchableOpacity
                                    style={styles.card}
                                    activeOpacity={0.9}
                                    onPress={() => navigation.navigate("MagazineDetails", { id: mag.slug })}
                                >
                                    <Image
                                        source={{ uri: mag.coverImageUrl || "https://images.pexels.com/photos/1005324/literature-book-open-pages-1005324.jpeg" }}
                                        style={styles.cardImage}
                                    />
                                    <View style={styles.cardContent}>
                                        <Text style={styles.cardTitle}>{mag.name}</Text>
                                        <View style={styles.row}>
                                            <Ionicons name="book-outline" size={13} color="#D97706" style={{ marginRight: 4, marginTop: 1 }} />
                                            <Text style={styles.cardSubText}>{mag.category || "General"} • </Text>
                                            <Ionicons name="people-outline" size={13} color="#D97706" style={{ marginRight: 4, marginTop: 1 }} />
                                            <Text style={styles.cardSubText}>{mag.readership || "—"} Readers</Text>
                                        </View>
                                        <Text style={styles.circulationInfo}>
                                            Circulation: {mag.circulation ?? "—"} • Freq: {mag.frequency ?? "—"}
                                        </Text>
                                        <View style={styles.cardFooter}>
                                            <Text style={styles.price}>Min Spend: {formatMinSpend(mag.minSpend)}</Text>
                                            <View style={styles.exploreBtn}>
                                                <Text style={styles.exploreText}>Explore</Text>
                                                <Ionicons name="arrow-forward" size={12} color="#fff" />
                                            </View>
                                        </View>
                                    </View>
                                </TouchableOpacity>
                            </Animated.View>
                        ))}
                    </View>
                )}

                {/* Additional Dynamic Data Elements */}

                {!loading && pricing.length > 0 && (
                    <Animated.View style={[styles.infoSection, { opacity: fadeAnim, marginTop: 32 }]}>
                        <Text style={styles.sectionHeading}>Magazine Advertising Cost</Text>
                        <View style={styles.tableContainer}>
                            <View style={[styles.tableRow, styles.tableHeader]}>
                                <Text style={[styles.tableCell, styles.tableHeaderText, { flex: 2, paddingLeft: 12 }]}>Ad Option</Text>
                                <Text style={[styles.tableCell, styles.tableHeaderText, { flex: 1 }]}>Rates</Text>
                            </View>
                            {pricing.map((row, i) => (
                                <View key={row.id || i} style={[styles.tableRow, i === pricing.length - 1 && { borderBottomWidth: 0 }]}>
                                    <Text style={[styles.tableCell, { flex: 2, fontWeight: "600", color: "#111827", paddingLeft: 12 }]}>{row.option}</Text>
                                    <Text style={[styles.tableCell, { flex: 1, color: "#4B5563" }]}>{row.rates}</Text>
                                </View>
                            ))}
                        </View>
                    </Animated.View>
                )}

                {!loading && insights.length > 0 && (
                    <Animated.View style={[styles.infoSection, { opacity: fadeAnim, marginTop: 40 }]}>
                        <Text style={styles.sectionHeading}>Top Medias Highest Ad Spend</Text>
                        <View style={{ gap: 16 }}>
                            {insights.map(top => (
                                <View key={top.id} style={styles.insightCard}>
                                    <Text style={styles.insightAmount}>{top.amount}</Text>
                                    <Text style={styles.insightTitle}>{top.title}</Text>
                                    <Text style={styles.insightDesc}>{top.desc}</Text>
                                </View>
                            ))}
                        </View>
                    </Animated.View>
                )}

                {!loading && faqs.length > 0 && (
                    <Animated.View style={[styles.infoSection, { opacity: fadeAnim, marginTop: 40, paddingBottom: 40 }]}>
                        <Text style={[styles.sectionHeading, { textAlign: 'center' }]}>Frequently Asked Questions</Text>
                        <View style={styles.faqContainer}>
                            {faqs.map(faq => (
                                <FaqItem key={faq.id} q={faq.question} a={faq.answer} />
                            ))}
                        </View>
                    </Animated.View>
                )}
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    flex1: {
        flex: 1,
        backgroundColor: "#FFFBEB"
    },
    header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingVertical: 10, backgroundColor: "#FFFBEB" },
    backBtn: { padding: 4, marginLeft: -8 },
    headerTitle: { fontSize: 16, fontWeight: "700", color: "#B45309" },
    scrollContent: { padding: 16, paddingBottom: 40 },
    heroBanner: {
        backgroundColor: "#F6B100",
        borderRadius: 16,
        padding: 24,
        marginBottom: 20,
        alignItems: "center",
        shadowColor: "#F6B100",
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.2,
        shadowRadius: 10,
        elevation: 6,
    },
    heroTitle: { fontSize: 24, fontWeight: "800", color: "#111827", marginBottom: 8, textAlign: "center", letterSpacing: -0.5 },
    heroSub: { fontSize: 14, color: "#111827", textAlign: "center", opacity: 0.85, fontWeight: "500", lineHeight: 20 },
    searchContainer: {
        flexDirection: "row", alignItems: "center", backgroundColor: "#fff",
        paddingHorizontal: 14, borderRadius: 12, borderWidth: 1, borderColor: "#FDE68A",
        marginBottom: 20, height: 48,
        shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 6, elevation: 2
    },
    searchInput: { flex: 1, marginLeft: 10, fontSize: 15, color: "#111827", fontWeight: "500" },
    errorContainer: { padding: 14, backgroundColor: "#fff", borderWidth: 1, borderColor: "#ef4444", borderRadius: 14, marginBottom: 16 },
    errorText: { color: "#b91c1c", fontSize: 14, fontWeight: "500", textAlign: "center" },
    sectionTitle: { fontSize: 18, fontWeight: "800", color: "#111827", marginBottom: 16 },
    card: {
        backgroundColor: "#fff", borderRadius: 16, overflow: "hidden",
        borderWidth: 1, borderColor: "#FDE68A", elevation: 3,
        shadowColor: "#000", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.06, shadowRadius: 8,
    },
    cardImage: { width: "100%", height: 160, resizeMode: "cover" },
    cardContent: { padding: 16 },
    cardTitle: { fontSize: 18, fontWeight: "800", color: "#111827", marginBottom: 6 },
    row: { flexDirection: "row", marginBottom: 8, alignItems: "center" },
    cardSubText: { fontSize: 13, color: "#6B7280", fontWeight: "600", marginRight: 8 },
    circulationInfo: { fontSize: 12, color: "#9CA3AF", marginBottom: 12, fontWeight: "500" },
    cardFooter: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", borderTopWidth: 1, borderTopColor: "#F3F4F6", paddingTop: 14 },
    price: { fontSize: 15, fontWeight: "700", color: "#D97706" },
    exploreBtn: { flexDirection: "row", backgroundColor: "#111827", paddingHorizontal: 14, paddingVertical: 8, borderRadius: 16, alignItems: "center", gap: 4 },
    exploreText: { color: "#fff", fontSize: 12, fontWeight: "700" },
    infoSection: { marginTop: 32 },
    sectionHeading: { fontSize: 22, fontWeight: "800", color: "#111827", marginBottom: 16 },
    tableContainer: { backgroundColor: "#fff", borderRadius: 16, borderWidth: 1, borderColor: "#FDE68A", overflow: "hidden", shadowColor: "#FBBF24", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 20, elevation: 4 },
    tableRow: { flexDirection: "row", borderBottomWidth: 1, borderBottomColor: "#FEF3C7", paddingVertical: 14, alignItems: "center" },
    tableHeader: { backgroundColor: "#FEF3C7" },
    tableHeaderText: { fontWeight: "700", color: "#B45309" },
    tableCell: { fontSize: 14, paddingHorizontal: 8 },
    insightCard: { backgroundColor: "#FFFDF0", padding: 20, borderRadius: 16, borderWidth: 2, borderColor: "#FDE68A" },
    insightAmount: { fontSize: 22, fontWeight: "800", color: "#D97706", marginBottom: 6 },
    insightTitle: { fontSize: 16, fontWeight: "700", color: "#111827", marginBottom: 6 },
    insightDesc: { fontSize: 13, color: "#4B5563", lineHeight: 20 },
    faqContainer: { backgroundColor: "#fff", borderRadius: 16, padding: 20, borderWidth: 1, borderColor: "#FDE68A" },
    faqItem: { borderBottomWidth: 1, borderBottomColor: "#FDE68A", paddingVertical: 14 },
    faqHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
    faqQuestion: { fontSize: 15, fontWeight: "600", color: "#B45309", flex: 1, marginRight: 10 },
    faqAnswer: { marginTop: 10, fontSize: 13, color: "#4B5563", lineHeight: 20 }
});
