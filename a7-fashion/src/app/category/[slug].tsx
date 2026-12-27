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
import { useLocalSearchParams, useRouter } from "expo-router";
import Slider from "@react-native-community/slider";
import api from "../../services/api";

interface ICategory {
    _id: string;
    name: string;
    slug: string;
    sizes: string[];
}

interface IProduct {
    _id: string;
    name: string;
    slug: string;
    price: number;
    originalPrice?: number;
    description?: string;
    category: ICategory | string;
    media: {
        url?: string;
        secure_url?: string;
        secureUrl?: string;
        resourceType?: string;
    }[];
    isActive: boolean;
}

const MAX_PRICE = 10000;

const money = (value: number) =>
    new Intl.NumberFormat("en-IN", {
        maximumFractionDigits: 0
    }).format(value);

const imageOf = (product: IProduct) => {
    const image = product.media?.find(
        media =>
            media.resourceType !== "video" &&
            (media.url || media.secure_url || media.secureUrl)
    );

    return image?.url || image?.secure_url || image?.secureUrl || "";
};

const CategoryScreen = () => {
    const router = useRouter();
    const params = useLocalSearchParams<{ slug?: string | string[] }>();
    const slug = Array.isArray(params.slug) ? params.slug[0] : params.slug;

    const [products, setProducts] = useState<IProduct[]>([]);
    const [category, setCategory] = useState<ICategory | null>(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");
    const [sort, setSort] = useState("newest");
    const [maxPrice, setMaxPrice] = useState(MAX_PRICE);
    const [filterOpen, setFilterOpen] = useState(false);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);

    const loadCategory = useCallback(async (signal?: AbortSignal) => {
        if (!slug) {
            setError("Category could not be found.");
            setLoading(false);
            return;
        }

        try {
            setError("");
            setLoading(true);

            const categoryResponse = await api.get(
                "/categories/get-all-category",
                { signal }
            );

            const categoryData = categoryResponse.data?.data ??
                categoryResponse.data;

            const categories: ICategory[] =
                categoryData?.categories ??
                categoryResponse.data?.categories ??
                [];

            const selectedCategory = categories.find(
                item => item.slug === slug
            );

            if (!selectedCategory) {
                throw new Error("This collection could not be found.");
            }

            setCategory(selectedCategory);

            const productResponse = await api.get(
                "/products/get-all-product",
                {
                    params: {
                        category: selectedCategory._id,
                        page,
                        limit: 12,
                        sort,
                        maxPrice
                    },
                    signal
                }
            );

            const productData = productResponse.data?.data ??
                productResponse.data;

            if (productData?.success === false) {
                throw new Error(
                    productData.message || "Unable to load products."
                );
            }

            setProducts(productData?.products ?? []);
            setTotalPages(
                Math.max(1, Number(productData?.totalPages) || 1)
            );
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
    }, [slug, page, sort, maxPrice]);

    useEffect(() => {
        const controller = new AbortController();

        loadCategory(controller.signal);

        return () => controller.abort();
    }, [loadCategory]);

    const visibleProducts = useMemo(
        () => products.filter(product => product.isActive !== false),
        [products]
    );

    const onRefresh = () => {
        setRefreshing(true);
        loadCategory();
    };

    const changeSort = (value: string) => {
        setSort(value);
        setPage(1);
    };

    const resetFilters = () => {
        setMaxPrice(MAX_PRICE);
        setSort("newest");
        setPage(1);
    };

    const renderProduct = ({ item }: { item: IProduct }) => {
        const image = imageOf(item);

        return (
            <Pressable
                style={styles.productCard}
                onPress={() =>
                    router.push(`/product/${item.slug}` as never)
                }
            >
                <View style={styles.productImageContainer}>
                    {image ? (
                        <Image
                            source={{ uri: image }}
                            style={styles.productImage}
                            resizeMode="cover"
                        />
                    ) : (
                        <View style={styles.imagePlaceholder}>
                            <Text style={styles.placeholderText}>
                                A7 FASHION
                            </Text>
                        </View>
                    )}
                </View>

                <Text numberOfLines={1} style={styles.productName}>
                    {item.name}
                </Text>

                <View style={styles.priceRow}>
                    <Text style={styles.productPrice}>
                        ₹{money(item.price)}
                    </Text>

                    {!!item.originalPrice &&
                        item.originalPrice > item.price && (
                            <Text style={styles.originalPrice}>
                                ₹{money(item.originalPrice)}
                            </Text>
                        )}
                </View>
            </Pressable>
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
                    <View>
                        <View style={styles.hero}>
                            <Text style={styles.heroEyebrow}>
                                A7 FASHION / COLLECTION
                            </Text>

                            <Text style={styles.heroTitle}>
                                {category?.name || "The collection"}
                                <Text style={styles.heroDot}>.</Text>
                            </Text>

                            <Text style={styles.heroDescription}>
                                Discover the A7 FASHION men's collection.
                                Modern silhouettes, considered details
                                and everyday style.
                            </Text>
                        </View>

                        <View style={styles.collectionHeader}>
                            <View>
                                <Text style={styles.sectionEyebrow}>
                                    THE COLLECTION
                                </Text>
                                <Text style={styles.productCount}>
                                    {loading
                                        ? "Loading pieces..."
                                        : `${visibleProducts.length} pieces`}
                                </Text>
                            </View>

                            <Pressable
                                style={styles.filterButton}
                                onPress={() => setFilterOpen(value => !value)}
                            >
                                <Text style={styles.filterButtonText}>
                                    {filterOpen ? "CLOSE FILTER" : "FILTER"}
                                </Text>
                            </Pressable>
                        </View>

                        <ScrollView
                            horizontal
                            showsHorizontalScrollIndicator={false}
                            contentContainerStyle={styles.sortContainer}
                        >
                            {[
                                { label: "NEWEST", value: "newest" },
                                {
                                    label: "PRICE: LOW TO HIGH",
                                    value: "price-low"
                                },
                                {
                                    label: "PRICE: HIGH TO LOW",
                                    value: "price-high"
                                }
                            ].map(option => (
                                <Pressable
                                    key={option.value}
                                    onPress={() => changeSort(option.value)}
                                    style={[
                                        styles.sortButton,
                                        sort === option.value &&
                                            styles.sortButtonActive
                                    ]}
                                >
                                    <Text
                                        style={[
                                            styles.sortText,
                                            sort === option.value &&
                                                styles.sortTextActive
                                        ]}
                                    >
                                        {option.label}
                                    </Text>
                                </Pressable>
                            ))}
                        </ScrollView>

                        {filterOpen && (
                            <View style={styles.filterPanel}>
                                <View style={styles.filterHeading}>
                                    <Text style={styles.filterLabel}>
                                        MAXIMUM PRICE
                                    </Text>
                                    <Text style={styles.filterValue}>
                                        ₹{money(maxPrice)}
                                    </Text>
                                </View>

                                <Slider
                                    minimumValue={500}
                                    maximumValue={MAX_PRICE}
                                    step={500}
                                    value={maxPrice}
                                    minimumTrackTintColor="#171717"
                                    maximumTrackTintColor="#D6D3D1"
                                    thumbTintColor="#171717"
                                    onValueChange={value => {
                                        setMaxPrice(value);
                                        setPage(1);
                                    }}
                                />

                                <View style={styles.filterActions}>
                                    <Pressable onPress={resetFilters}>
                                        <Text style={styles.resetText}>
                                            RESET FILTERS
                                        </Text>
                                    </Pressable>

                                    <Pressable
                                        onPress={() => setFilterOpen(false)}
                                    >
                                        <Text style={styles.closeText}>
                                            CLOSE
                                        </Text>
                                    </Pressable>
                                </View>
                            </View>
                        )}

                        {!loading && !error && (
                            <Text style={styles.resultsLabel}>
                                {visibleProducts.length} PRODUCTS
                            </Text>
                        )}

                        {loading && (
                            <View style={styles.loadingContainer}>
                                <ActivityIndicator
                                    size="large"
                                    color="#171717"
                                />
                                <Text style={styles.loadingText}>
                                    Loading collection...
                                </Text>
                            </View>
                        )}

                        {!!error && (
                            <View style={styles.messageContainer}>
                                <Text style={styles.errorText}>{error}</Text>

                                <Pressable
                                    style={styles.retryButton}
                                    onPress={() => loadCategory()}
                                >
                                    <Text style={styles.retryText}>
                                        TRY AGAIN
                                    </Text>
                                </Pressable>

                                <Pressable
                                    onPress={() => router.push("/shop" as never)}
                                >
                                    <Text style={styles.backText}>
                                        BACK TO SHOP
                                    </Text>
                                </Pressable>
                            </View>
                        )}
                    </View>
                }
                ListEmptyComponent={
                    !loading && !error ? (
                        <View style={styles.emptyContainer}>
                            <Text style={styles.emptyTitle}>
                                Nothing here just yet.
                            </Text>
                            <Text style={styles.emptyDescription}>
                                New pieces are on their way.
                            </Text>
                            <Pressable
                                onPress={() => router.push("/shop" as never)}
                                style={styles.exploreButton}
                            >
                                <Text style={styles.exploreButtonText}>
                                    EXPLORE ALL COLLECTIONS
                                </Text>
                            </Pressable>
                        </View>
                    ) : undefined
                }
                ListFooterComponent={
                    !loading && !error && totalPages > 1 ? (
                        <View style={styles.pagination}>
                            <Pressable
                                disabled={page <= 1}
                                onPress={() => setPage(current => current - 1)}
                                style={[
                                    styles.pageButton,
                                    page <= 1 && styles.disabledButton
                                ]}
                            >
                                <Text style={styles.pageButtonText}>
                                    PREVIOUS
                                </Text>
                            </Pressable>

                            <Text style={styles.pageNumber}>
                                {page} / {totalPages}
                            </Text>

                            <Pressable
                                disabled={page >= totalPages}
                                onPress={() => setPage(current => current + 1)}
                                style={[
                                    styles.pageButton,
                                    page >= totalPages && styles.disabledButton
                                ]}
                            >
                                <Text style={styles.pageButtonText}>
                                    NEXT
                                </Text>
                            </Pressable>
                        </View>
                    ) : undefined
                }
            />
        </SafeAreaView>
    );
};

export default CategoryScreen;

const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
        backgroundColor: "#FFFFFF"
    },
    listContent: {
        paddingBottom: 40
    },
    hero: {
        minHeight: 270,
        backgroundColor: "#292824",
        justifyContent: "flex-end",
        paddingHorizontal: 24,
        paddingVertical: 36
    },
    heroEyebrow: {
        color: "#B8B6B0",
        fontSize: 10,
        fontWeight: "600",
        letterSpacing: 2.5
    },
    heroTitle: {
        color: "#FFFFFF",
        fontSize: 39,
        fontWeight: "500",
        marginTop: 18,
        letterSpacing: -1
    },
    heroDot: {
        color: "#C9B99B",
        fontWeight: "400"
    },
    heroDescription: {
        color: "#C7C5C0",
        fontSize: 13,
        lineHeight: 22,
        marginTop: 12,
        maxWidth: 310
    },
    collectionHeader: {
        paddingHorizontal: 20,
        paddingTop: 28,
        paddingBottom: 18,
        borderBottomWidth: 1,
        borderBottomColor: "#EAEAEA",
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between"
    },
    sectionEyebrow: {
        color: "#999999",
        fontSize: 9,
        letterSpacing: 2
    },
    productCount: {
        color: "#171717",
        fontSize: 13,
        marginTop: 7
    },
    filterButton: {
        borderWidth: 1,
        borderColor: "#D5D5D5",
        paddingHorizontal: 17,
        paddingVertical: 12
    },
    filterButtonText: {
        color: "#171717",
        fontSize: 10,
        fontWeight: "600",
        letterSpacing: 1
    },
    sortContainer: {
        paddingHorizontal: 20,
        paddingVertical: 16,
        gap: 8
    },
    sortButton: {
        borderWidth: 1,
        borderColor: "#E5E5E5",
        paddingHorizontal: 13,
        paddingVertical: 10
    },
    sortButtonActive: {
        backgroundColor: "#171717",
        borderColor: "#171717"
    },
    sortText: {
        color: "#555555",
        fontSize: 9,
        fontWeight: "600",
        letterSpacing: 0.5
    },
    sortTextActive: {
        color: "#FFFFFF"
    },
    filterPanel: {
        marginHorizontal: 20,
        marginBottom: 18,
        padding: 18,
        backgroundColor: "#F8F7F4",
        borderWidth: 1,
        borderColor: "#EAE8E2"
    },
    filterHeading: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center"
    },
    filterLabel: {
        color: "#171717",
        fontSize: 10,
        fontWeight: "600",
        letterSpacing: 1
    },
    filterValue: {
        color: "#171717",
        fontSize: 13,
        fontWeight: "600"
    },
    filterActions: {
        flexDirection: "row",
        justifyContent: "space-between",
        marginTop: 12
    },
    resetText: {
        color: "#171717",
        fontSize: 10,
        fontWeight: "600",
        textDecorationLine: "underline"
    },
    closeText: {
        color: "#555555",
        fontSize: 10,
        fontWeight: "600"
    },
    resultsLabel: {
        color: "#999999",
        fontSize: 9,
        letterSpacing: 1.5,
        marginHorizontal: 20,
        marginBottom: 14
    },
    productRow: {
        paddingHorizontal: 16,
        gap: 12,
        marginBottom: 24
    },
    productCard: {
        flex: 1,
        minWidth: 0
    },
    productImageContainer: {
        width: "100%",
        aspectRatio: 3 / 4,
        backgroundColor: "#F0EFEC",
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
        fontSize: 10,
        letterSpacing: 2
    },
    productName: {
        color: "#171717",
        fontSize: 12,
        fontWeight: "500",
        marginTop: 12
    },
    priceRow: {
        flexDirection: "row",
        alignItems: "center",
        flexWrap: "wrap",
        gap: 8,
        marginTop: 7
    },
    productPrice: {
        color: "#171717",
        fontSize: 12,
        fontWeight: "700"
    },
    originalPrice: {
        color: "#999999",
        fontSize: 11,
        textDecorationLine: "line-through"
    },
    loadingContainer: {
        paddingVertical: 55,
        alignItems: "center",
        gap: 12
    },
    loadingText: {
        color: "#777777",
        fontSize: 12
    },
    messageContainer: {
        paddingVertical: 45,
        paddingHorizontal: 20,
        alignItems: "center"
    },
    errorText: {
        color: "#C62828",
        fontSize: 13,
        textAlign: "center"
    },
    retryButton: {
        marginTop: 18,
        backgroundColor: "#171717",
        paddingHorizontal: 24,
        paddingVertical: 13
    },
    retryText: {
        color: "#FFFFFF",
        fontSize: 10,
        fontWeight: "600",
        letterSpacing: 1
    },
    backText: {
        color: "#171717",
        fontSize: 11,
        textDecorationLine: "underline",
        marginTop: 18
    },
    emptyContainer: {
        paddingVertical: 55,
        paddingHorizontal: 25,
        alignItems: "center"
    },
    emptyTitle: {
        color: "#171717",
        fontSize: 27,
        fontStyle: "italic",
        fontFamily: "serif"
    },
    emptyDescription: {
        color: "#888888",
        fontSize: 12,
        marginTop: 10
    },
    exploreButton: {
        marginTop: 24,
        borderBottomWidth: 1,
        borderBottomColor: "#171717",
        paddingBottom: 8
    },
    exploreButtonText: {
        color: "#171717",
        fontSize: 10,
        fontWeight: "600",
        letterSpacing: 1
    },
    pagination: {
        flexDirection: "row",
        justifyContent: "center",
        alignItems: "center",
        gap: 18,
        marginTop: 25,
        paddingHorizontal: 20
    },
    pageButton: {
        borderWidth: 1,
        borderColor: "#D5D5D5",
        paddingHorizontal: 15,
        paddingVertical: 12
    },
    disabledButton: {
        opacity: 0.3
    },
    pageButtonText: {
        color: "#171717",
        fontSize: 9,
        fontWeight: "600",
        letterSpacing: 0.5
    },
    pageNumber: {
        color: "#171717",
        fontSize: 12,
        fontVariant: ["tabular-nums"]
    }
});