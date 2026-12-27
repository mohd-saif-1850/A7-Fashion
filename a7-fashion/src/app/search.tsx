import { useEffect, useMemo, useState } from "react";
import {
    ActivityIndicator,
    FlatList,
    Image,
    Modal,
    Pressable,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import api from "../services/api";

interface ICategory {
    _id?: string;
    name?: string;
    slug?: string;
}

interface IProductMedia {
    url?: string;
    secure_url?: string;
    secureUrl?: string;
    resourceType?: string;
}

interface IProduct {
    _id: string;
    name: string;
    slug?: string;
    brand?: string;
    color?: string;
    price: number;
    originalPrice?: number;
    description?: string;
    material?: string;
    fabric?: string;
    design?: string;
    fit?: string;
    category?: ICategory | string;
    media?: IProductMedia[];
    images?: string[];
    isActive?: boolean;
    createdAt?: string;
}

interface SearchResponse {
    success?: boolean;
    query?: string;
    totalProducts?: number;
    currentPage?: number;
    totalPages?: number;
    products?: IProduct[];
    message?: string;
}

type SortOption = "relevance" | "newest" | "price-low" | "price-high";

const PAGE_SIZE = 12;

const SORT_OPTIONS: { label: string; value: SortOption }[] = [
    { label: "Relevance", value: "relevance" },
    { label: "Newest", value: "newest" },
    { label: "Price: Low to High", value: "price-low" },
    { label: "Price: High to Low", value: "price-high" }
];

const getProductImages = (product: IProduct) => {
    const mediaImages = (product.media || [])
        .filter((item) => item.resourceType !== "video")
        .map(
            (item) =>
                item.url ||
                item.secure_url ||
                item.secureUrl ||
                ""
        )
        .filter(Boolean);

    const legacyImages = (product.images || []).filter(Boolean);

    return [...new Set([...mediaImages, ...legacyImages])];
};

const getCategoryName = (category?: ICategory | string) => {
    if (typeof category === "object" && category !== null) {
        return category.name || "A7 COLLECTION";
    }

    return "A7 COLLECTION";
};

const formatPrice = (price: number) =>
    new Intl.NumberFormat("en-IN", {
        maximumFractionDigits: 0
    }).format(price || 0);

const getDiscount = (price: number, originalPrice?: number) => {
    if (!originalPrice || originalPrice <= price) return 0;

    return Math.round(
        ((originalPrice - price) / originalPrice) * 100
    );
};

const getSearchScore = (product: IProduct, query: string) => {
    const normalizedQuery = query.toLowerCase().trim();

    const tokens = normalizedQuery
        .split(/\s+/)
        .filter((token) => token.length > 1);

    const category = getCategoryName(product.category);

    const fields = [
        { value: product.name, weight: 10 },
        { value: product.brand, weight: 7 },
        { value: category, weight: 6 },
        { value: product.color, weight: 5 },
        { value: product.material, weight: 4 },
        { value: product.fabric, weight: 4 },
        { value: product.design, weight: 3 },
        { value: product.fit, weight: 2 },
        { value: product.description, weight: 1 }
    ];

    let score = 0;

    for (const field of fields) {
        const value = String(field.value || "").toLowerCase();

        if (!value) continue;

        if (value.includes(normalizedQuery)) {
            score += field.weight * 3;
        }

        for (const token of tokens) {
            if (value.includes(token)) {
                score += field.weight;
            }
        }
    }

    return score;
};

const extractProducts = (data: any): IProduct[] => {
    if (Array.isArray(data?.products)) return data.products;
    if (Array.isArray(data?.data?.products)) return data.data.products;
    if (Array.isArray(data?.data)) return data.data;
    return [];
};

const SearchResults = () => {
    const router = useRouter();
    const params = useLocalSearchParams<{ q?: string | string[] }>();

    const query = (
        Array.isArray(params.q) ? params.q[0] : params.q || ""
    ).trim();

    const [products, setProducts] = useState<IProduct[]>([]);
    const [relatedProducts, setRelatedProducts] = useState<IProduct[]>([]);
    const [loading, setLoading] = useState(true);
    const [relatedLoading, setRelatedLoading] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");
    const [totalProducts, setTotalProducts] = useState(0);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [sort, setSort] = useState<SortOption>("relevance");
    const [showSort, setShowSort] = useState(false);

    useEffect(() => {
        setCurrentPage(1);
        setSort("relevance");
    }, [query]);

    useEffect(() => {
        const controller = new AbortController();

        const loadSearchResults = async () => {
            if (query.length < 2) {
                setProducts([]);
                setRelatedProducts([]);
                setTotalProducts(0);
                setTotalPages(1);
                setError("");
                setLoading(false);
                return;
            }

            try {
                setLoading(true);
                setError("");
                setRelatedProducts([]);

                const response = await api.get<SearchResponse>(
                    "/products/search",
                    {
                        params: {
                            q: query,
                            page: currentPage,
                            limit: PAGE_SIZE
                        },
                        signal: controller.signal
                    }
                );

                if (controller.signal.aborted) return;

                const resultProducts = extractProducts(response.data);

                setProducts(resultProducts);
                setTotalProducts(
                    response.data?.totalProducts || resultProducts.length
                );
                setTotalPages(
                    Math.max(response.data?.totalPages || 1, 1)
                );

                if (resultProducts.length === 0) {
                    setRelatedLoading(true);

                    try {
                        const relatedResponse = await api.get(
                            "/products/get-all-product",
                            {
                                params: {
                                    page: 1,
                                    limit: 100
                                },
                                signal: controller.signal
                            }
                        );

                        if (controller.signal.aborted) return;

                        const allProducts = extractProducts(
                            relatedResponse.data
                        );

                        const rankedProducts = allProducts
                            .filter(
                                (product) =>
                                    product.isActive !== false
                            )
                            .map((product) => ({
                                product,
                                score: getSearchScore(product, query)
                            }))
                            .filter((item) => item.score > 0)
                            .sort((a, b) => b.score - a.score)
                            .slice(0, 8)
                            .map((item) => item.product);

                        setRelatedProducts(rankedProducts);
                    } catch (relatedError) {
                        if (!controller.signal.aborted) {
                            console.error(
                                "Unable to load related products:",
                                relatedError
                            );
                        }
                    } finally {
                        if (!controller.signal.aborted) {
                            setRelatedLoading(false);
                        }
                    }
                }
            } catch (err) {
                if (
                    controller.signal.aborted
                ) {
                    return;
                }

                const message =
                    (err as any)?.response?.data?.message ||
                    "Unable to search products. Please try again.";

                setError(message);
                setProducts([]);
                setRelatedProducts([]);
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                    setRefreshing(false);
                }
            }
        };

        void loadSearchResults();

        return () => {
            controller.abort();
        };
    }, [query, currentPage]);

    const displayedProducts = useMemo(() => {
        const result = [...products];

        if (sort === "price-low") {
            return result.sort((a, b) => a.price - b.price);
        }

        if (sort === "price-high") {
            return result.sort((a, b) => b.price - a.price);
        }

        if (sort === "newest") {
            return result.sort(
                (a, b) =>
                    new Date(b.createdAt || 0).getTime() -
                    new Date(a.createdAt || 0).getTime()
            );
        }

        return result;
    }, [products, sort]);

    const selectedSortLabel =
        SORT_OPTIONS.find((item) => item.value === sort)?.label ||
        "Relevance";

    const changePage = (page: number) => {
        if (page < 1 || page > totalPages) return;
        setCurrentPage(page);
    };

    const openProduct = (product: IProduct) => {
        router.push(
            `/product/${product.slug || product._id}` as never
        );
    };

    const renderProduct = ({ item }: { item: IProduct }) => {
        const image = getProductImages(item)[0];
        const discount = getDiscount(item.price, item.originalPrice);

        return (
            <TouchableOpacity
                style={styles.productCard}
                activeOpacity={0.85}
                onPress={() => openProduct(item)}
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

                    {discount > 0 && (
                        <View style={styles.discountBadge}>
                            <Text style={styles.discountText}>
                                {discount}% OFF
                            </Text>
                        </View>
                    )}

                    <View style={styles.productArrow}>
                        <Ionicons
                            name="arrow-forward"
                            size={16}
                            color="#171717"
                        />
                    </View>
                </View>

                <Text style={styles.productCategory} numberOfLines={1}>
                    {getCategoryName(item.category).toUpperCase()}
                </Text>

                <Text style={styles.productName} numberOfLines={2}>
                    {item.name}
                </Text>

                {!!item.color && (
                    <Text style={styles.productColor} numberOfLines={1}>
                        {item.color}
                    </Text>
                )}

                <View style={styles.priceRow}>
                    <Text style={styles.productPrice}>
                        ₹{formatPrice(item.price)}
                    </Text>

                    {!!item.originalPrice &&
                        item.originalPrice > item.price && (
                            <Text style={styles.originalPrice}>
                                ₹{formatPrice(item.originalPrice)}
                            </Text>
                        )}
                </View>
            </TouchableOpacity>
        );
    };

    const renderPagination = () => {
        if (totalPages <= 1) return null;

        const pages = Array.from(
            { length: totalPages },
            (_, index) => index + 1
        ).filter(
            (page) =>
                page === 1 ||
                page === totalPages ||
                Math.abs(page - currentPage) <= 1
        );

        return (
            <View style={styles.pagination}>
                <TouchableOpacity
                    style={[
                        styles.pageArrow,
                        currentPage === 1 && styles.disabledPage
                    ]}
                    disabled={currentPage === 1}
                    onPress={() => changePage(currentPage - 1)}
                >
                    <Ionicons
                        name="chevron-back"
                        size={18}
                        color="#171717"
                    />
                </TouchableOpacity>

                {pages.map((page, index) => {
                    const previousPage = pages[index - 1];
                    const showDots =
                        index > 0 && page - previousPage > 1;

                    return (
                        <View
                            key={page}
                            style={styles.pageItem}
                        >
                            {showDots && (
                                <Text style={styles.paginationDots}>
                                    ...
                                </Text>
                            )}

                            <TouchableOpacity
                                style={[
                                    styles.pageNumber,
                                    currentPage === page &&
                                        styles.activePage
                                ]}
                                onPress={() => changePage(page)}
                            >
                                <Text
                                    style={[
                                        styles.pageNumberText,
                                        currentPage === page &&
                                            styles.activePageText
                                    ]}
                                >
                                    {page}
                                </Text>
                            </TouchableOpacity>
                        </View>
                    );
                })}

                <TouchableOpacity
                    style={[
                        styles.pageArrow,
                        currentPage === totalPages &&
                            styles.disabledPage
                    ]}
                    disabled={currentPage === totalPages}
                    onPress={() => changePage(currentPage + 1)}
                >
                    <Ionicons
                        name="chevron-forward"
                        size={18}
                        color="#171717"
                    />
                </TouchableOpacity>
            </View>
        );
    };

    if (query.length < 2) {
        return (
            <View style={styles.emptyQueryContainer}>
                <View style={styles.emptyIcon}>
                    <Ionicons
                        name="search-outline"
                        size={28}
                        color="#777777"
                    />
                </View>

                <Text style={styles.emptyTitle}>
                    What are you looking for?
                </Text>

                <Text style={styles.emptyDescription}>
                    Enter at least two characters to search our collection.
                </Text>

                <TouchableOpacity
                    style={styles.exploreButton}
                    onPress={() => router.push("/shop" as never)}
                >
                    <Text style={styles.exploreButtonText}>
                        EXPLORE SHOP
                    </Text>
                    <Ionicons
                        name="arrow-forward"
                        size={16}
                        color="#FFFFFF"
                    />
                </TouchableOpacity>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <ScrollView
                showsVerticalScrollIndicator={false}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={() => {
                            setRefreshing(true);
                            setCurrentPage(1);
                        }}
                        tintColor="#B39662"
                    />
                }
            >
                <View style={styles.header}>
                    <Text style={styles.eyebrow}>
                        A7 / SEARCH
                    </Text>

                    <Text style={styles.heading}>
                        Search results
                    </Text>

                    <Text style={styles.searchDescription}>
                        Showing results for{" "}
                        <Text style={styles.queryText}>
                            "{query}"
                        </Text>
                    </Text>

                    {!loading && !error && (
                        <Text style={styles.resultCount}>
                            {totalProducts}{" "}
                            {totalProducts === 1 ? "product" : "products"} found
                        </Text>
                    )}
                </View>

                {loading ? (
                    <View style={styles.loadingContainer}>
                        <ActivityIndicator
                            size="large"
                            color="#B39662"
                        />
                        <Text style={styles.loadingText}>
                            Searching our collection...
                        </Text>
                    </View>
                ) : error ? (
                    <View style={styles.stateContainer}>
                        <Ionicons
                            name="alert-circle-outline"
                            size={42}
                            color="#C45B50"
                        />
                        <Text style={styles.errorTitle}>
                            Search failed
                        </Text>
                        <Text style={styles.stateDescription}>
                            {error}
                        </Text>
                        <TouchableOpacity
                            style={styles.exploreButton}
                            onPress={() => {
                                setCurrentPage(1);
                                setLoading(true);
                                setRefreshing(true);
                            }}
                        >
                            <Text style={styles.exploreButtonText}>
                                TRY AGAIN
                            </Text>
                        </TouchableOpacity>
                    </View>
                ) : products.length > 0 ? (
                    <View style={styles.resultsContent}>
                        <View style={styles.toolbar}>
                            <Text style={styles.pageInfo}>
                                Page {currentPage} of {totalPages}
                            </Text>

                            <TouchableOpacity
                                style={styles.sortButton}
                                onPress={() => setShowSort(true)}
                            >
                                <Ionicons
                                    name="options-outline"
                                    size={17}
                                    color="#171717"
                                />
                                <Text style={styles.sortButtonText}>
                                    {selectedSortLabel}
                                </Text>
                                <Ionicons
                                    name="chevron-down"
                                    size={14}
                                    color="#171717"
                                />
                            </TouchableOpacity>
                        </View>

                        <FlatList
                            data={displayedProducts}
                            renderItem={renderProduct}
                            keyExtractor={(item) => item._id}
                            numColumns={2}
                            scrollEnabled={false}
                            columnWrapperStyle={styles.productRow}
                            contentContainerStyle={styles.productList}
                        />

                        {renderPagination()}
                    </View>
                ) : (
                    <View style={styles.noResultsContainer}>
                        <View style={styles.emptyIcon}>
                            <Ionicons
                                name="search-outline"
                                size={28}
                                color="#999999"
                            />
                        </View>

                        <Text style={styles.emptyTitle}>
                            No exact matches
                        </Text>

                        <Text style={styles.emptyDescription}>
                            We couldn't find a product matching "{query}".
                            Try a different keyword or explore these related
                            products.
                        </Text>

                        <TouchableOpacity
                            style={styles.exploreButton}
                            onPress={() => router.push("/shop" as never)}
                        >
                            <Text style={styles.exploreButtonText}>
                                EXPLORE ALL PRODUCTS
                            </Text>
                            <Ionicons
                                name="arrow-forward"
                                size={16}
                                color="#FFFFFF"
                            />
                        </TouchableOpacity>

                        {relatedLoading ? (
                            <View style={styles.relatedLoading}>
                                <ActivityIndicator
                                    size="large"
                                    color="#B39662"
                                />
                                <Text style={styles.loadingText}>
                                    Finding related products...
                                </Text>
                            </View>
                        ) : relatedProducts.length > 0 ? (
                            <View style={styles.relatedSection}>
                                <Text style={styles.eyebrow}>
                                    YOU MAY ALSO LIKE
                                </Text>

                                <Text style={styles.relatedHeading}>
                                    Explore related products
                                </Text>

                                <FlatList
                                    data={relatedProducts}
                                    renderItem={renderProduct}
                                    keyExtractor={(item) => item._id}
                                    numColumns={2}
                                    scrollEnabled={false}
                                    columnWrapperStyle={styles.productRow}
                                    contentContainerStyle={styles.productList}
                                />
                            </View>
                        ) : (
                            <Text style={styles.noRelatedText}>
                                We couldn't find related products either.
                            </Text>
                        )}
                    </View>
                )}

                <View style={styles.footer}>
                    <Text style={styles.footerBrand}>
                        A7 FASHION
                    </Text>
                    <Text style={styles.footerDescription}>
                        Designed for everyday confidence.
                    </Text>
                </View>
            </ScrollView>

            <Modal
                visible={showSort}
                transparent
                animationType="fade"
                onRequestClose={() => setShowSort(false)}
            >
                <Pressable
                    style={styles.modalOverlay}
                    onPress={() => setShowSort(false)}
                >
                    <Pressable
                        style={styles.sortModal}
                        onPress={(event) => event.stopPropagation()}
                    >
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>
                                Sort products
                            </Text>
                            <TouchableOpacity
                                onPress={() => setShowSort(false)}
                            >
                                <Ionicons
                                    name="close"
                                    size={23}
                                    color="#171717"
                                />
                            </TouchableOpacity>
                        </View>

                        {SORT_OPTIONS.map((option) => (
                            <TouchableOpacity
                                key={option.value}
                                style={styles.sortOption}
                                onPress={() => {
                                    setSort(option.value);
                                    setShowSort(false);
                                }}
                            >
                                <Text
                                    style={[
                                        styles.sortOptionText,
                                        sort === option.value &&
                                            styles.selectedSortText
                                    ]}
                                >
                                    {option.label}
                                </Text>

                                {sort === option.value && (
                                    <Ionicons
                                        name="checkmark"
                                        size={19}
                                        color="#B39662"
                                    />
                                )}
                            </TouchableOpacity>
                        ))}
                    </Pressable>
                </Pressable>
            </Modal>
        </View>
    );
};

