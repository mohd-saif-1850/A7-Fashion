import { useCallback, useEffect, useState } from "react";
import {
    ActivityIndicator,
    FlatList,
    Image,
    Pressable,
    RefreshControl,
    SafeAreaView,
    StyleSheet,
    Text,
    View
} from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

interface IProductMedia {
    url?: string;
    secure_url?: string;
    secureUrl?: string;
    resourceType?: string;
}

interface IProduct {
    _id: string;
    name: string;
    slug: string;
    price: number;
    originalPrice?: number;
    media: IProductMedia[];
}

interface IWishlistApiItem {
    productId: string | { _id?: string };
    name: string;
    slug: string;
    images?: IProductMedia[];
    price: number;
    originalPrice?: number;
    sizes?: { size: string; stock: number }[];
}

const getImage = (product: IProduct) => {
    const media = product.media?.find(
        item =>
            item.resourceType !== "video" &&
            (item.url || item.secure_url || item.secureUrl)
    );

    return media?.url || media?.secure_url || media?.secureUrl || "";
};

const formatPrice = (price: number) =>
    new Intl.NumberFormat("en-IN", {
        maximumFractionDigits: 0
    }).format(price || 0);

const normalizeWishlistItem = (
    item: IWishlistApiItem
): IProduct | null => {
    const productId =
        typeof item.productId === "string"
            ? item.productId
            : item.productId?._id;

    if (!productId || !item.slug) return null;

    return {
        _id: productId,
        name: item.name || "Product",
        slug: item.slug,
        price: Number(item.price) || 0,
        originalPrice:
            item.originalPrice === undefined
                ? undefined
                : Number(item.originalPrice),
        media: Array.isArray(item.images) ? item.images : []
    };
};

const getErrorMessage = (err: any) => {
    if (err?.response?.status === 401) {
        return "Please log in to view your wishlist.";
    }

    if (err?.response?.data?.message) {
        return err.response.data.message;
    }

    if (err?.code === "ERR_NETWORK" || err?.message === "Network Error") {
        return "Cannot connect to the server. Check your API base URL and make sure your backend is running.";
    }

    return err?.message || "Unable to load your wishlist.";
};

