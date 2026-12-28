import { useCallback, useEffect, useMemo, useState } from "react";
import {
    ActivityIndicator,
    FlatList,
    Image,
    Modal,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import * as SecureStore from "expo-secure-store";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";

interface ICategory {
    _id: string;
    name: string;
    slug: string;
    sizes: string[];
    isActive: boolean;
}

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
    brand?: string;
    price: number;
    originalPrice?: number;
    description?: string;
    category: ICategory | string;
    media: IProductMedia[];
    sizes: IProductSize[];
    isActive: boolean;
    isFeatured?: boolean;
    priority?: number;
    createdAt?: string;
}

interface IPendingCartAction {
    productId: string;
    size: string;
    quantity: number;
}

type SortOption = "featured" | "newest" | "price-low" | "price-high";

const SORT_OPTIONS: { label: string; value: SortOption }[] = [
    { label: "Featured", value: "featured" },
    { label: "Newest", value: "newest" },
    { label: "Price: Low to High", value: "price-low" },
    { label: "Price: High to Low", value: "price-high" }
];

const PENDING_CART_KEY = "a7_pending_cart";

const getImage = (product: IProduct) => {
    const media = product.media?.find(
        (item) =>
            item.resourceType !== "video" &&
            (item.url || item.secure_url || item.secureUrl)
    );

    return media?.url || media?.secure_url || media?.secureUrl || "";
};

const getCategoryId = (category: IProduct["category"]) =>
    typeof category === "object" && category !== null
        ? category._id
        : category;

const getCategoryName = (category: IProduct["category"]) =>
    typeof category === "object" && category !== null
        ? category.name || "A7 COLLECTION"
        : "A7 COLLECTION";

const formatPrice = (price: number) =>
    new Intl.NumberFormat("en-IN", {
        maximumFractionDigits: 0
    }).format(price || 0);

const extractProducts = (data: any): IProduct[] => {
    if (Array.isArray(data?.products)) return data.products;
    if (Array.isArray(data?.data?.products)) return data.data.products;
    if (Array.isArray(data?.data)) return data.data;
    return [];
};

const extractCategories = (data: any): ICategory[] => {
    if (Array.isArray(data?.categories)) return data.categories;
    if (Array.isArray(data?.data?.categories)) return data.data.categories;
    if (Array.isArray(data?.data)) return data.data;
    return [];
};

