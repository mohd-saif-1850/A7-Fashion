import { useCallback, useEffect, useMemo, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    FlatList,
    Image,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../../context/AuthContext";
import api from "../../services/api";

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

interface ICategory {
    _id: string;
    name: string;
    slug: string;
}

interface IProduct {
    _id: string;
    name: string;
    slug: string;
    brand?: string;
    color?: string;
    price: number;
    originalPrice?: number;
    description?: string;
    category: ICategory | string;
    media?: IProductMedia[];
    images?: string[];
    sizes: IProductSize[];
    material?: string;
    design?: string;
    fabric?: string;
    fit?: string;
    isActive: boolean;
    isFeatured?: boolean;
}

const getImageUrl = (media: IProductMedia) =>
    media.url || media.secure_url || media.secureUrl || "";

const getProductImages = (product: IProduct) => {
    const mediaImages = (product.media || [])
        .filter((item) => item.resourceType !== "video")
        .map(getImageUrl)
        .filter(Boolean);

    const legacyImages = (product.images || []).filter(Boolean);

    return [...new Set([...mediaImages, ...legacyImages])];
};

const getCategoryId = (category: IProduct["category"]) =>
    typeof category === "object" && category !== null
        ? category._id
        : category;

const getCategoryName = (category: IProduct["category"]) =>
    typeof category === "object" && category !== null
        ? category.name
        : "A7 COLLECTION";

const formatPrice = (price: number) =>
    new Intl.NumberFormat("en-IN", {
        maximumFractionDigits: 0
    }).format(price);

const getColorHex = (color?: string) => {
    const value = (color || "").trim().toLowerCase();

    const colors: Record<string, string> = {
        black: "#111111",
        white: "#FFFFFF",
        red: "#DC2626",
        blue: "#2563EB",
        navy: "#1E3A5F",
        "navy blue": "#1E3A5F",
        green: "#15803D",
        olive: "#65743A",
        "olive green": "#65743A",
        beige: "#D6C2A1",
        cream: "#F5EEDC",
        brown: "#795548",
        grey: "#9CA3AF",
        gray: "#9CA3AF",
        pink: "#EC4899",
        yellow: "#EAB308",
        orange: "#EA580C",
        purple: "#9333EA",
        maroon: "#800000",
        charcoal: "#364152",
        "off white": "#F8F5ED"
    };

    if (value.startsWith("#")) return value;

    return colors[value] || "#D4D4D4";
};

const getDiscount = (price: number, originalPrice?: number) => {
    if (!originalPrice || originalPrice <= price) return 0;

    return Math.round(
        ((originalPrice - price) / originalPrice) * 100
    );
};

const extractProduct = (data: any): IProduct | null =>
    data?.product ||
    data?.data?.product ||
    (data?.data?._id ? data.data : null) ||
    (data?._id ? data : null);

const ProductScreen = () => {
    const { slug } = useLocalSearchParams<{ slug: string }>();
    const router = useRouter();
    const { accessToken, isAuthenticated } = useAuth();

    const [product, setProduct] = useState<IProduct | null>(null);
    const [relatedProducts, setRelatedProducts] = useState<IProduct[]>([]);
    const [colorVariants, setColorVariants] = useState<IProduct[]>([]);
    const [selectedImage, setSelectedImage] = useState(0);
    const [selectedSize, setSelectedSize] = useState("");
    const [quantity, setQuantity] = useState(1);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [adding, setAdding] = useState(false);
    const [buying, setBuying] = useState(false);
    const [feedback, setFeedback] = useState("");
    const [activeTab, setActiveTab] = useState<"description" | "details">("description");
    const [wishlist, setWishlist] = useState(false);

    const authConfig = useMemo(() => ({
        headers: accessToken
            ? { Authorization: `Bearer ${accessToken}` }
            : {}
    }), [accessToken]);

    const loadProduct = useCallback(async () => {
        if (!slug) {
            setError("Product could not be found.");
            setLoading(false);
            return;
        }

        try {
            setLoading(true);
            setError("");

            const response = await api.get(
                "/products/get-all-product",
                {
                    params: {
                        page: 1,
                        limit: 100
                    }
                }
            );

            const allProducts: IProduct[] =
                response.data?.products ||
                response.data?.data?.products ||
                [];

            let currentProduct = allProducts.find(
                (item) =>
                    item.slug === slug ||
                    item._id === slug
            );

            if (!currentProduct) {
                throw new Error("This product is unavailable.");
            }

            try {
                const detailResponse = await api.get(
                    `/products/get-product/${currentProduct._id}`
                );

                currentProduct =
                    extractProduct(detailResponse.data) || currentProduct;
            } catch {
                currentProduct = currentProduct;
            }

            if (currentProduct.isActive === false) {
                throw new Error("This product is no longer available.");
            }

            setProduct(currentProduct);

            const currentCategoryId = getCategoryId(
                currentProduct.category
            );

            try {
                const variantsResponse = await api.get(
                    `/products/get-product-variants/${currentProduct._id}`
                );

                setColorVariants(
                    variantsResponse.data?.variants ||
                    variantsResponse.data?.data?.variants ||
                    [currentProduct]
                );
            } catch {
                setColorVariants([currentProduct]);
            }

            setRelatedProducts(
                allProducts
                    .filter(
                        (item) =>
                            item._id !== currentProduct._id &&
                            item.isActive !== false &&
                            getCategoryId(item.category) === currentCategoryId &&
                            item.name.trim().toLowerCase() !==
                                currentProduct!.name.trim().toLowerCase()
                    )
                    .slice(0, 8)
            );

            setSelectedImage(0);
            setSelectedSize("");
            setQuantity(1);
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to load this product."
            );
        } finally {
            setLoading(false);
        }
    }, [slug]);

    useEffect(() => {
        void loadProduct();
    }, [loadProduct]);

    const images = useMemo(
        () => product ? getProductImages(product) : [],
        [product]
    );

    const availableSizes = useMemo(
        () =>
            (product?.sizes || []).filter(
                (item) => item.stock > 0
            ),
        [product]
    );

    const selectedSizeData = availableSizes.find(
        (item) => item.size === selectedSize
    );

    const maximumQuantity = selectedSizeData?.stock || 1;

    const discount = product
        ? getDiscount(product.price, product.originalPrice)
        : 0;

    const changeQuantity = (amount: number) => {
        setQuantity((previous) =>
            Math.min(
                maximumQuantity,
                Math.max(1, previous + amount)
            )
        );
    };

    const handleAddToCart = async (buyNow = false) => {
        if (!product) return;

        if (!selectedSize) {
            Alert.alert("Select size", "Please select your size first.");
            return;
        }

        if (!isAuthenticated || !accessToken) {
            Alert.alert(
                "Login required",
                "Please login to add products to your cart.",
                [
                    { text: "Cancel", style: "cancel" },
                    {
                        text: "Login",
                        onPress: () => router.push("/login" as never)
                    }
                ]
            );
            return;
        }

        try {
            setAdding(!buyNow);
            setBuying(buyNow);
            setFeedback("");

            const response = await api.post(
                "/cart/add-to-cart",
                {
                    productId: product._id,
                    size: selectedSize,
                    quantity
                },
                authConfig
            );

            if (!response.data?.success) {
                throw new Error(
                    response.data?.message ||
                    "Unable to add this product."
                );
            }

            if (buyNow) {
                router.push("/cart" as never);
            } else {
                setFeedback("Added to your shopping bag successfully.");
                Alert.alert(
                    "Added to bag",
                    "Your product has been added to your shopping bag.",
                    [
                        { text: "Continue shopping" },
                        {
                            text: "View cart",
                            onPress: () => router.push("/cart" as never)
                        }
                    ]
                );
            }
        } catch (err: any) {
            if (err?.response?.status === 401) {
                Alert.alert(
                    "Session expired",
                    "Please login again to continue.",
                    [
                        { text: "Cancel", style: "cancel" },
                        {
                            text: "Login",
                            onPress: () => router.push("/login" as never)
                        }
                    ]
                );
            } else {
                const message =
                    err?.response?.data?.message ||
                    err?.message ||
                    "Something went wrong.";

                setFeedback(message);
                Alert.alert("Unable to add product", message);
            }
        } finally {
            setAdding(false);
            setBuying(false);
        }
    };

    const openProduct = (item: IProduct) => {
        router.push(`/product/${item.slug || item._id}` as never);
    };

    if (loading) {
        return (
            <View style={styles.center}>
                <ActivityIndicator size="large" color="#171717" />
                <Text style={styles.loadingText}>LOADING PRODUCT</Text>
            </View>
        );
    }

    if (error || !product) {
        return (
            <View style={styles.center}>
                <Text style={styles.errorTitle}>Product unavailable</Text>
                <Text style={styles.errorText}>
                    {error || "We couldn't find this product."}
                </Text>
                <Pressable
                    style={styles.blackButton}
                    onPress={() => router.replace("/shop" as never)}
                >
                    <Text style={styles.blackButtonText}>BACK TO SHOP</Text>
                </Pressable>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.scrollContent}
            >
                <View style={styles.breadcrumb}>
                    <Pressable onPress={() => router.replace("/")}>
                        <Text style={styles.breadcrumbText}>HOME</Text>
                    </Pressable>
                    <Ionicons name="chevron-forward" size={12} color="#A3A3A3" />
                    <Pressable onPress={() => router.push("/shop" as never)}>
                        <Text style={styles.breadcrumbText}>SHOP</Text>
                    </Pressable>
                    <Ionicons name="chevron-forward" size={12} color="#A3A3A3" />
                    <Text style={styles.breadcrumbCurrent} numberOfLines={1}>
                        {product.name}
                    </Text>
                </View>

                <View style={styles.gallery}>
                    <View style={styles.mainImageContainer}>
                        {images.length > 0 ? (
                            <Image
                                source={{ uri: images[selectedImage] || images[0] }}
                                style={styles.mainImage}
                                resizeMode="cover"
                            />
                        ) : (
                            <View style={styles.imagePlaceholder}>
                                <Text style={styles.placeholderText}>A7 FASHION</Text>
                            </View>
                        )}

                        {discount > 0 && (
                            <View style={styles.discountBadge}>
                                <Text style={styles.discountText}>
                                    {discount}% OFF
                                </Text>
                            </View>
                        )}

                        <Pressable
                            style={styles.wishlistButton}
                            onPress={() => setWishlist((value) => !value)}
                        >
                            <Ionicons
                                name={wishlist ? "heart" : "heart-outline"}
                                size={22}
                                color={wishlist ? "#DC2626" : "#171717"}
                            />
                        </Pressable>

                        {images.length > 1 && (
                            <>
                                <Pressable
                                    style={[styles.imageArrow, styles.imageArrowLeft]}
                                    onPress={() =>
                                        setSelectedImage((index) =>
                                            index === 0 ? images.length - 1 : index - 1
                                        )
                                    }
                                >
                                    <Ionicons name="chevron-back" size={20} color="#171717" />
                                </Pressable>

                                <Pressable
                                    style={[styles.imageArrow, styles.imageArrowRight]}
                                    onPress={() =>
                                        setSelectedImage((index) =>
                                            (index + 1) % images.length
                                        )
                                    }
                                >
                                    <Ionicons name="chevron-forward" size={20} color="#171717" />
                                </Pressable>
                            </>
                        )}

                        <View style={styles.imageCounter}>
                            <Text style={styles.imageCounterText}>
                                {images.length > 0 ? selectedImage + 1 : 0} / {images.length}
                            </Text>
                        </View>
                    </View>

                    {images.length > 1 && (
                        <FlatList
                            horizontal
                            data={images}
                            keyExtractor={(item, index) => `${item}-${index}`}
                            showsHorizontalScrollIndicator={false}
                            contentContainerStyle={styles.thumbnailList}
                            renderItem={({ item, index }) => (
                                <Pressable
                                    onPress={() => setSelectedImage(index)}
                                    style={[
                                        styles.thumbnail,
                                        selectedImage === index && styles.thumbnailActive
                                    ]}
                                >
                                    <Image
                                        source={{ uri: item }}
                                        style={styles.thumbnailImage}
                                        resizeMode="cover"
                                    />
                                </Pressable>
                            )}
                        />
                    )}
                </View>

                <View style={styles.details}>
                    <Text style={styles.categoryLabel}>
                        {getCategoryName(product.category).toUpperCase()}
                    </Text>

                    {product.brand ? (
                        <Text style={styles.brand}>
                            {product.brand.toUpperCase()}
                        </Text>
                    ) : null}

                    <Text style={styles.productName}>{product.name}</Text>

                    {product.isFeatured && (
                        <View style={styles.featuredBadge}>
                            <Text style={styles.featuredText}>
                                FEATURED COLLECTION
                            </Text>
                        </View>
                    )}

                    <View style={styles.priceRow}>
                        <Text style={styles.price}>
                            ₹{formatPrice(product.price)}
                        </Text>

                        {!!product.originalPrice &&
                            product.originalPrice > product.price && (
                                <>
                                    <Text style={styles.originalPrice}>
                                        ₹{formatPrice(product.originalPrice)}
                                    </Text>
                                    <Text style={styles.savingText}>
                                        SAVE ₹{formatPrice(
                                            product.originalPrice - product.price
                                        )}
                                    </Text>
                                </>
                            )}
                    </View>

                    <Text style={styles.taxText}>
                        Inclusive of all applicable taxes
                    </Text>

                    {colorVariants.length > 1 && (
                        <View style={styles.section}>
                            <View style={styles.sectionHeading}>
                                <Text style={styles.sectionTitle}>SELECT COLOUR</Text>
                                <Text style={styles.selectedColor}>
                                    {product.color || ""}
                                </Text>
                            </View>

                            <View style={styles.colorList}>
                                {colorVariants.map((variant) => {
                                    const active = variant._id === product._id;

                                    return (
                                        <Pressable
                                            key={variant._id}
                                            style={[
                                                styles.colorOption,
                                                active && styles.colorOptionActive
                                            ]}
                                            onPress={() => openProduct(variant)}
                                        >
                                            <View
                                                style={[
                                                    styles.colorCircle,
                                                    { backgroundColor: getColorHex(variant.color) }
                                                ]}
                                            />
                                            <Text style={styles.colorName}>
                                                {variant.color || "Colour"}
                                            </Text>
                                        </Pressable>
                                    );
                                })}
                            </View>
                        </View>
                    )}

                    <View style={styles.separator} />

                    <View style={styles.section}>
                        <View style={styles.sectionHeading}>
                            <Text style={styles.sectionTitle}>SELECT YOUR SIZE</Text>
                            <Text style={styles.selectedColor}>
                                {availableSizes.length} available
                            </Text>
                        </View>

                        <View style={styles.sizeList}>
                            {(product.sizes || []).map((item) => {
                                const available = item.stock > 0;
                                const active = selectedSize === item.size;

                                return (
                                    <Pressable
                                        key={item.size}
                                        disabled={!available}
                                        onPress={() => {
                                            setSelectedSize(item.size);
                                            setQuantity(1);
                                            setFeedback("");
                                        }}
                                        style={[
                                            styles.sizeButton,
                                            active && styles.sizeButtonActive,
                                            !available && styles.sizeButtonDisabled
                                        ]}
                                    >
                                        <Text
                                            style={[
                                                styles.sizeText,
                                                active && styles.sizeTextActive,
                                                !available && styles.sizeTextDisabled
                                            ]}
                                        >
                                            {item.size}
                                        </Text>
                                        {!available && (
                                            <View style={styles.unavailableLine} />
                                        )}
                                    </Pressable>
                                );
                            })}
                        </View>

                        {selectedSizeData && (
                            <Text style={styles.stockText}>
                                {selectedSizeData.stock} available in size {selectedSize}
                            </Text>
                        )}
                    </View>

                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>QUANTITY</Text>

                        <View style={styles.quantityContainer}>
                            <Pressable
                                style={styles.quantityButton}
                                disabled={quantity <= 1}
                                onPress={() => changeQuantity(-1)}
                            >
                                <Ionicons
                                    name="remove"
                                    size={19}
                                    color={quantity <= 1 ? "#C4C4C4" : "#171717"}
                                />
                            </Pressable>

                            <Text style={styles.quantityText}>{quantity}</Text>

                            <Pressable
                                style={styles.quantityButton}
                                disabled={!selectedSizeData || quantity >= maximumQuantity}
                                onPress={() => changeQuantity(1)}
                            >
                                <Ionicons
                                    name="add"
                                    size={19}
                                    color={
                                        !selectedSizeData || quantity >= maximumQuantity
                                            ? "#C4C4C4"
                                            : "#171717"
                                    }
                                />
                            </Pressable>
                        </View>
                    </View>

                    <View style={styles.actionButtons}>
                        <Pressable
                            style={[
                                styles.addButton,
                                (!selectedSize || adding || buying || !availableSizes.length) &&
                                    styles.buttonDisabled
                            ]}
                            disabled={
                                !selectedSize ||
                                adding ||
                                buying ||
                                !availableSizes.length
                            }
                            onPress={() => void handleAddToCart(false)}
                        >
                            {adding ? (
                                <ActivityIndicator color="#FFFFFF" />
                            ) : (
                                <>
                                    <Ionicons name="bag-add-outline" size={18} color="#FFFFFF" />
                                    <Text style={styles.addButtonText}>ADD TO BAG</Text>
                                </>
                            )}
                        </Pressable>

                        <Pressable
                            style={[
                                styles.buyButton,
                                (!selectedSize || adding || buying || !availableSizes.length) &&
                                    styles.buttonDisabled
                            ]}
                            disabled={
                                !selectedSize ||
                                adding ||
                                buying ||
                                !availableSizes.length
                            }
                            onPress={() => void handleAddToCart(true)}
                        >
                            {buying ? (
                                <ActivityIndicator color="#171717" />
                            ) : (
                                <Text style={styles.buyButtonText}>BUY NOW</Text>
                            )}
                        </Pressable>
                    </View>

                    {!!feedback && (
                        <Text style={styles.feedback}>{feedback}</Text>
                    )}

                    <View style={styles.promiseContainer}>
                        <View style={styles.promiseRow}>
                            <Ionicons name="car-outline" size={21} color="#737373" />
                            <View style={styles.promiseContent}>
                                <Text style={styles.promiseTitle}>
                                    Delivery information
                                </Text>
                                <Text style={styles.promiseDescription}>
                                    Shipping options and availability are shown during checkout.
                                </Text>
                            </View>
                        </View>

                        <View style={styles.promiseRow}>
                            <Ionicons name="shield-checkmark-outline" size={21} color="#737373" />
                            <View style={styles.promiseContent}>
                                <Text style={styles.promiseTitle}>Secure shopping</Text>
                                <Text style={styles.promiseDescription}>
                                    Your order is processed through our secure checkout.
                                </Text>
                            </View>
                        </View>
                    </View>

                    <View style={styles.tabs}>
                        <Pressable
                            style={[
                                styles.tab,
                                activeTab === "description" && styles.activeTab
                            ]}
                            onPress={() => setActiveTab("description")}
                        >
                            <Text
                                style={[
                                    styles.tabText,
                                    activeTab === "description" && styles.activeTabText
                                ]}
                            >
                                DESCRIPTION
                            </Text>
                        </Pressable>

                        <Pressable
                            style={[
                                styles.tab,
                                activeTab === "details" && styles.activeTab
                            ]}
                            onPress={() => setActiveTab("details")}
                        >
                            <Text
                                style={[
                                    styles.tabText,
                                    activeTab === "details" && styles.activeTabText
                                ]}
                            >
                                PRODUCT DETAILS
                            </Text>
                        </Pressable>
                    </View>

                    {activeTab === "description" ? (
                        <Text style={styles.description}>
                            {product.description ||
                                "Explore this piece from the A7 FASHION collection."}
                        </Text>
                    ) : (
                        <View style={styles.detailRows}>
                            {[
                                ["Brand", product.brand],
                                ["Category", getCategoryName(product.category)],
                                ["Color", product.color],
                                ["Material", product.material],
                                ["Fabric", product.fabric],
                                ["Design", product.design],
                                ["Fit", product.fit],
                                [
                                    "Available sizes",
                                    availableSizes.map((item) => item.size).join(", ")
                                ]
                            ]
                                .filter((item) => Boolean(item[1]))
                                .map(([label, value]) => (
                                    <View style={styles.detailRow} key={String(label)}>
                                        <Text style={styles.detailLabel}>{label}</Text>
                                        <Text style={styles.detailValue}>{value}</Text>
                                    </View>
                                ))}
                        </View>
                    )}
                </View>

                {relatedProducts.length > 0 && (
                    <View style={styles.relatedSection}>
                        <Text style={styles.relatedEyebrow}>
                            COMPLETE YOUR COLLECTION
                        </Text>
                        <Text style={styles.relatedTitle}>
                            More from {getCategoryName(product.category)}
                        </Text>
                        <Text style={styles.relatedDescription}>
                            Discover more pieces from this collection.
                        </Text>

                        <View style={styles.relatedGrid}>
                            {relatedProducts.map((item) => {
                                const image = getProductImages(item)[0];
                                const itemDiscount = getDiscount(
                                    item.price,
                                    item.originalPrice
                                );

                                return (
                                    <Pressable
                                        key={item._id}
                                        style={styles.relatedCard}
                                        onPress={() => openProduct(item)}
                                    >
                                        <View style={styles.relatedImageContainer}>
                                            {image ? (
                                                <Image
                                                    source={{ uri: image }}
                                                    style={styles.relatedImage}
                                                    resizeMode="cover"
                                                />
                                            ) : (
                                                <View style={styles.imagePlaceholder}>
                                                    <Text style={styles.placeholderText}>
                                                        A7 FASHION
                                                    </Text>
                                                </View>
                                            )}

                                            {itemDiscount > 0 && (
                                                <View style={styles.relatedDiscount}>
                                                    <Text style={styles.relatedDiscountText}>
                                                        {itemDiscount}% OFF
                                                    </Text>
                                                </View>
                                            )}
                                        </View>

                                        <Text style={styles.relatedCategory} numberOfLines={1}>
                                            {getCategoryName(item.category).toUpperCase()}
                                        </Text>

                                        <Text style={styles.relatedName} numberOfLines={2}>
                                            {item.name}
                                        </Text>

                                        <View style={styles.relatedPriceRow}>
                                            <Text style={styles.relatedPrice}>
                                                ₹{formatPrice(item.price)}
                                            </Text>

                                            {!!item.originalPrice &&
                                                item.originalPrice > item.price && (
                                                    <Text style={styles.relatedOriginalPrice}>
                                                        ₹{formatPrice(item.originalPrice)}
                                                    </Text>
                                                )}
                                        </View>
                                    </Pressable>
                                );
                            })}
                        </View>
                    </View>
                )}

                <View style={styles.footer}>
                    <Text style={styles.footerBrand}>A7 FASHION</Text>
                    <Text style={styles.footerDescription}>
                        Designed for everyday confidence.
                    </Text>
                </View>
            </ScrollView>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#FFFFFF"
    },
    scrollContent: {
        paddingBottom: 40
    },
    center: {
        flex: 1,
        backgroundColor: "#FFFFFF",
        alignItems: "center",
        justifyContent: "center",
        padding: 25
    },
    loadingText: {
        marginTop: 15,
        fontSize: 10,
        letterSpacing: 2,
        color: "#737373"
    },
    errorTitle: {
        fontSize: 23,
        fontWeight: "600",
        color: "#171717"
    },
    errorText: {
        marginTop: 10,
        fontSize: 13,
        color: "#737373",
        textAlign: "center"
    },
    blackButton: {
        marginTop: 25,
        paddingHorizontal: 25,
        paddingVertical: 15,
        backgroundColor: "#171717"
    },
    blackButtonText: {
        color: "#FFFFFF",
        fontSize: 11,
        fontWeight: "600",
        letterSpacing: 1
    },
    breadcrumb: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        paddingHorizontal: 18,
        paddingTop: 15,
        paddingBottom: 18
    },
    breadcrumbText: {
        fontSize: 9,
        color: "#737373",
        letterSpacing: 0.8
    },
    breadcrumbCurrent: {
        flex: 1,
        fontSize: 9,
        color: "#171717"
    },
    gallery: {
        backgroundColor: "#F3F2EE"
    },
    mainImageContainer: {
        width: "100%",
        aspectRatio: 4 / 5,
        backgroundColor: "#F3F2EE",
        position: "relative"
    },
    mainImage: {
        width: "100%",
        height: "100%"
    },
    imagePlaceholder: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#F1F0EC"
    },
    placeholderText: {
        fontSize: 12,
        letterSpacing: 3,
        color: "#A3A3A3"
    },
    discountBadge: {
        position: "absolute",
        top: 15,
        left: 15,
        backgroundColor: "#171717",
        paddingHorizontal: 12,
        paddingVertical: 9
    },
    discountText: {
        color: "#FFFFFF",
        fontSize: 9,
        fontWeight: "700",
        letterSpacing: 1
    },
    wishlistButton: {
        position: "absolute",
        top: 14,
        right: 14,
        width: 42,
        height: 42,
        borderRadius: 22,
        backgroundColor: "#FFFFFF",
        alignItems: "center",
        justifyContent: "center"
    },
    imageArrow: {
        position: "absolute",
        top: "48%",
        width: 38,
        height: 38,
        borderRadius: 20,
        backgroundColor: "#FFFFFF",
        alignItems: "center",
        justifyContent: "center"
    },
    imageArrowLeft: {
        left: 12
    },
    imageArrowRight: {
        right: 12
    },
    imageCounter: {
        position: "absolute",
        bottom: 14,
        right: 14,
        backgroundColor: "rgba(0,0,0,0.65)",
        paddingHorizontal: 10,
        paddingVertical: 6
    },
    imageCounterText: {
        color: "#FFFFFF",
        fontSize: 10
    },
    thumbnailList: {
        paddingHorizontal: 12,
        paddingVertical: 12,
        gap: 9
    },
    thumbnail: {
        width: 58,
        height: 72,
        borderWidth: 1,
        borderColor: "transparent"
    },
    thumbnailActive: {
        borderColor: "#171717"
    },
    thumbnailImage: {
        width: "100%",
        height: "100%"
    },
    details: {
        paddingHorizontal: 20,
        paddingTop: 25
    },
    categoryLabel: {
        fontSize: 10,
        fontWeight: "600",
        letterSpacing: 2,
        color: "#737373"
    },
    brand: {
        marginTop: 18,
        fontSize: 11,
        fontWeight: "600",
        letterSpacing: 1.5,
        color: "#737373"
    },
    productName: {
        marginTop: 8,
        fontSize: 25,
        lineHeight: 33,
        fontWeight: "500",
        color: "#171717"
    },
    featuredBadge: {
        alignSelf: "flex-start",
        marginTop: 15,
        paddingHorizontal: 12,
        paddingVertical: 9,
        backgroundColor: "#F5F4F0"
    },
    featuredText: {
        fontSize: 9,
        fontWeight: "600",
        letterSpacing: 1,
        color: "#525252"
    },
    priceRow: {
        flexDirection: "row",
        flexWrap: "wrap",
        alignItems: "center",
        gap: 10,
        marginTop: 24
    },
    price: {
        fontSize: 25,
        fontWeight: "700",
        color: "#171717"
    },
    originalPrice: {
        fontSize: 14,
        color: "#A3A3A3",
        textDecorationLine: "line-through"
    },
    savingText: {
        fontSize: 10,
        fontWeight: "600",
        color: "#15803D"
    },
    taxText: {
        marginTop: 6,
        fontSize: 10,
        color: "#A3A3A3"
    },
    section: {
        marginTop: 27
    },
    sectionHeading: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center"
    },
    sectionTitle: {
        fontSize: 10,
        fontWeight: "700",
        letterSpacing: 1.5,
        color: "#171717"
    },
    selectedColor: {
        fontSize: 10,
        color: "#737373"
    },
    colorList: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 9,
        marginTop: 14
    },
    colorOption: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        borderWidth: 1,
        borderColor: "#E5E5E5",
        paddingHorizontal: 10,
        paddingVertical: 9
    },
    colorOptionActive: {
        borderColor: "#171717"
    },
    colorCircle: {
        width: 19,
        height: 19,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: "#D4D4D4"
    },
    colorName: {
        fontSize: 10,
        color: "#404040"
    },
    separator: {
        height: 1,
        backgroundColor: "#E5E5E5",
        marginTop: 27
    },
    sizeList: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 9,
        marginTop: 15
    },
    sizeButton: {
        minWidth: 48,
        height: 47,
        paddingHorizontal: 13,
        borderWidth: 1,
        borderColor: "#E5E5E5",
        alignItems: "center",
        justifyContent: "center",
        position: "relative"
    },
    sizeButtonActive: {
        backgroundColor: "#171717",
        borderColor: "#171717"
    },
    sizeButtonDisabled: {
        backgroundColor: "#FAFAFA",
        borderColor: "#EEEEEE"
    },
    sizeText: {
        fontSize: 12,
        fontWeight: "500",
        color: "#171717"
    },
    sizeTextActive: {
        color: "#FFFFFF"
    },
    sizeTextDisabled: {
        color: "#D4D4D4"
    },
    unavailableLine: {
        position: "absolute",
        width: "130%",
        height: 1,
        backgroundColor: "#D4D4D4",
        transform: [{ rotate: "-45deg" }]
    },
    stockText: {
        marginTop: 11,
        fontSize: 10,
        color: "#737373"
    },
    quantityContainer: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        width: 135,
        height: 47,
        borderWidth: 1,
        borderColor: "#E5E5E5",
        marginTop: 13
    },
    quantityButton: {
        width: 43,
        height: "100%",
        alignItems: "center",
        justifyContent: "center"
    },
    quantityText: {
        fontSize: 14,
        fontWeight: "600",
        color: "#171717"
    },
    actionButtons: {
        marginTop: 26,
        gap: 11
    },
    addButton: {
        minHeight: 52,
        backgroundColor: "#171717",
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 10
    },
    addButtonText: {
        color: "#FFFFFF",
        fontSize: 11,
        fontWeight: "700",
        letterSpacing: 1.5
    },
    buyButton: {
        minHeight: 52,
        borderWidth: 1,
        borderColor: "#171717",
        alignItems: "center",
        justifyContent: "center"
    },
    buyButtonText: {
        fontSize: 11,
        fontWeight: "700",
        letterSpacing: 1.5,
        color: "#171717"
    },
    buttonDisabled: {
        opacity: 0.45
    },
    feedback: {
        marginTop: 12,
        fontSize: 11,
        color: "#525252"
    },
    promiseContainer: {
        marginTop: 27,
        borderTopWidth: 1,
        borderBottomWidth: 1,
        borderColor: "#E5E5E5"
    },
    promiseRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 15,
        paddingVertical: 19,
        borderBottomWidth: 1,
        borderBottomColor: "#F0F0F0"
    },
    promiseContent: {
        flex: 1
    },
    promiseTitle: {
        fontSize: 12,
        fontWeight: "600",
        color: "#171717"
    },
    promiseDescription: {
        marginTop: 5,
        fontSize: 10,
        lineHeight: 16,
        color: "#737373"
    },
    tabs: {
        flexDirection: "row",
        gap: 25,
        marginTop: 28,
        borderBottomWidth: 1,
        borderBottomColor: "#E5E5E5"
    },
    tab: {
        paddingBottom: 13,
        borderBottomWidth: 2,
        borderBottomColor: "transparent"
    },
    activeTab: {
        borderBottomColor: "#171717"
    },
    tabText: {
        fontSize: 9,
        fontWeight: "600",
        letterSpacing: 1,
        color: "#A3A3A3"
    },
    activeTabText: {
        color: "#171717"
    },
    description: {
        paddingVertical: 20,
        fontSize: 12,
        lineHeight: 23,
        color: "#525252"
    },
    detailRows: {
        paddingVertical: 8
    },
    detailRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        gap: 15,
        paddingVertical: 13,
        borderBottomWidth: 1,
        borderBottomColor: "#F0F0F0"
    },
    detailLabel: {
        fontSize: 11,
        color: "#A3A3A3"
    },
    detailValue: {
        flex: 1,
        fontSize: 11,
        fontWeight: "500",
        color: "#262626",
        textAlign: "right"
    },
    relatedSection: {
        marginTop: 45,
        paddingHorizontal: 18,
        borderTopWidth: 1,
        borderTopColor: "#E5E5E5",
        paddingTop: 28
    },
    relatedEyebrow: {
        fontSize: 9,
        fontWeight: "700",
        letterSpacing: 2,
        color: "#A3A3A3"
    },
    relatedTitle: {
        marginTop: 10,
        fontSize: 22,
        fontWeight: "500",
        color: "#171717"
    },
    relatedDescription: {
        marginTop: 7,
        fontSize: 11,
        color: "#737373"
    },
    relatedGrid: {
        flexDirection: "row",
        flexWrap: "wrap",
        justifyContent: "space-between",
        marginTop: 22,
        rowGap: 23
    },
    relatedCard: {
        width: "48%"
    },
    relatedImageContainer: {
        width: "100%",
        aspectRatio: 3 / 4,
        backgroundColor: "#F1F0EC",
        position: "relative"
    },
    relatedImage: {
        width: "100%",
        height: "100%"
    },
    relatedDiscount: {
        position: "absolute",
        top: 9,
        left: 8,
        paddingHorizontal: 7,
        paddingVertical: 6,
        backgroundColor: "#FFFFFF"
    },
    relatedDiscountText: {
        fontSize: 8,
        fontWeight: "700",
        color: "#171717"
    },
    relatedCategory: {
        marginTop: 11,
        fontSize: 8,
        fontWeight: "600",
        letterSpacing: 1,
        color: "#A3A3A3"
    },
    relatedName: {
        marginTop: 6,
        fontSize: 12,
        fontWeight: "500",
        lineHeight: 17,
        color: "#171717"
    },
    relatedPriceRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        marginTop: 7
    },
    relatedPrice: {
        fontSize: 12,
        fontWeight: "700",
        color: "#171717"
    },
    relatedOriginalPrice: {
        fontSize: 10,
        color: "#A3A3A3",
        textDecorationLine: "line-through"
    },
    footer: {
        alignItems: "center",
        marginTop: 45,
        paddingTop: 25,
        borderTopWidth: 1,
        borderTopColor: "#E5E5E5"
    },
    footerBrand: {
        fontSize: 10,
        fontWeight: "700",
        letterSpacing: 3,
        color: "#737373"
    },
    footerDescription: {
        marginTop: 10,
        fontSize: 11,
        color: "#A3A3A3"
    }
});

export default ProductScreen;