export default function WishlistScreen() {
    const router = useRouter();
    const { accessToken, isLoading: authLoading } = useAuth();

    const [products, setProducts] = useState<IProduct[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");
    const [removingId, setRemovingId] = useState<string | null>(null);

    const loadWishlist = useCallback(async (showLoader = true) => {
        if (authLoading) return;

        if (!accessToken) {
            setProducts([]);
            setError("Please log in to view your wishlist.");
            setLoading(false);
            setRefreshing(false);
            return;
        }

        try {
            if (showLoader) setLoading(true);
            setError("");

            const response = await api.get("/wishlist", {
                headers: {
                    Authorization: `Bearer ${accessToken}`
                }
            });
            const payload = response.data?.data ?? response.data;
            const entries: IWishlistApiItem[] = Array.isArray(payload?.items)
                ? payload.items
                : [];

            const normalized = entries
                .map(normalizeWishlistItem)
                .filter((product): product is IProduct => product !== null);

            setProducts(normalized);
        } catch (err: any) {
            setError(getErrorMessage(err));
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [accessToken, authLoading]);

    useFocusEffect(
        useCallback(() => {
            void loadWishlist();
        }, [loadWishlist])
    );

    const removeFromWishlist = async (productId: string) => {
        if (removingId) return;

        if (!accessToken) {
            setError("Please log in to manage your wishlist.");
            return;
        }

        try {
            setRemovingId(productId);
            setError("");

            const response = await api.post(
                "/wishlist/remove",
                { productId },
                {
                    headers: {
                        Authorization: `Bearer ${accessToken}`
                    }
                }
            );

            if (response.data?.success === false) {
                throw new Error(
                    response.data.message || "Unable to remove this item."
                );
            }

            setProducts(current =>
                current.filter(product => product._id !== productId)
            );
        } catch (err: any) {
            setError(getErrorMessage(err));
        } finally {
            setRemovingId(null);
        }
    };

    const onRefresh = () => {
        setRefreshing(true);
        void loadWishlist(false);
    };

    const renderProduct = ({ item }: { item: IProduct }) => {
        const image = getImage(item);
        const isRemoving = removingId === item._id;
        const hasDiscount =
            item.originalPrice !== undefined &&
            item.originalPrice > item.price;

        return (
            <View style={styles.productCard}>
                <Pressable
                    style={styles.imageContainer}
                    onPress={() => router.push(`/product/${item.slug}`)}
                >
                    {image ? (
                        <Image
                            source={{ uri: image }}
                            style={styles.productImage}
                            resizeMode="cover"
                        />
                    ) : (
                        <View style={styles.imagePlaceholder}>
                            <Text style={styles.placeholderText}>A7 FASHION</Text>
                        </View>
                    )}
                </Pressable>

                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Remove ${item.name} from wishlist`}
                    accessibilityState={{ disabled: isRemoving }}
                    disabled={isRemoving}
                    onPress={() => void removeFromWishlist(item._id)}
                    style={styles.heartButton}
                >
                    {isRemoving ? (
                        <ActivityIndicator size="small" color="#E11D48" />
                    ) : (
                        <Ionicons name="heart" size={21} color="#E11D48" />
                    )}
                </Pressable>

                <Pressable onPress={() => router.push(`/product/${item.slug}`)}>
                    <Text style={styles.productName} numberOfLines={2}>
                        {item.name}
                    </Text>

                    <View style={styles.priceRow}>
                        <Text style={styles.price}>₹{formatPrice(item.price)}</Text>
                        {hasDiscount && (
                            <Text style={styles.originalPrice}>
                                ₹{formatPrice(item.originalPrice as number)}
                            </Text>
                        )}
                    </View>
                </Pressable>

                <Pressable
                    onPress={() => router.push(`/product/${item.slug}`)}
                    style={styles.viewButton}
                >
                    <Text style={styles.viewButtonText}>VIEW PRODUCT</Text>
                    <Ionicons
                        name="arrow-up-outline"
                        size={14}
                        color="#171717"
                    />
                </Pressable>
            </View>
        );
    };

    return (
        <SafeAreaView style={styles.safeArea}>
            <FlatList
                data={products}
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
                        <Pressable
                            onPress={() => router.push("/shop")}
                            style={styles.continueShopping}
                        >
                            <Ionicons
                                name="arrow-back"
                                size={15}
                                color="#737373"
                            />
                            <Text style={styles.continueText}>
                                CONTINUE SHOPPING
                            </Text>
                        </Pressable>

                        <View style={styles.headingRow}>
                            <View style={styles.headingContent}>
                                <Text style={styles.heading}>My Wishlist</Text>
                                <Text style={styles.subtitle}>
                                    {loading
                                        ? "Loading saved pieces..."
                                        : `${products.length} saved ${
                                              products.length === 1
                                                  ? "piece"
                                                  : "pieces"
                                          }`}
                                </Text>
                            </View>

                            <View style={styles.headerHeart}>
                                <Ionicons
                                    name="heart-outline"
                                    size={22}
                                    color="#171717"
                                />
                            </View>
                        </View>
                    </View>
                }
                ListEmptyComponent={
                    loading ? (
                        <View style={styles.stateContainer}>
                            <ActivityIndicator size="large" color="#171717" />
                            <Text style={styles.stateText}>
                                Loading your wishlist...
                            </Text>
                        </View>
                    ) : error ? (
                        <View style={styles.stateContainer}>
                            <Ionicons
                                name="alert-circle-outline"
                                size={38}
                                color="#C45B50"
                            />
                            <Text style={styles.stateTitle}>
                                Unable to load wishlist
                            </Text>
                            <Text style={styles.stateText}>{error}</Text>
                            {error.toLowerCase().includes("log in") && (
                                <Pressable
                                    onPress={() => router.push("/login")}
                                    style={styles.primaryButton}
                                >
                                    <Text style={styles.primaryButtonText}>
                                        LOG IN
                                    </Text>
                                </Pressable>
                            )}
                            <Pressable
                                onPress={() => void loadWishlist()}
                                style={styles.retryButton}
                            >
                                <Ionicons
                                    name="refresh"
                                    size={15}
                                    color="#171717"
                                />
                                <Text style={styles.retryText}>RETRY</Text>
                            </Pressable>
                        </View>
                    ) : (
                        <View style={styles.stateContainer}>
                            <View style={styles.emptyHeart}>
                                <Ionicons
                                    name="heart-outline"
                                    size={28}
                                    color="#737373"
                                />
                            </View>
                            <Text style={styles.emptyTitle}>
                                Your wishlist is empty
                            </Text>
                            <Text style={styles.emptyDescription}>
                                Save the pieces you love and they will be
                                waiting here for you.
                            </Text>
                            <Pressable
                                onPress={() => router.push("/shop")}
                                style={styles.primaryButton}
                            >
                                <Text style={styles.primaryButtonText}>
                                    EXPLORE COLLECTION
                                </Text>
                                <Ionicons
                                    name="arrow-forward"
                                    size={15}
                                    color="#FFFFFF"
                                />
                            </Pressable>
                        </View>
                    )
                }
                ListFooterComponent={
                    !!error && products.length > 0 ? (
                        <View style={styles.errorBanner}>
                            <Text style={styles.errorText}>{error}</Text>
                            <Pressable onPress={() => void loadWishlist()}>
                                <Text style={styles.retryInline}>RETRY</Text>
                            </Pressable>
                        </View>
                    ) : undefined
                }
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
        backgroundColor: "#FFFFFF"
    },
    listContent: {
        paddingHorizontal: 17,
        paddingTop: 18,
        paddingBottom: 45,
        flexGrow: 1
    },
    header: {
        borderBottomWidth: 1,
        borderBottomColor: "#E5E5E5",
        paddingBottom: 21,
        marginBottom: 22
    },
    continueShopping: {
        flexDirection: "row",
        alignItems: "center",
        gap: 7,
        marginBottom: 19,
        alignSelf: "flex-start"
    },
    continueText: {
        color: "#737373",
        fontSize: 9,
        fontWeight: "700",
        letterSpacing: 1.2
    },
    headingRow: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between"
    },
    headingContent: {
        flex: 1
    },
    heading: {
        color: "#171717",
        fontSize: 30,
        fontWeight: "500",
        letterSpacing: -0.6
    },
    subtitle: {
        color: "#737373",
        fontSize: 11,
        marginTop: 7
    },
    headerHeart: {
        width: 47,
        height: 47,
        borderRadius: 24,
        backgroundColor: "#F5F4F1",
        alignItems: "center",
        justifyContent: "center"
    },
    productRow: {
        justifyContent: "space-between",
        gap: 12,
        marginBottom: 27
    },
    productCard: {
        width: "48.2%",
        minWidth: 0,
        position: "relative"
    },
    imageContainer: {
        width: "100%",
        aspectRatio: 3 / 4,
        backgroundColor: "#F1F0EC",
        overflow: "hidden"
    },
    productImage: {
        width: "100%",
        height: "100%"
    },
    imagePlaceholder: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center"
    },
    placeholderText: {
        color: "#A3A3A3",
        fontSize: 9,
        letterSpacing: 2
    },
    heartButton: {
        position: "absolute",
        right: 9,
        top: 9,
        width: 40,
        height: 40,
        borderRadius: 21,
        backgroundColor: "rgba(255,255,255,0.97)",
        borderWidth: 1,
        borderColor: "#FCE7F3",
        alignItems: "center",
        justifyContent: "center",
        elevation: 3,
        shadowColor: "#000000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.12,
        shadowRadius: 5
    },
    productName: {
        color: "#171717",
        fontSize: 12,
        fontWeight: "500",
        lineHeight: 17,
        marginTop: 13,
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
        fontSize: 12,
        fontWeight: "700"
    },
    originalPrice: {
        color: "#A3A3A3",
        fontSize: 10,
        textDecorationLine: "line-through"
    },
    viewButton: {
        height: 39,
        borderWidth: 1,
        borderColor: "#D4D4D4",
        marginTop: 13,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 7
    },
    viewButtonText: {
        color: "#171717",
        fontSize: 8,
        fontWeight: "700",
        letterSpacing: 1
    },
    stateContainer: {
        flex: 1,
        minHeight: 370,
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: 22
    },
    stateText: {
        color: "#737373",
        fontSize: 12,
        lineHeight: 19,
        textAlign: "center",
        marginTop: 10
    },
    stateTitle: {
        color: "#171717",
        fontSize: 18,
        fontWeight: "600",
        marginTop: 15
    },
    emptyHeart: {
        width: 65,
        height: 65,
        borderRadius: 33,
        backgroundColor: "#F5F4F1",
        alignItems: "center",
        justifyContent: "center"
    },
    emptyTitle: {
        color: "#171717",
        fontSize: 23,
        fontWeight: "500",
        marginTop: 22
    },
    emptyDescription: {
        color: "#737373",
        fontSize: 12,
        lineHeight: 20,
        textAlign: "center",
        maxWidth: 270,
        marginTop: 10
    },
    primaryButton: {
        minHeight: 47,
        backgroundColor: "#171717",
        paddingHorizontal: 19,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 10,
        marginTop: 24
    },
    primaryButtonText: {
        color: "#FFFFFF",
        fontSize: 9,
        fontWeight: "700",
        letterSpacing: 1.1
    },
    retryButton: {
        flexDirection: "row",
        alignItems: "center",
        gap: 7,
        paddingVertical: 12,
        paddingHorizontal: 16,
        marginTop: 13
    },
    retryText: {
        color: "#171717",
        fontSize: 9,
        fontWeight: "700",
        letterSpacing: 1
    },
    errorBanner: {
        borderWidth: 1,
        borderColor: "#E5E5E5",
        backgroundColor: "#F8F7F4",
        padding: 12,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 12
    },
    errorText: {
        color: "#737373",
        fontSize: 11,
        flex: 1
    },
    retryInline: {
        color: "#171717",
        fontSize: 9,
        fontWeight: "700",
        letterSpacing: 1
    }
});