export default function Shop() {
    const router = useRouter();
    const { isAuthenticated, accessToken } = useAuth();

    const [products, setProducts] = useState<IProduct[]>([]);
    const [categories, setCategories] = useState<ICategory[]>([]);
    const [selectedCategory, setSelectedCategory] = useState("all");
    const [search, setSearch] = useState("");
    const [sort, setSort] = useState<SortOption>("featured");
    const [selectedSizes, setSelectedSizes] = useState<Record<string, string>>({});
    const [addingProductId, setAddingProductId] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [retryKey, setRetryKey] = useState(0);
    const [showSort, setShowSort] = useState(false);
    const [cartFeedback, setCartFeedback] = useState<{
        productId: string;
        message: string;
        success: boolean;
    } | null>(null);

    const [pendingAction, setPendingAction] =
        useState<IPendingCartAction | null>(null);

    const [pendingRetrying, setPendingRetrying] = useState(false);
    const [wishlistIds, setWishlistIds] = useState<string[]>([]);
    const [wishlistBusyId, setWishlistBusyId] = useState<string | null>(null);
    const [wishlistMessage, setWishlistMessage] = useState("");

    useEffect(() => {
        const controller = new AbortController();

        const loadShop = async () => {
            try {
                setLoading(true);
                setError("");

                const [productResponse, categoryResponse] = await Promise.all([
                    api.get("/products/get-all-product", {
                        params: { page: 1, limit: 100 },
                        signal: controller.signal
                    }),
                    api.get("/categories/get-all-category", {
                        signal: controller.signal
                    })
                ]);

                if (controller.signal.aborted) return;

                const loadedProducts = extractProducts(productResponse.data);
                const loadedCategories = extractCategories(categoryResponse.data);

                setProducts(
                    loadedProducts.filter(
                        (product) => product.isActive !== false
                    )
                );

                setCategories(
                    loadedCategories.filter(
                        (category) => category.isActive !== false
                    )
                );
            } catch (err) {
                if (controller.signal.aborted) return;

                setError(
                    (err as any)?.response?.data?.message ||
                    (err as any)?.message ||
                    "Unable to load products."
                );
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        };

        void loadShop();

        return () => controller.abort();
    }, [retryKey]);

    useEffect(() => {
        let cancelled = false;

        const loadWishlist = async () => {
            if (!isAuthenticated || !accessToken) {
                setWishlistIds([]);
                return;
            }

            try {
                const response = await api.get("/wishlist/", {
                    headers: { Authorization: `Bearer ${accessToken}` }
                });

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

                if (!cancelled) setWishlistIds(ids);
            } catch {
                if (!cancelled) setWishlistIds([]);
            }
        };

        void loadWishlist();

        return () => {
            cancelled = true;
        };
    }, [isAuthenticated, accessToken]);

    const toggleWishlist = async (productId: string) => {
        if (wishlistBusyId) return;

        if (!isAuthenticated || !accessToken) {
            setWishlistMessage("Please log in to manage your wishlist.");
            router.push("/login" as never);
            return;
        }

        setWishlistBusyId(productId);
        setWishlistMessage("");

        try {
            const response = await api.post(
                "/wishlist/toggle",
                { productId },
                { headers: { Authorization: `Bearer ${accessToken}` } }
            );

            const result = response.data?.data ?? response.data;

            if (result?.success === false || response.data?.success === false) {
                throw new Error(
                    result?.message || response.data?.message || "Unable to update wishlist."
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
        } catch (err) {
            const status = (err as any)?.response?.status;

            if (status === 401) {
                setWishlistMessage("Please log in to manage your wishlist.");
                router.push("/login" as never);
            } else {
                setWishlistMessage(
                    (err as any)?.response?.data?.message ||
                    (err as any)?.message ||
                    "Unable to update wishlist."
                );
            }
        } finally {
            setWishlistBusyId(null);
        }
    };

    const filteredProducts = useMemo(() => {
        let result = [...products];

        if (selectedCategory !== "all") {
            result = result.filter(
                (product) =>
                    getCategoryId(product.category) === selectedCategory
            );
        }

        if (search.trim()) {
            const query = search.toLowerCase().trim();

            result = result.filter(
                (product) =>
                    product.name?.toLowerCase().includes(query) ||
                    product.brand?.toLowerCase().includes(query) ||
                    product.description?.toLowerCase().includes(query)
            );
        }

        switch (sort) {
            case "price-low":
                result.sort((a, b) => a.price - b.price);
                break;
            case "price-high":
                result.sort((a, b) => b.price - a.price);
                break;
            case "newest":
                result.sort(
                    (a, b) =>
                        new Date(b.createdAt || 0).getTime() -
                        new Date(a.createdAt || 0).getTime()
                );
                break;
            default:
                result.sort(
                    (a, b) =>
                        Number(b.isFeatured) - Number(a.isFeatured) ||
                        (b.priority || 0) - (a.priority || 0)
                );
        }

        return result;
    }, [products, selectedCategory, search, sort]);

    const clearFilters = () => {
        setSelectedCategory("all");
        setSearch("");
        setSort("featured");
    };

    const addProductToCart = useCallback(
        async (action: IPendingCartAction) => {
            const response = await api.post(
                "/cart/add-to-cart",
                action,
                {
                    headers: {
                        Authorization: `Bearer ${accessToken}`
                    }
                }
            );

            if (!response.data?.success) {
                throw new Error(
                    response.data?.message ||
                    "Unable to add product to cart."
                );
            }

            setCartFeedback({
                productId: action.productId,
                message: "Added to cart successfully.",
                success: true
            });
        },
        [accessToken]
    );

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

        const action: IPendingCartAction = {
            productId: product._id,
            size,
            quantity: 1
        };

        if (!isAuthenticated || !accessToken) {
            try {
                await SecureStore.setItemAsync(
                    PENDING_CART_KEY,
                    JSON.stringify(action)
                );

                router.push("/login" as never);
            } catch {
                setCartFeedback({
                    productId: product._id,
                    message: "Unable to save your cart action. Please try again.",
                    success: false
                });
            }

            return;
        }

        try {
            setAddingProductId(product._id);
            setCartFeedback(null);

            await addProductToCart(action);
        } catch (err) {
            const status = (err as any)?.response?.status;

            if (status === 401) {
                await SecureStore.setItemAsync(
                    PENDING_CART_KEY,
                    JSON.stringify(action)
                );

                router.push("/login" as never);
                return;
            }

            setCartFeedback({
                productId: product._id,
                message:
                    (err as any)?.response?.data?.message ||
                    (err as any)?.message ||
                    "Something went wrong.",
                success: false
            });
        } finally {
            setAddingProductId(null);
        }
    };

    useEffect(() => {
        if (!isAuthenticated || !accessToken || pendingRetrying) return;

        let cancelled = false;

        const restorePendingCart = async () => {
            try {
                const saved = await SecureStore.getItemAsync(PENDING_CART_KEY);

                if (!saved || cancelled) return;

                const action = JSON.parse(saved) as IPendingCartAction;

                if (
                    !action.productId ||
                    !action.size ||
                    !action.quantity
                ) {
                    await SecureStore.deleteItemAsync(PENDING_CART_KEY);
                    return;
                }

                setPendingRetrying(true);
                setAddingProductId(action.productId);

                await SecureStore.deleteItemAsync(PENDING_CART_KEY);

                if (cancelled) return;

                await addProductToCart(action);
            } catch (err) {
                if (!cancelled) {
                    setCartFeedback({
                        productId: "",
                        message:
                            (err as any)?.response?.data?.message ||
                            (err as any)?.message ||
                            "Unable to restore your previous cart action.",
                        success: false
                    });
                }
            } finally {
                if (!cancelled) {
                    setAddingProductId(null);
                    setPendingRetrying(false);
                }
            }
        };

        void restorePendingCart();

        return () => {
            cancelled = true;
        };
    }, [isAuthenticated, accessToken, addProductToCart, pendingRetrying]);

    const renderProduct = ({ item }: { item: IProduct }) => {
        const image = getImage(item);
        const availableSizes = (item.sizes || []).filter(
            (size) => size.stock > 0
        );
        const selectedSize = selectedSizes[item._id] || "";
        const isAdding = addingProductId === item._id;
        const feedback =
            cartFeedback?.productId === item._id
                ? cartFeedback
                : null;

        const hasDiscount =
            item.originalPrice !== undefined &&
            item.originalPrice > item.price;

        return (
            <View style={styles.productCard}>
                <TouchableOpacity
                    activeOpacity={0.9}
                    onPress={() =>
                        router.push(
                            `/product/${item.slug || item._id}` as never
                        )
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

                        {item.isFeatured && (
                            <View style={styles.featuredBadge}>
                                <Text style={styles.featuredText}>
                                    FEATURED
                                </Text>
                            </View>
                        )}

                        <Pressable
                            accessibilityRole="button"
                            accessibilityLabel={
                                wishlistIds.includes(item._id)
                                    ? "Remove from wishlist"
                                    : "Add to wishlist"
                            }
                            accessibilityState={{
                                selected: wishlistIds.includes(item._id),
                                disabled: wishlistBusyId === item._id
                            }}
                            disabled={wishlistBusyId === item._id}
                            onPress={() => void toggleWishlist(item._id)}
                            style={[
                                styles.wishlistButton,
                                wishlistIds.includes(item._id) && styles.wishlistButtonActive
                            ]}
                        >
                            {wishlistBusyId === item._id ? (
                                <ActivityIndicator
                                    size="small"
                                    color={wishlistIds.includes(item._id) ? "#E11D48" : "#262626"}
                                />
                            ) : (
                                <Ionicons
                                    name={wishlistIds.includes(item._id) ? "heart" : "heart-outline"}
                                    size={20}
                                    color={wishlistIds.includes(item._id) ? "#E11D48" : "#262626"}
                                />
                            )}
                        </Pressable>

                        <View style={styles.imageArrow}>
                            <Ionicons
                                name="arrow-up-outline"
                                size={17}
                                color="#171717"
                            />
                        </View>
                    </View>
                </TouchableOpacity>

                <View style={styles.productInfo}>
                    <Text style={styles.productCategory} numberOfLines={1}>
                        {getCategoryName(item.category).toUpperCase()}
                    </Text>

                    <TouchableOpacity
                        onPress={() =>
                            router.push(
                                `/product/${item.slug || item._id}` as never
                            )
                        }
                        activeOpacity={0.7}
                    >
                        <Text style={styles.productName} numberOfLines={2}>
                            {item.name}
                        </Text>
                    </TouchableOpacity>

                    <View style={styles.priceRow}>
                        <Text style={styles.productPrice}>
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
                            contentContainerStyle={styles.sizeOptions}
                        >
                            {availableSizes.map((size) => {
                                const selected = selectedSize === size.size;

                                return (
                                    <TouchableOpacity
                                        key={size.size}
                                        style={[
                                            styles.sizeOption,
                                            selected && styles.selectedSizeOption
                                        ]}
                                        onPress={() => {
                                            setSelectedSizes((previous) => ({
                                                ...previous,
                                                [item._id]: size.size
                                            }));

                                            setCartFeedback(null);
                                        }}
                                    >
                                        <Text
                                            style={[
                                                styles.sizeOptionText,
                                                selected &&
                                                    styles.selectedSizeText
                                            ]}
                                        >
                                            {size.size}
                                        </Text>
                                    </TouchableOpacity>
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

                    <TouchableOpacity
                        style={[
                            styles.addButton,
                            (isAdding || !availableSizes.length) &&
                                styles.disabledButton
                        ]}
                        disabled={isAdding || !availableSizes.length}
                        onPress={() => void handleAddToCart(item)}
                        activeOpacity={0.8}
                    >
                        {isAdding ? (
                            <ActivityIndicator
                                size="small"
                                color="#FFFFFF"
                            />
                        ) : (
                            <>
                                <Ionicons
                                    name="bag-add-outline"
                                    size={16}
                                    color="#FFFFFF"
                                />
                                <Text style={styles.addButtonText}>
                                    ADD TO CART
                                </Text>
                            </>
                        )}
                    </TouchableOpacity>

                    <View style={styles.feedbackContainer}>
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

    const selectedSortLabel =
        SORT_OPTIONS.find((option) => option.value === sort)?.label ||
        "Featured";

    return (
        <View style={styles.container}>
            <View style={styles.topHeader}>
                <View>
                    <Text style={styles.eyebrow}>A7 / COLLECTION</Text>
                    <Text style={styles.heading}>Shop Collection</Text>
                </View>

                <TouchableOpacity
                    style={styles.cartIcon}
                    onPress={() => router.push("/cart" as never)}
                >
                    <Ionicons
                        name="bag-outline"
                        size={23}
                        color="#171717"
                    />
                </TouchableOpacity>
            </View>

            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.categoryList}
            >
                <TouchableOpacity
                    style={[
                        styles.categoryButton,
                        selectedCategory === "all" &&
                            styles.activeCategoryButton
                    ]}
                    onPress={() => setSelectedCategory("all")}
                >
                    <Text
                        style={[
                            styles.categoryText,
                            selectedCategory === "all" &&
                                styles.activeCategoryText
                        ]}
                    >
                        ALL PRODUCTS
                    </Text>
                </TouchableOpacity>

                {categories.map((category) => {
                    const active = selectedCategory === category._id;

                    return (
                        <TouchableOpacity
                            key={category._id}
                            style={[
                                styles.categoryButton,
                                active && styles.activeCategoryButton
                            ]}
                            onPress={() =>
                                setSelectedCategory(category._id)
                            }
                        >
                            <Text
                                style={[
                                    styles.categoryText,
                                    active && styles.activeCategoryText
                                ]}
                            >
                                {category.name.toUpperCase()}
                            </Text>
                        </TouchableOpacity>
                    );
                })}
            </ScrollView>

            <View style={styles.filters}>
                <View style={styles.searchContainer}>
                    <Ionicons
                        name="search-outline"
                        size={19}
                        color="#999999"
                    />

                    <TextInput
                        value={search}
                        onChangeText={setSearch}
                        placeholder="Search products..."
                        placeholderTextColor="#999999"
                        style={styles.searchInput}
                        returnKeyType="search"
                    />

                    {!!search && (
                        <TouchableOpacity
                            onPress={() => setSearch("")}
                        >
                            <Ionicons
                                name="close-circle"
                                size={19}
                                color="#888888"
                            />
                        </TouchableOpacity>
                    )}
                </View>

                <TouchableOpacity
                    style={styles.sortButton}
                    onPress={() => setShowSort(true)}
                >
                    <Ionicons
                        name="options-outline"
                        size={18}
                        color="#171717"
                    />
                    <Text style={styles.sortButtonText}>
                        SORT
                    </Text>
                </TouchableOpacity>
            </View>

            {!!wishlistMessage && (
                <Text style={styles.wishlistMessage}>{wishlistMessage}</Text>
            )}

            <View style={styles.resultBar}>
                <Text style={styles.resultText}>
                    {loading
                        ? "Loading collection..."
                        : `Showing ${filteredProducts.length} of ${products.length} pieces`}
                </Text>

                {(selectedCategory !== "all" ||
                    search ||
                    sort !== "featured") && (
                    <TouchableOpacity onPress={clearFilters}>
                        <Text style={styles.clearText}>
                            CLEAR FILTERS
                        </Text>
                    </TouchableOpacity>
                )}
            </View>

            {error ? (
                <View style={styles.stateContainer}>
                    <Ionicons
                        name="alert-circle-outline"
                        size={42}
                        color="#C45B50"
                    />
                    <Text style={styles.stateTitle}>
                        Unable to load collection
                    </Text>
                    <Text style={styles.stateDescription}>
                        {error}
                    </Text>
                    <TouchableOpacity
                        style={styles.retryButton}
                        onPress={() => setRetryKey((value) => value + 1)}
                    >
                        <Text style={styles.retryButtonText}>
                            TRY AGAIN
                        </Text>
                    </TouchableOpacity>
                </View>
            ) : loading ? (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator
                        size="large"
                        color="#B39662"
                    />
                    <Text style={styles.loadingText}>
                        Loading A7 collection...
                    </Text>
                </View>
            ) : filteredProducts.length > 0 ? (
                <FlatList
                    key="shop-products"
                    data={filteredProducts}
                    renderItem={renderProduct}
                    keyExtractor={(item) => item._id}
                    numColumns={2}
                    showsVerticalScrollIndicator={false}
                    columnWrapperStyle={styles.productRow}
                    contentContainerStyle={styles.productList}
                />
            ) : (
                <View style={styles.stateContainer}>
                    <Ionicons
                        name="search-outline"
                        size={42}
                        color="#999999"
                    />
                    <Text style={styles.stateTitle}>
                        No products found.
                    </Text>
                    <Text style={styles.stateDescription}>
                        Try changing your search or category.
                    </Text>
                    <TouchableOpacity
                        style={styles.retryButton}
                        onPress={clearFilters}
                    >
                        <Text style={styles.retryButtonText}>
                            CLEAR FILTERS
                        </Text>
                    </TouchableOpacity>
                </View>
            )}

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

                        <Text style={styles.currentSort}>
                            Current: {selectedSortLabel}
                        </Text>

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
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#FFFFFF"
    },
    topHeader: {
        paddingHorizontal: 19,
        paddingTop: 17,
        paddingBottom: 19,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        borderBottomWidth: 1,
        borderBottomColor: "#EEEEEE"
    },
    eyebrow: {
        color: "#999999",
        fontSize: 9,
        fontWeight: "700",
        letterSpacing: 2.5
    },
    heading: {
        color: "#171717",
        fontSize: 26,
        fontWeight: "600",
        marginTop: 8
    },
    cartIcon: {
        width: 43,
        height: 43,
        borderWidth: 1,
        borderColor: "#E8E8E8",
        justifyContent: "center",
        alignItems: "center"
    },
    categoryList: {
        paddingHorizontal: 17,
        paddingVertical: 15,
        gap: 9
    },
    categoryButton: {
        borderWidth: 1,
        borderColor: "#E5E5E5",
        paddingHorizontal: 15,
        paddingVertical: 11
    },
    activeCategoryButton: {
        backgroundColor: "#171715",
        borderColor: "#171715"
    },
    categoryText: {
        color: "#777777",
        fontSize: 9,
        fontWeight: "700",
        letterSpacing: 1
    },
    activeCategoryText: {
        color: "#FFFFFF"
    },
    filters: {
        paddingHorizontal: 17,
        flexDirection: "row",
        alignItems: "center",
        gap: 9,
        marginBottom: 15
    },
    searchContainer: {
        flex: 1,
        height: 45,
        borderWidth: 1,
        borderColor: "#E5E5E5",
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 11,
        gap: 9
    },
    searchInput: {
        flex: 1,
        fontSize: 12,
        color: "#171717",
        paddingVertical: 0
    },
    sortButton: {
        height: 45,
        borderWidth: 1,
        borderColor: "#E5E5E5",
        paddingHorizontal: 12,
        flexDirection: "row",
        alignItems: "center",
        gap: 7
    },
    sortButtonText: {
        color: "#171717",
        fontSize: 9,
        fontWeight: "700",
        letterSpacing: 1
    },
    resultBar: {
        paddingHorizontal: 18,
        paddingBottom: 14,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between"
    },
    resultText: {
        color: "#888888",
        fontSize: 10
    },
    clearText: {
        color: "#171717",
        fontSize: 9,
        fontWeight: "700",
        letterSpacing: 1,
        textDecorationLine: "underline"
    },
    productList: {
        paddingHorizontal: 14,
        paddingBottom: 35
    },
    productRow: {
        justifyContent: "space-between",
        gap: 10
    },
    productCard: {
        width: "48.5%",
        marginBottom: 28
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
        color: "#99948A",
        fontSize: 10,
        letterSpacing: 2
    },
    featuredBadge: {
        position: "absolute",
        top: 9,
        left: 8,
        backgroundColor: "#FFFFFF",
        paddingHorizontal: 8,
        paddingVertical: 6
    },
    featuredText: {
        color: "#171717",
        fontSize: 8,
        fontWeight: "700",
        letterSpacing: 1
    },
    wishlistButton: {
        position: "absolute",
        top: 9,
        right: 9,
        width: 40,
        height: 40,
        borderRadius: 22,
        backgroundColor: "rgba(255,255,255,0.97)",
        borderWidth: 1,
        borderColor: "rgba(23,23,23,0.07)",
        alignItems: "center",
        justifyContent: "center",
        elevation: 4,
        shadowColor: "#000000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.14,
        shadowRadius: 5
    },
    wishlistButtonActive: {
        backgroundColor: "#FFF1F2",
        borderColor: "#FECDD3"
    },
    wishlistMessage: {
        color: "#DC2626",
        fontSize: 10,
        paddingHorizontal: 18,
        paddingBottom: 10
    },
    imageArrow: {
        position: "absolute",
        right: 8,
        bottom: 8,
        width: 31,
        height: 31,
        borderRadius: 20,
        backgroundColor: "#FFFFFF",
        alignItems: "center",
        justifyContent: "center"
    },
    productInfo: {
        paddingTop: 12
    },
    productCategory: {
        color: "#999999",
        fontSize: 8,
        fontWeight: "700",
        letterSpacing: 1.3
    },
    productName: {
        color: "#171717",
        fontSize: 12,
        fontWeight: "500",
        marginTop: 7,
        lineHeight: 18,
        minHeight: 36
    },
    priceRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        marginTop: 8,
        flexWrap: "wrap"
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
    sizeHeader: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        marginTop: 17,
        marginBottom: 9
    },
    sizeLabel: {
        color: "#777777",
        fontSize: 8,
        fontWeight: "700",
        letterSpacing: 1
    },
    availableText: {
        color: "#999999",
        fontSize: 7,
        letterSpacing: 0.5
    },
    sizeOptions: {
        gap: 6,
        paddingBottom: 3
    },
    sizeOption: {
        minWidth: 34,
        height: 32,
        paddingHorizontal: 8,
        borderWidth: 1,
        borderColor: "#E5E5E5",
        alignItems: "center",
        justifyContent: "center"
    },
    selectedSizeOption: {
        backgroundColor: "#171715",
        borderColor: "#171715"
    },
    sizeOptionText: {
        color: "#555555",
        fontSize: 10,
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
        color: "#B45C54",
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
        backgroundColor: "#BDBDBD"
    },
    addButtonText: {
        color: "#FFFFFF",
        fontSize: 9,
        fontWeight: "700",
        letterSpacing: 1
    },
    feedbackContainer: {
        minHeight: 29,
        paddingTop: 7
    },
    feedbackText: {
        fontSize: 9,
        lineHeight: 14
    },
    successText: {
        color: "#287A4B"
    },
    errorText: {
        color: "#C04C43"
    },
    loadingContainer: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        gap: 10
    },
    loadingText: {
        color: "#888888",
        fontSize: 12,
        marginTop: 10
    },
    stateContainer: {
        flex: 1,
        minHeight: 350,
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: 25
    },
    stateTitle: {
        color: "#171717",
        fontSize: 19,
        fontWeight: "600",
        marginTop: 16
    },
    stateDescription: {
        color: "#777777",
        fontSize: 12,
        textAlign: "center",
        lineHeight: 20,
        marginTop: 9
    },
    retryButton: {
        borderWidth: 1,
        borderColor: "#171717",
        paddingHorizontal: 23,
        paddingVertical: 13,
        marginTop: 22
    },
    retryButtonText: {
        color: "#171717",
        fontSize: 10,
        fontWeight: "700",
        letterSpacing: 1
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: "rgba(0,0,0,0.45)",
        justifyContent: "center",
        paddingHorizontal: 24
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
    currentSort: {
        color: "#999999",
        fontSize: 10,
        marginTop: 12,
        marginBottom: 5
    },
    sortOption: {
        minHeight: 49,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        borderBottomWidth: 1,
        borderBottomColor: "#F0F0F0"
    },
    sortOptionText: {
        color: "#777777",
        fontSize: 12
    },
    selectedSortText: {
        color: "#171717",
        fontWeight: "700"
    }
});