export default SearchResults;

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#FFFFFF"
    },
    emptyQueryContainer: {
        flex: 1,
        minHeight: 550,
        backgroundColor: "#FFFFFF",
        justifyContent: "center",
        alignItems: "center",
        paddingHorizontal: 30
    },
    emptyIcon: {
        width: 65,
        height: 65,
        borderRadius: 40,
        backgroundColor: "#F1F1F1",
        justifyContent: "center",
        alignItems: "center"
    },
    emptyTitle: {
        fontSize: 23,
        fontWeight: "600",
        color: "#171717",
        marginTop: 22,
        textAlign: "center"
    },
    emptyDescription: {
        fontSize: 13,
        lineHeight: 22,
        color: "#777777",
        marginTop: 12,
        textAlign: "center"
    },
    exploreButton: {
        backgroundColor: "#171715",
        paddingHorizontal: 23,
        paddingVertical: 15,
        marginTop: 25,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 10
    },
    exploreButtonText: {
        color: "#FFFFFF",
        fontSize: 11,
        fontWeight: "700",
        letterSpacing: 1.2
    },
    header: {
        paddingHorizontal: 21,
        paddingTop: 30,
        paddingBottom: 23,
        borderBottomWidth: 1,
        borderBottomColor: "#EAEAEA"
    },
    eyebrow: {
        color: "#999999",
        fontSize: 10,
        fontWeight: "700",
        letterSpacing: 2.5
    },
    heading: {
        color: "#171717",
        fontSize: 31,
        fontWeight: "600",
        marginTop: 15
    },
    searchDescription: {
        color: "#777777",
        fontSize: 13,
        marginTop: 12
    },
    queryText: {
        color: "#171717",
        fontWeight: "700"
    },
    resultCount: {
        color: "#999999",
        fontSize: 11,
        marginTop: 9
    },
    loadingContainer: {
        minHeight: 330,
        alignItems: "center",
        justifyContent: "center",
        gap: 15
    },
    loadingText: {
        color: "#888888",
        fontSize: 12,
        marginTop: 12
    },
    stateContainer: {
        minHeight: 350,
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: 25
    },
    errorTitle: {
        color: "#171717",
        fontSize: 20,
        fontWeight: "700",
        marginTop: 16
    },
    stateDescription: {
        color: "#777777",
        fontSize: 13,
        textAlign: "center",
        lineHeight: 21,
        marginTop: 10
    },
    resultsContent: {
        paddingHorizontal: 17
    },
    toolbar: {
        minHeight: 65,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between"
    },
    pageInfo: {
        color: "#888888",
        fontSize: 11
    },
    sortButton: {
        flexDirection: "row",
        alignItems: "center",
        gap: 7,
        borderWidth: 1,
        borderColor: "#E5E5E5",
        paddingHorizontal: 11,
        paddingVertical: 10
    },
    sortButtonText: {
        color: "#171717",
        fontSize: 11,
        fontWeight: "500"
    },
    productList: {
        paddingBottom: 10
    },
    productRow: {
        justifyContent: "space-between",
        gap: 12
    },
    productCard: {
        width: "48.2%",
        marginBottom: 25
    },
    productImageContainer: {
        width: "100%",
        aspectRatio: 0.75,
        backgroundColor: "#F1F0EC",
        position: "relative",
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
        color: "#A6A29A",
        fontSize: 10,
        letterSpacing: 2
    },
    discountBadge: {
        position: "absolute",
        top: 10,
        left: 9,
        backgroundColor: "#FFFFFF",
        paddingHorizontal: 8,
        paddingVertical: 6
    },
    discountText: {
        color: "#171717",
        fontSize: 9,
        fontWeight: "700",
        letterSpacing: 0.5
    },
    productArrow: {
        position: "absolute",
        right: 9,
        bottom: 9,
        width: 31,
        height: 31,
        borderRadius: 20,
        backgroundColor: "#FFFFFF",
        alignItems: "center",
        justifyContent: "center"
    },
    productCategory: {
        color: "#999999",
        fontSize: 9,
        fontWeight: "700",
        letterSpacing: 1.2,
        marginTop: 12
    },
    productName: {
        color: "#171717",
        fontSize: 12,
        fontWeight: "600",
        lineHeight: 18,
        marginTop: 7,
        minHeight: 36
    },
    productColor: {
        color: "#777777",
        fontSize: 10,
        marginTop: 4
    },
    priceRow: {
        flexDirection: "row",
        flexWrap: "wrap",
        alignItems: "center",
        gap: 8,
        marginTop: 8
    },
    productPrice: {
        color: "#171717",
        fontSize: 12,
        fontWeight: "700"
    },
    originalPrice: {
        color: "#999999",
        fontSize: 10,
        textDecorationLine: "line-through"
    },
    pagination: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 6,
        marginTop: 28,
        marginBottom: 35
    },
    pageArrow: {
        width: 37,
        height: 37,
        borderWidth: 1,
        borderColor: "#E5E5E5",
        alignItems: "center",
        justifyContent: "center"
    },
    disabledPage: {
        opacity: 0.3
    },
    pageItem: {
        flexDirection: "row",
        alignItems: "center",
        gap: 5
    },
    pageNumber: {
        minWidth: 36,
        height: 36,
        borderWidth: 1,
        borderColor: "#E5E5E5",
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: 8
    },
    activePage: {
        backgroundColor: "#171715",
        borderColor: "#171715"
    },
    pageNumberText: {
        color: "#171717",
        fontSize: 11
    },
    activePageText: {
        color: "#FFFFFF",
        fontWeight: "700"
    },
    paginationDots: {
        color: "#999999",
        fontSize: 12
    },
    noResultsContainer: {
        paddingHorizontal: 20,
        paddingTop: 55,
        alignItems: "center"
    },
    relatedLoading: {
        marginTop: 45,
        alignItems: "center"
    },
    relatedSection: {
        width: "100%",
        marginTop: 55
    },
    relatedHeading: {
        color: "#171717",
        fontSize: 22,
        fontWeight: "600",
        marginTop: 9,
        marginBottom: 25
    },
    noRelatedText: {
        color: "#777777",
        fontSize: 12,
        marginTop: 35,
        textAlign: "center"
    },
    footer: {
        borderTopWidth: 1,
        borderTopColor: "#EAEAEA",
        paddingTop: 28,
        paddingBottom: 35,
        marginTop: 40,
        alignItems: "center"
    },
    footerBrand: {
        color: "#999999",
        fontSize: 10,
        fontWeight: "700",
        letterSpacing: 3
    },
    footerDescription: {
        color: "#888888",
        fontSize: 11,
        marginTop: 10
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: "rgba(0,0,0,0.45)",
        justifyContent: "center",
        paddingHorizontal: 25
    },
    sortModal: {
        backgroundColor: "#FFFFFF",
        paddingHorizontal: 20,
        paddingVertical: 19,
        borderRadius: 8
    },
    modalHeader: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingBottom: 16,
        borderBottomWidth: 1,
        borderBottomColor: "#EEEEEE"
    },
    modalTitle: {
        color: "#171717",
        fontSize: 18,
        fontWeight: "700"
    },
    sortOption: {
        minHeight: 52,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        borderBottomWidth: 1,
        borderBottomColor: "#F0F0F0"
    },
    sortOptionText: {
        color: "#777777",
        fontSize: 13
    },
    selectedSortText: {
        color: "#171717",
        fontWeight: "700"
    }
});