import { useCallback, useEffect, useMemo, useState } from "react";
import {
    ActivityIndicator,
    FlatList,
    Image,
    Pressable,
    RefreshControl,
    SafeAreaView,
    ScrollView,
    StyleSheet,
    Text,
    View
} from "react-native";
import { useRouter } from "expo-router";
import api from "../services/api";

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

const money = (value: number) =>
    new Intl.NumberFormat("en-IN", {
        maximumFractionDigits: 0
    }).format(value);

const imageOf = (product: IProduct) => {
    const media = product.media?.find(
        item =>
            item.resourceType !== "video" &&
            (item.url || item.secure_url || item.secureUrl)
    );

    return media?.url || media?.secure_url || media?.secureUrl || "";
};

const NewArrivalsScreen = () => {
    const router = useRouter();

    const [products, setProducts] = useState<IProduct[]>([]);
    const [selectedSizes, setSelectedSizes] = useState<Record<string, string>>({});
    const [addingProductId, setAddingProductId] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");
    const [wishlistIds, setWishlistIds] = useState<string[]>([]);
    const [wishlistBusy, setWishlistBusy] = useState<string | null>(null);
    const [wishlistError, setWishlistError] = useState("");
    const [cartFeedback, setCartFeedback] = useState<{
        productId: string;
        message: string;
        success: boolean;
    } | null>(null);

    const loadProducts = useCallback(async (signal?: AbortSignal) => {
        try {
            setLoading(true);
            setError("");

            const response = await api.get("/products/new-arrivals", {
                params: { limit: 12 },
                signal
            });

            const result = response.data?.data ?? response.data;

            if (result?.success === false) {
                throw new Error(
                    result.message || "Unable to load new arrivals."
                );
            }

            setProducts(result?.products ?? response.data?.products ?? []);
        } catch (err: any) {
            if (
                err?.name === "CanceledError" ||
                err?.name === "AbortError" ||
                err?.code === "ERR_CANCELED"
            ) {
                return;
            }

            setError(
                err?.response?.data?.message ||
                err?.message ||
                "Something went wrong."
            );
        } finally {
            if (!signal?.aborted) {
                setLoading(false);
                setRefreshing(false);
            }
        }
    }, []);

    const loadWishlist = useCallback(async () => {
        try {
            const response = await api.get("/wishlist/");
            const result = response.data?.data ?? response.data;
            const items =
                result?.items ??
                result?.wishlist ??
                response.data?.items ??
                response.data?.wishlist ??
                [];

            const ids = items
                .map((item: string | { productId?: string | { _id?: string }; _id?: string }) => {
                    if (typeof item === "string") return item;
                    if (typeof item.productId === "string") return item.productId;
                    if (item.productId && typeof item.productId === "object") {
                        return item.productId._id || "";
                    }
                    return item._id || "";
                })
                .filter(Boolean);

            setWishlistIds(ids);
        } catch {
            setWishlistIds([]);
        }
    }, []);

    useEffect(() => {
        const controller = new AbortController();
        loadProducts(controller.signal);
        return () => controller.abort();
    }, [loadProducts]);

    useEffect(() => {
        loadWishlist();
    }, [loadWishlist]);

    const toggleWishlist = async (productId: string) => {
        if (wishlistBusy) return;

        setWishlistBusy(productId);
        setWishlistError("");

        try {
            const response = await api.post("/wishlist/toggle", { productId });
            const result = response.data?.data ?? response.data;

            if (result?.success === false) {
                throw new Error(
                    result.message || "Unable to update wishlist."
                );
            }

            const isWishlisted =
                result?.isWishlisted ??
                response.data?.isWishlisted ??
                !wishlistIds.includes(productId);

            setWishlistIds(current =>
                isWishlisted
                    ? current.includes(productId)
                        ? current
                        : [...current, productId]
                    : current.filter(id => id !== productId)
            );
        } catch (err: any) {
            if (err?.response?.status === 401) {
                setWishlistError("Please log in to manage your wishlist.");
            } else {
                setWishlistError(
                    err?.response?.data?.message ||
                    err?.message ||
                    "Unable to update wishlist."
                );
            }
        } finally {
            setWishlistBusy(null);
        }
    };

    const handleAddToCart = async (product: IProduct) => {
        const size = selectedSizes[product._id];

        if (!size) {
            setCartFeedback({
                productId: product._id,
                message: "Please select a size first.",
                success: false
            });
            return;
        }

        try {
            setAddingProductId(product._id);
            setCartFeedback(null);

            const response = await api.post("/cart/add-to-cart", {
                productId: product._id,
                size,
                quantity: 1
            });

            const result = response.data?.data ?? response.data;

            if (result?.success === false) {
                throw new Error(
                    result.message || "Unable to add product to cart."
                );
            }

            setCartFeedback({
                productId: product._id,
                message: "Added to cart successfully.",
                success: true
            });
        } catch (err: any) {
            if (err?.response?.status === 401) {
                setCartFeedback({
                    productId: product._id,
                    message: "Please log in to add items to your cart.",
                    success: false
                });
                router.push("/login");
            } else {
                setCartFeedback({
                    productId: product._id,
                    message:
                        err?.response?.data?.message ||
                        err?.message ||
                        "Unable to add product to cart.",
                    success: false
                });
            }
        } finally {
            setAddingProductId(null);
        }
    };

    const visibleProducts = useMemo(
        () => products.filter(product => product),
        [products]
    );

    const onRefresh = () => {
        setRefreshing(true);
        loadProducts();
        loadWishlist();
    };

    const renderProduct = ({ item }: { item: IProduct }) => {
        const image = imageOf(item);
        const hasDiscount =
            item.originalPrice !== undefined &&
            item.originalPrice > item.price;
        const availableSizes = (item.sizes || []).filter(
            size => size.stock > 0
        );
        const isWishlisted = wishlistIds.includes(item._id);
        const isAdding = addingProductId === item._id;
        const feedback =
            cartFeedback?.productId === item._id ? cartFeedback : null;

        return (
            <View style={styles.productCard}>
                <Pressable
                    style={styles.imageWrap}
                    onPress={() => router.push(`/product/${item.slug}`)}
                >
                    {image ? (
                        <Image
                            source={{ uri: image }}
                            style={styles.productImage}
                            resizeMode="cover"
                        />
                    ) : (
                        <View style={styles.imageFallback}>
                            <Text style={styles.fallbackText}>A7 FASHION</Text>
                        </View>
                    )}

                    <View style={styles.newBadge}>
                        <Text style={styles.newBadgeText}>NEW</Text>
                    </View>
                </Pressable>

                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={
                        isWishlisted
                            ? "Remove from wishlist"
                            : "Add to wishlist"
                    }
                    accessibilityState={{
                        selected: isWishlisted,
                        disabled: wishlistBusy === item._id
                    }}
                    disabled={wishlistBusy === item._id}
                    onPress={() => toggleWishlist(item._id)}
                    style={[
                        styles.heartButton,
                        isWishlisted && styles.heartButtonActive
                    ]}
                >
                    {wishlistBusy === item._id ? (
                        <ActivityIndicator
                            size="small"
                            color={isWishlisted ? "#E11D48" : "#262626"}
                        />
                    ) : (
                        <Text
                            style={[
                                styles.heartIcon,
                                isWishlisted && styles.heartIconActive
                            ]}
                        >
                            {isWishlisted ? "♥" : "♡"}
                        </Text>
                    )}
                </Pressable>

                <View style={styles.productInfo}>
                    <Text style={styles.categoryText} numberOfLines={1}>
                        {typeof item.category === "object"
                            ? item.category?.name?.toUpperCase()
                            : "A7 COLLECTION"}
                    </Text>

                    <Pressable
                        onPress={() => router.push(`/product/${item.slug}`)}
                    >
                        <Text style={styles.productName} numberOfLines={2}>
                            {item.name}
                        </Text>
                    </Pressable>

                    <View style={styles.priceRow}>
                        <Text style={styles.price}>
                            ₹{money(item.price)}
                        </Text>
                        {hasDiscount && (
                            <Text style={styles.originalPrice}>
                                ₹{money(item.originalPrice as number)}
                            </Text>
                        )}
                    </View>

                    <View style={styles.sizeHeader}>
                        <Text style={styles.sizeLabel}>SELECT SIZE</Text>
                        <Text style={styles.availableText}>
                            {availableSizes.length} AVAILABLE
                        </Text>
                    </View>

                    {availableSizes.length ? (
                        <ScrollView
                            horizontal
                            showsHorizontalScrollIndicator={false}
                            contentContainerStyle={styles.sizeOptions}
                        >
                            {availableSizes.map(size => {
                                const selected =
                                    selectedSizes[item._id] === size.size;

                                return (
                                    <Pressable
                                        key={size.size}
                                        onPress={() => {
                                            setSelectedSizes(current => ({
                                                ...current,
                                                [item._id]: size.size
                                            }));
                                            setCartFeedback(null);
                                        }}
                                        style={[
                                            styles.sizeButton,
                                            selected && styles.sizeButtonActive
                                        ]}
                                    >
                                        <Text
                                            style={[
                                                styles.sizeButtonText,
                                                selected &&
                                                    styles.sizeButtonTextActive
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
                        onPress={() => handleAddToCart(item)}
                        disabled={isAdding || !availableSizes.length}
                        style={[
                            styles.cartButton,
                            (isAdding || !availableSizes.length) &&
                                styles.cartButtonDisabled
                        ]}
                    >
                        {isAdding ? (
                            <ActivityIndicator color="#FFFFFF" size="small" />
                        ) : (
                            <Text style={styles.cartButtonText}>
                                ADD TO CART
                            </Text>
                        )}
                    </Pressable>

                    <View style={styles.feedbackWrap}>
                        {feedback && (
                            <Text
                                style={[
                                    styles.feedbackText,
                                    feedback.success
                                        ? styles.successText
                                        : styles.errorText
                                ]}
                            >
                                {feedback.message}
                            </Text>
                        )}
                    </View>
                </View>
            </View>
        );
    };

    return (
        <SafeAreaView style={styles.safeArea}>
            <FlatList
                data={visibleProducts}
                keyExtractor={item => item._id}
                renderItem={renderProduct}
                numColumns={2}
                columnWrapperStyle={styles.productRow}
                contentContainerStyle={styles.listContent}
                showsVerticalScrollIndicator={false}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={onRefresh}
                        tintColor="#171717"
                    />
                }
                ListHeaderComponent={
                    <View style={styles.header}>
                        <Text style={styles.eyebrow}>JUST LANDED</Text>
                        <View style={styles.headingRow}>
                            <Text style={styles.heading}>Latest Pieces</Text>
                            <Text style={styles.countText}>
                                {loading
                                    ? "LOADING"
                                    : `${products.length} PRODUCTS`}
                            </Text>
                        </View>
                        {!!wishlistError && (
                            <Text style={styles.wishlistError}>
                                {wishlistError}
                            </Text>
                        )}
                    </View>
                }
                ListEmptyComponent={
                    loading ? (
                        <View style={styles.stateWrap}>
                            <ActivityIndicator size="large" color="#171717" />
                            <Text style={styles.stateText}>
                                Loading latest pieces...
                            </Text>
                        </View>
                    ) : error ? (
                        <View style={styles.stateWrap}>
                            <Text style={styles.errorTitle}>
                                Unable to load products
                            </Text>
                            <Text style={styles.stateText}>{error}</Text>
                            <Pressable
                                onPress={() => loadProducts()}
                                style={styles.retryButton}
                            >
                                <Text style={styles.retryText}>TRY AGAIN</Text>
                            </Pressable>
                        </View>
                    ) : (
                        <View style={styles.stateWrap}>
                            <Text style={styles.emptyTitle}>
                                Nothing new just yet.
                            </Text>
                            <Text style={styles.stateText}>
                                Check back soon for our latest arrivals.
                            </Text>
                            <Pressable
                                onPress={() => router.push("/shop")}
                                style={styles.retryButton}
                            >
                                <Text style={styles.retryText}>
                                    EXPLORE COLLECTION
                                </Text>
                            </Pressable>
                        </View>
                    )
                }
            />
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
        backgroundColor: "#FFFFFF"
    },
    listContent: {
        paddingHorizontal: 16,
        paddingTop: 18,
        paddingBottom: 40
    },
    header: {
        marginTop: 18,
        marginBottom: 22,
        borderBottomWidth: 1,
        borderBottomColor: "#E5E5E5",
        paddingBottom: 17
    },
    eyebrow: {
        color: "#A3A3A3",
        fontSize: 9,
        fontWeight: "700",
        letterSpacing: 3
    },
    headingRow: {
        marginTop: 8,
        flexDirection: "row",
        alignItems: "flex-end",
        justifyContent: "space-between"
    },
    heading: {
        color: "#171717",
        fontSize: 27,
        fontWeight: "500",
        letterSpacing: -0.7
    },
    countText: {
        color: "#A3A3A3",
        fontSize: 9,
        letterSpacing: 1.2,
        paddingBottom: 5
    },
    wishlistError: {
        color: "#DC2626",
        fontSize: 11,
        marginTop: 12
    },
    productRow: {
        justifyContent: "space-between",
        gap: 12,
        marginBottom: 25
    },
    productCard: {
        width: "48.2%",
        minWidth: 0
    },
    imageWrap: {
        width: "100%",
        aspectRatio: 3 / 4,
        backgroundColor: "#F1F0EC",
        overflow: "hidden",
        position: "relative"
    },
    productImage: {
        width: "100%",
        height: "100%"
    },
    imageFallback: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center"
    },
    fallbackText: {
        color: "#A3A3A3",
        fontSize: 10,
        letterSpacing: 2
    },
    newBadge: {
        position: "absolute",
        left: 9,
        top: 9,
        backgroundColor: "#171717",
        paddingHorizontal: 9,
        paddingVertical: 7
    },
    newBadgeText: {
        color: "#FFFFFF",
        fontSize: 8,
        fontWeight: "700",
        letterSpacing: 1.3
    },
    heartButton: {
        position: "absolute",
        right: 9,
        top: 9,
        width: 39,
        height: 39,
        borderRadius: 20,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "rgba(255,255,255,0.97)",
        borderWidth: 1,
        borderColor: "rgba(23,23,23,0.06)",
        elevation: 4,
        shadowColor: "#000000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.13,
        shadowRadius: 5
    },
    heartButtonActive: {
        backgroundColor: "#FFF1F2",
        borderColor: "#FECDD3"
    },
    heartIcon: {
        color: "#262626",
        fontSize: 25,
        lineHeight: 29,
        includeFontPadding: false
    },
    heartIconActive: {
        color: "#E11D48"
    },
    productInfo: {
        paddingTop: 12
    },
    categoryText: {
        color: "#A3A3A3",
        fontSize: 8,
        fontWeight: "700",
        letterSpacing: 1.4
    },
    productName: {
        color: "#171717",
        fontSize: 12,
        fontWeight: "500",
        lineHeight: 17,
        marginTop: 6,
        minHeight: 34
    },
    priceRow: {
        flexDirection: "row",
        alignItems: "center",
        flexWrap: "wrap",
        gap: 7,
        marginTop: 7
    },
    price: {
        color: "#171717",
        fontSize: 13,
        fontWeight: "700"
    },
    originalPrice: {
        color: "#A3A3A3",
        fontSize: 11,
        textDecorationLine: "line-through"
    },
    sizeHeader: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        marginTop: 15,
        marginBottom: 8
    },
    sizeLabel: {
        color: "#525252",
        fontSize: 8,
        fontWeight: "700",
        letterSpacing: 1
    },
    availableText: {
        color: "#A3A3A3",
        fontSize: 7,
        letterSpacing: 0.5
    },
    sizeOptions: {
        gap: 6,
        paddingBottom: 2
    },
    sizeButton: {
        minWidth: 31,
        height: 31,
        paddingHorizontal: 7,
        borderWidth: 1,
        borderColor: "#E5E5E5",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#FFFFFF"
    },
    sizeButtonActive: {
        backgroundColor: "#171717",
        borderColor: "#171717"
    },
    sizeButtonText: {
        color: "#404040",
        fontSize: 9,
        fontWeight: "600"
    },
    sizeButtonTextActive: {
        color: "#FFFFFF"
    },
    outOfStock: {
        height: 31,
        justifyContent: "center",
        borderWidth: 1,
        borderColor: "#E5E5E5",
        paddingHorizontal: 9,
        backgroundColor: "#F5F5F5"
    },
    outOfStockText: {
        color: "#A3A3A3",
        fontSize: 8,
        letterSpacing: 1
    },
    cartButton: {
        height: 42,
        marginTop: 9,
        backgroundColor: "#171717",
        alignItems: "center",
        justifyContent: "center"
    },
    cartButtonDisabled: {
        backgroundColor: "#D4D4D4"
    },
    cartButtonText: {
        color: "#FFFFFF",
        fontSize: 9,
        fontWeight: "700",
        letterSpacing: 1.2
    },
    feedbackWrap: {
        minHeight: 27,
        paddingTop: 7
    },
    feedbackText: {
        fontSize: 9,
        lineHeight: 13
    },
    successText: {
        color: "#15803D"
    },
    errorText: {
        color: "#DC2626"
    },
    stateWrap: {
        minHeight: 330,
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: 20
    },
    stateText: {
        color: "#737373",
        fontSize: 12,
        textAlign: "center",
        lineHeight: 19,
        marginTop: 9
    },
    errorTitle: {
        color: "#DC2626",
        fontSize: 17,
        fontWeight: "600"
    },
    emptyTitle: {
        color: "#171717",
        fontSize: 23,
        fontWeight: "500"
    },
    retryButton: {
        borderWidth: 1,
        borderColor: "#171717",
        paddingHorizontal: 20,
        paddingVertical: 13,
        marginTop: 22
    },
    retryText: {
        color: "#171717",
        fontSize: 9,
        fontWeight: "700",
        letterSpacing: 1.1
    }
});

export default NewArrivalsScreen;
