import { useCallback, useEffect, useState } from "react";
import {
    ActivityIndicator,
    FlatList,
    Image,
    Modal,
    Pressable,
    RefreshControl,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    View
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import axios from "axios";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

interface IProductMedia {
    url?: string;
    secure_url?: string;
    secureUrl?: string;
    resourceType?: string;
}

interface IProductSize {
    size: string;
    stock: number;
}

interface IProduct {
    _id: string;
    name: string;
    slug: string;
    price: number;
    originalPrice?: number;
    category: { name: string } | string;
    media: IProductMedia[];
    sizes: IProductSize[];
    createdAt?: string;
}

interface IFeedback {
    title: string;
    message: string;
    success: boolean;
}

const getImage = (product: IProduct) => {
    const media = product.media?.find(
        (item) =>
            item.resourceType !== "video" &&
            (item.url || item.secure_url || item.secureUrl)
    );

    return media?.url || media?.secure_url || media?.secureUrl || "";
};

const formatPrice = (price: number) =>
    new Intl.NumberFormat("en-IN", {
        maximumFractionDigits: 0
    }).format(price);

const NewArrivals = () => {
    const router = useRouter();
    const { accessToken, isAuthenticated } = useAuth();

    const [products, setProducts] = useState<IProduct[]>([]);
    const [selectedSizes, setSelectedSizes] = useState<Record<string, string>>({});
    const [addingProductId, setAddingProductId] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");
    const [retryKey, setRetryKey] = useState(0);
    const [feedback, setFeedback] = useState<IFeedback | null>(null);

    const loadProducts = useCallback(async (isRefresh = false) => {
        try {
            if (isRefresh) {
                setRefreshing(true);
            } else {
                setLoading(true);
            }

            setError("");

            const response = await api.get("/products/new-arrivals", {
                params: { limit: 12 }
            });

            if (!response.data?.success) {
                throw new Error(
                    response.data?.message || "Unable to load new arrivals."
                );
            }

            setProducts(response.data.products || []);
        } catch (err) {
            setError(
                axios.isAxiosError(err)
                    ? err.response?.data?.message || err.message
                    : err instanceof Error
                        ? err.message
                        : "Something went wrong."
            );
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        void loadProducts();
    }, [loadProducts, retryKey]);

    const handleAddToCart = async (product: IProduct) => {
        const size = selectedSizes[product._id];

        if (!size) {
            setFeedback({
                title: "Select a Size",
                message: "Please select your preferred size first.",
                success: false
            });
            return;
        }

        if (!isAuthenticated || !accessToken) {
            router.push("/login");
            return;
        }

        try {
            setAddingProductId(product._id);

            const response = await api.post(
                "/cart/add-to-cart",
                {
                    productId: product._id,
                    size,
                    quantity: 1
                },
                {
                    headers: {
                        Authorization: `Bearer ${accessToken}`
                    }
                }
            );

            if (!response.data?.success) {
                throw new Error(
                    response.data?.message || "Unable to add product to cart."
                );
            }

            setFeedback({
                title: "Added to Bag",
                message: `${product.name} has been added to your cart successfully.`,
                success: true
            });
        } catch (err) {
            if (
                axios.isAxiosError(err) &&
                err.response?.status === 401
            ) {
                router.push("/login");
                return;
            }

            setFeedback({
                title: "Unable to Add",
                message: axios.isAxiosError(err)
                    ? err.response?.data?.message || err.message
                    : err instanceof Error
                        ? err.message
                        : "Something went wrong.",
                success: false
            });
        } finally {
            setAddingProductId(null);
        }
    };

    const renderProduct = ({ item }: { item: IProduct }) => {
        const image = getImage(item);

        const availableSizes = (item.sizes || []).filter(
            (size) => size.stock > 0
        );

        const hasDiscount =
            item.originalPrice !== undefined &&
            item.originalPrice > item.price;

        const discount = hasDiscount
            ? Math.round(
                ((item.originalPrice! - item.price) /
                    item.originalPrice!) *
                100
            )
            : 0;

        const isAdding = addingProductId === item._id;

        const category =
            typeof item.category === "object"
                ? item.category?.name
                : "A7 COLLECTION";

        return (
            <View style={styles.productCard}>
                <Pressable
                    style={styles.imageContainer}
                    onPress={() =>
                        router.push(`/product/${item.slug}`)
                    }
                >
                    {image ? (
                        <Image
                            source={{ uri: image }}
                            style={styles.productImage}
                            resizeMode="cover"
                        />
                    ) : (
                        <View style={styles.imagePlaceholder}>
                            <Ionicons
                                name="image-outline"
                                size={32}
                                color="#999"
                            />
                            <Text style={styles.placeholderText}>
                                A7 FASHION
                            </Text>
                        </View>
                    )}

                    <View style={styles.newBadge}>
                        <Text style={styles.newBadgeText}>NEW</Text>
                    </View>

                    {discount > 0 && (
                        <View style={styles.discountBadge}>
                            <Text style={styles.discountText}>
                                {discount}% OFF
                            </Text>
                        </View>
                    )}

                    <Pressable
                        style={styles.openProductButton}
                        onPress={() =>
                            router.push(`/product/${item.slug}`)
                        }
                    >
                        <Ionicons
                            name="arrow-up-outline"
                            size={17}
                            color="#171717"
                        />
                    </Pressable>
                </Pressable>

                <View style={styles.productInfo}>
                    <Text style={styles.categoryText} numberOfLines={1}>
                        {category?.toUpperCase() || "A7 COLLECTION"}
                    </Text>

                    <Pressable
                        onPress={() =>
                            router.push(`/product/${item.slug}`)
                        }
                    >
                        <Text style={styles.productName} numberOfLines={2}>
                            {item.name}
                        </Text>
                    </Pressable>

                    <View style={styles.priceRow}>
                        <Text style={styles.price}>
                            ₹{formatPrice(item.price)}
                        </Text>

                        {hasDiscount && (
                            <Text style={styles.originalPrice}>
                                ₹{formatPrice(item.originalPrice!)}
                            </Text>
                        )}
                    </View>

                    <View style={styles.sizeHeader}>
                        <Text style={styles.sizeLabel}>
                            SELECT SIZE
                        </Text>
                        <Text style={styles.availableText}>
                            {availableSizes.length} AVAILABLE
                        </Text>
                    </View>

                    {availableSizes.length > 0 ? (
                        <ScrollView
                            horizontal
                            showsHorizontalScrollIndicator={false}
                            contentContainerStyle={styles.sizeList}
                        >
                            {availableSizes.map((size) => {
                                const selected =
                                    selectedSizes[item._id] === size.size;

                                return (
                                    <Pressable
                                        key={size.size}
                                        onPress={() =>
                                            setSelectedSizes((previous) => ({
                                                ...previous,
                                                [item._id]: size.size
                                            }))
                                        }
                                        style={[
                                            styles.sizeButton,
                                            selected && styles.selectedSize
                                        ]}
                                    >
                                        <Text
                                            style={[
                                                styles.sizeButtonText,
                                                selected &&
                                                    styles.selectedSizeText
                                            ]}
                                        >
                                            {size.size}
                                        </Text>
                                    </Pressable>
                                );
                            })}
                        </ScrollView>
                    ) : (
                        <View style={styles.outOfStock}>
                            <Text style={styles.outOfStockText}>
                                OUT OF STOCK
                            </Text>
                        </View>
                    )}

                    <Pressable
                        style={[
                            styles.addButton,
                            (isAdding || !availableSizes.length) &&
                                styles.disabledButton
                        ]}
                        disabled={isAdding || !availableSizes.length}
                        onPress={() => void handleAddToCart(item)}
                    >
                        {isAdding ? (
                            <ActivityIndicator color="#FFFFFF" size="small" />
                        ) : (
                            <>
                                <Ionicons
                                    name="bag-outline"
                                    size={16}
                                    color="#FFFFFF"
                                />
                                <Text style={styles.addButtonText}>
                                    ADD TO BAG
                                </Text>
                            </>
                        )}
                    </Pressable>
                </View>
            </View>
        );
    };

    return (
        <SafeAreaView style={styles.container} edges={["top"]}>
            <StatusBar
                barStyle="dark-content"
            />

            <FlatList
                data={error ? [] : products}
                renderItem={renderProduct}
                keyExtractor={(item) => item._id}
                numColumns={2}
                columnWrapperStyle={styles.productRow}
                contentContainerStyle={styles.listContent}
                showsVerticalScrollIndicator={false}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={() => void loadProducts(true)}
                        tintColor="#171717"
                    />
                }
                ListHeaderComponent={
                    <View>
                        <View style={styles.hero}>
                            <View style={styles.heroCircleOne} />
                            <View style={styles.heroCircleTwo} />

                            <Text style={styles.heroEyebrow}>
                                A7 / THE LATEST COLLECTION
                            </Text>

                            <Text style={styles.heroTitle}>
                                New{"\n"}Arrivals
                            </Text>

                            <Text style={styles.heroDescription}>
                                Discover the latest additions to our
                                collection. Fresh styles, considered
                                details, and everyday pieces made
                                to stand out.
                            </Text>

                            <View style={styles.heroFooter}>
                                <View style={styles.heroLine} />
                                <Text style={styles.heroFooterText}>
                                    DISCOVER WHAT'S NEW
                                </Text>
                            </View>
                        </View>

                        <View style={styles.sectionHeader}>
                            <View>
                                <Text style={styles.sectionEyebrow}>
                                    JUST LANDED
                                </Text>
                                <Text style={styles.sectionTitle}>
                                    Latest Pieces
                                </Text>
                            </View>

                            <Text style={styles.productCount}>
                                {loading
                                    ? "LOADING"
                                    : `${products.length} PRODUCTS`}
                            </Text>
                        </View>

                        {error ? (
                            <View style={styles.stateContainer}>
                                <Ionicons
                                    name="cloud-offline-outline"
                                    size={38}
                                    color="#999"
                                />
                                <Text style={styles.errorText}>
                                    {error}
                                </Text>
                                <Pressable
                                    style={styles.retryButton}
                                    onPress={() =>
                                        setRetryKey((value) => value + 1)
                                    }
                                >
                                    <Text style={styles.retryText}>
                                        TRY AGAIN
                                    </Text>
                                </Pressable>
                            </View>
                        ) : loading ? (
                            <View style={styles.loadingContainer}>
                                <ActivityIndicator
                                    size="large"
                                    color="#171717"
                                />
                                <Text style={styles.loadingText}>
                                    DISCOVERING NEW ARRIVALS
                                </Text>
                            </View>
                        ) : null}
                    </View>
                }
                ListEmptyComponent={
                    !loading && !error ? (
                        <View style={styles.stateContainer}>
                            <Ionicons
                                name="bag-outline"
                                size={42}
                                color="#999"
                            />
                            <Text style={styles.emptyTitle}>
                                Nothing new just yet.
                            </Text>
                            <Text style={styles.emptyDescription}>
                                Check back soon for our latest arrivals.
                            </Text>
                            <Pressable
                                style={styles.retryButton}
                                onPress={() => router.push("/shop")}
                            >
                                <Text style={styles.retryText}>
                                    EXPLORE COLLECTION
                                </Text>
                            </Pressable>
                        </View>
                    ) : undefined
                }
                ListFooterComponent={
                    products.length > 0 ? (
                        <View style={styles.footer}>
                            <Text style={styles.footerText}>
                                YOU'VE SEEN THE LATEST
                            </Text>
                            <View style={styles.footerLine} />
                            <Text style={styles.footerSubtext}>
                                A7 FASHION
                            </Text>
                        </View>
                    ) : undefined
                }
            />

            <Modal
                visible={!!feedback}
                transparent
                animationType="fade"
                statusBarTranslucent
                onRequestClose={() => setFeedback(null)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalCard}>
                        <View
                            style={[
                                styles.modalIcon,
                                feedback?.success
                                    ? styles.successIcon
                                    : styles.errorIcon
                            ]}
                        >
                            <Ionicons
                                name={
                                    feedback?.success
                                        ? "checkmark"
                                        : "close"
                                }
                                size={28}
                                color="#FFFFFF"
                            />
                        </View>

                        <Text style={styles.modalTitle}>
                            {feedback?.title}
                        </Text>

                        <Text style={styles.modalMessage}>
                            {feedback?.message}
                        </Text>

                        <Pressable
                            style={styles.modalButton}
                            onPress={() => setFeedback(null)}
                        >
                            <Text style={styles.modalButtonText}>
                                CONTINUE
                            </Text>
                        </Pressable>
                    </View>
                </View>
            </Modal>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#FFFFFF"
    },
    listContent: {
        paddingHorizontal: 16,
        paddingTop: 12,
        paddingBottom: 40
    },
    hero: {
        backgroundColor: "#171717",
        paddingHorizontal: 24,
        paddingVertical: 38,
        minHeight: 310,
        overflow: "hidden",
        position: "relative",
        justifyContent: "center"
    },
    heroCircleOne: {
        position: "absolute",
        width: 240,
        height: 240,
        borderRadius: 120,
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.10)",
        right: -105,
        top: -105
    },
    heroCircleTwo: {
        position: "absolute",
        width: 185,
        height: 185,
        borderRadius: 100,
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.10)",
        right: -65,
        top: -70
    },
    heroEyebrow: {
        color: "#C5A878",
        fontSize: 9,
        fontWeight: "700",
        letterSpacing: 3
    },
    heroTitle: {
        color: "#FFFFFF",
        fontSize: 46,
        fontFamily: "serif",
        lineHeight: 54,
        marginTop: 22
    },
    heroDescription: {
        color: "#A3A3A3",
        fontSize: 12,
        lineHeight: 22,
        marginTop: 15,
        maxWidth: 280
    },
    heroFooter: {
        flexDirection: "row",
        alignItems: "center",
        marginTop: 25,
        gap: 12
    },
    heroLine: {
        height: 1,
        width: 34,
        backgroundColor: "#C5A878"
    },
    heroFooterText: {
        color: "#D4D4D4",
        fontSize: 9,
        letterSpacing: 2
    },
    sectionHeader: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "flex-end",
        borderBottomWidth: 1,
        borderBottomColor: "#E5E5E5",
        paddingBottom: 17,
        marginTop: 35,
        marginBottom: 22
    },
    sectionEyebrow: {
        color: "#999999",
        fontSize: 9,
        fontWeight: "700",
        letterSpacing: 2.5
    },
    sectionTitle: {
        color: "#171717",
        fontSize: 27,
        fontFamily: "serif",
        marginTop: 7
    },
    productCount: {
        color: "#999999",
        fontSize: 8,
        letterSpacing: 1.2,
        marginBottom: 5
    },
    productRow: {
        justifyContent: "space-between",
        gap: 12,
        marginBottom: 27
    },
    productCard: {
        width: "48.2%",
        minWidth: 0
    },
    imageContainer: {
        width: "100%",
        aspectRatio: 0.75,
        backgroundColor: "#F1F0EC",
        overflow: "hidden",
        position: "relative"
    },
    productImage: {
        width: "100%",
        height: "100%"
    },
    imagePlaceholder: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        gap: 8
    },
    placeholderText: {
        color: "#999999",
        fontSize: 9,
        letterSpacing: 2
    },
    newBadge: {
        position: "absolute",
        top: 9,
        left: 9,
        backgroundColor: "#171717",
        paddingHorizontal: 10,
        paddingVertical: 7
    },
    newBadgeText: {
        color: "#FFFFFF",
        fontSize: 8,
        fontWeight: "700",
        letterSpacing: 1.5
    },
    discountBadge: {
        position: "absolute",
        top: 9,
        right: 9,
        backgroundColor: "#C5A878",
        paddingHorizontal: 7,
        paddingVertical: 6
    },
    discountText: {
        color: "#171717",
        fontSize: 8,
        fontWeight: "700"
    },
    openProductButton: {
        position: "absolute",
        bottom: 9,
        right: 9,
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: "#FFFFFF",
        alignItems: "center",
        justifyContent: "center"
    },
    productInfo: {
        paddingTop: 12
    },
    categoryText: {
        color: "#999999",
        fontSize: 8,
        fontWeight: "700",
        letterSpacing: 1.3
    },
    productName: {
        color: "#171717",
        fontSize: 12,
        fontWeight: "600",
        marginTop: 7,
        minHeight: 34,
        lineHeight: 17
    },
    priceRow: {
        flexDirection: "row",
        alignItems: "center",
        flexWrap: "wrap",
        gap: 7,
        marginTop: 8
    },
    price: {
        color: "#171717",
        fontSize: 13,
        fontWeight: "700"
    },
    originalPrice: {
        color: "#999999",
        fontSize: 11,
        textDecorationLine: "line-through"
    },
    sizeHeader: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        marginTop: 17,
        marginBottom: 9
    },
    sizeLabel: {
        color: "#555555",
        fontSize: 8,
        fontWeight: "700",
        letterSpacing: 1
    },
    availableText: {
        color: "#999999",
        fontSize: 7,
        letterSpacing: 0.5
    },
    sizeList: {
        flexDirection: "row",
        gap: 6,
        paddingBottom: 3
    },
    sizeButton: {
        minWidth: 32,
        height: 32,
        borderWidth: 1,
        borderColor: "#E5E5E5",
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: 7
    },
    selectedSize: {
        backgroundColor: "#171717",
        borderColor: "#171717"
    },
    sizeButtonText: {
        color: "#555555",
        fontSize: 9,
        fontWeight: "600"
    },
    selectedSizeText: {
        color: "#FFFFFF"
    },
    outOfStock: {
        height: 32,
        justifyContent: "center"
    },
    outOfStockText: {
        color: "#B91C1C",
        fontSize: 9,
        fontWeight: "700",
        letterSpacing: 1
    },
    addButton: {
        height: 42,
        backgroundColor: "#171717",
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        marginTop: 10
    },
    disabledButton: {
        backgroundColor: "#A3A3A3"
    },
    addButtonText: {
        color: "#FFFFFF",
        fontSize: 8,
        fontWeight: "700",
        letterSpacing: 1.2
    },
    loadingContainer: {
        minHeight: 240,
        alignItems: "center",
        justifyContent: "center",
        gap: 15
    },
    loadingText: {
        color: "#999999",
        fontSize: 9,
        letterSpacing: 2
    },
    stateContainer: {
        minHeight: 250,
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: 20,
        gap: 12
    },
    errorText: {
        color: "#B91C1C",
        fontSize: 12,
        textAlign: "center",
        lineHeight: 19
    },
    emptyTitle: {
        color: "#171717",
        fontSize: 23,
        fontFamily: "serif",
        marginTop: 8
    },
    emptyDescription: {
        color: "#777777",
        fontSize: 12,
        textAlign: "center"
    },
    retryButton: {
        backgroundColor: "#171717",
        paddingHorizontal: 25,
        paddingVertical: 14,
        marginTop: 10
    },
    retryText: {
        color: "#FFFFFF",
        fontSize: 9,
        fontWeight: "700",
        letterSpacing: 1.5
    },
    footer: {
        alignItems: "center",
        paddingTop: 35,
        paddingBottom: 15
    },
    footerText: {
        color: "#777777",
        fontSize: 9,
        fontWeight: "700",
        letterSpacing: 2
    },
    footerLine: {
        width: 35,
        height: 1,
        backgroundColor: "#C5A878",
        marginTop: 13
    },
    footerSubtext: {
        color: "#AAAAAA",
        fontSize: 8,
        letterSpacing: 3,
        marginTop: 12
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: "rgba(0,0,0,0.55)",
        justifyContent: "center",
        alignItems: "center",
        padding: 25
    },
    modalCard: {
        width: "100%",
        maxWidth: 340,
        backgroundColor: "#FFFFFF",
        padding: 28,
        alignItems: "center"
    },
    modalIcon: {
        width: 55,
        height: 55,
        borderRadius: 28,
        alignItems: "center",
        justifyContent: "center",
        marginBottom: 18
    },
    successIcon: {
        backgroundColor: "#171717"
    },
    errorIcon: {
        backgroundColor: "#B91C1C"
    },
    modalTitle: {
        color: "#171717",
        fontSize: 22,
        fontFamily: "serif",
        textAlign: "center"
    },
    modalMessage: {
        color: "#777777",
        fontSize: 12,
        lineHeight: 20,
        textAlign: "center",
        marginTop: 12
    },
    modalButton: {
        width: "100%",
        backgroundColor: "#171717",
        paddingVertical: 15,
        alignItems: "center",
        marginTop: 25
    },
    modalButtonText: {
        color: "#FFFFFF",
        fontSize: 9,
        fontWeight: "700",
        letterSpacing: 1.5
    }
});

export default NewArrivals;