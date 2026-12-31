import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams, useLocation } from "react-router-dom";
import axios from "axios";
import {
    FiArrowLeft,
    FiArrowRight,
    FiCheck,
    FiChevronRight,
    FiHeart,
    FiMinus,
    FiPlus,
    FiShoppingBag,
    FiShoppingCart,
    FiShield,
    FiTruck
} from "react-icons/fi";
import LoginModal from "../components/LoginModal";
import ReviewSection from "../components/ReviewSection";

const API_URL = import.meta.env.VITE_PUBLIC_BACKEND?.replace(/\/+$/, "");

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
    createdAt?: string;
}

interface IPendingCartAction {
    productId: string;
    size: string;
    quantity: number;
    returnTo: string;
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
        maximumFractionDigits: 0,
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
        "off white": "#F8F5ED",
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

const Product = () => {
    const { productId } = useParams();
    const navigate = useNavigate();
    const location = useLocation();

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
    const [loginOpen, setLoginOpen] = useState(false);
    const [activeTab, setActiveTab] = useState("description");
    const [wishlistIds, setWishlistIds] = useState<Set<string>>(new Set());
    const [wishlistBusy, setWishlistBusy] = useState<Set<string>>(new Set());

    const loadProduct = useCallback(async () => {
        if (!API_URL || !productId) {
            setError("Product could not be found.");
            setLoading(false);
            return;
        }

        try {
            setLoading(true);
            setError("");

            const response = await axios.get(
                `${API_URL}/products/get-all-product`,
                {
                    params: { page: 1, limit: 100 },
                    withCredentials: true,
                }
            );

            const allProducts: IProduct[] =
                response.data?.products || [];

            let currentProduct = allProducts.find(
                (item) =>
                    item.slug === productId ||
                    item._id === productId
            );

            if (!currentProduct) {
                throw new Error("This product is unavailable.");
            }

            try {
                const detailResponse = await axios.get(
                    `${API_URL}/products/get-product/${currentProduct._id}`,
                    { withCredentials: true }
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
                const variantsResponse = await axios.get(
                    `${API_URL}/products/get-product-variants/${currentProduct._id}`,
                    { withCredentials: true }
                );

                setColorVariants(
                    variantsResponse.data?.variants || [currentProduct]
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
                axios.isAxiosError(err)
                    ? err.response?.data?.message || err.message
                    : err instanceof Error
                        ? err.message
                        : "Unable to load this product."
            );
        } finally {
            setLoading(false);
        }
    }, [productId]);

    useEffect(() => {
        void loadProduct();
    }, [loadProduct]);

    useEffect(() => {
        if (!API_URL) return;

        let cancelled = false;

        const loadWishlist = async () => {
            try {
                const response = await axios.get(
                    `${API_URL}/wishlist/`,
                    { withCredentials: true }
                );

                const items = response.data?.data?.items || [];
                const ids = new Set<string>(
                    items.map((item: { productId: string }) =>
                        String(item.productId)
                    )
                );

                if (!cancelled) setWishlistIds(ids);
            } catch {
                if (!cancelled) setWishlistIds(new Set());
            }
        };

        void loadWishlist();

        return () => {
            cancelled = true;
        };
    }, [productId]);

    const handleWishlistToggle = async (targetProductId: string) => {
        if (!API_URL || !targetProductId) return;

        setWishlistBusy((previous) => {
            const next = new Set(previous);
            next.add(targetProductId);
            return next;
        });

        try {
            const response = await axios.post(
                `${API_URL}/wishlist/toggle`,
                { productId: targetProductId },
                { withCredentials: true }
            );

            if (!response.data?.success) {
                throw new Error(
                    response.data?.message || "Unable to update wishlist."
                );
            }

            const isWishlisted = Boolean(response.data?.data?.isWishlisted);

            setWishlistIds((previous) => {
                const next = new Set(previous);
                if (isWishlisted) next.add(targetProductId);
                else next.delete(targetProductId);
                return next;
            });

            window.dispatchEvent(new Event("wishlist-updated"));
        } catch (err) {
            if (axios.isAxiosError(err) && err.response?.status === 401) {
                sessionStorage.setItem("a7_pending_wishlist", targetProductId);
                setLoginOpen(true);
                return;
            }

            setFeedback(
                axios.isAxiosError(err)
                    ? err.response?.data?.message || err.message
                    : err instanceof Error
                        ? err.message
                        : "Unable to update wishlist."
            );
        } finally {
            setWishlistBusy((previous) => {
                const next = new Set(previous);
                next.delete(targetProductId);
                return next;
            });
        }
    };

    const images = useMemo(
        () => (product ? getProductImages(product) : []),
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

    const handleAddToCart = async (
        action?: IPendingCartAction,
        buyNow = false
    ) => {
        if (!product) return;

        const size = action?.size || selectedSize;
        const itemQuantity = action?.quantity || quantity;

        if (!size) {
            setFeedback("Please select your size first.");
            return;
        }

        if (!API_URL) {
            setFeedback("Backend URL is not configured.");
            return;
        }

        const cartAction = {
            productId: product._id,
            size,
            quantity: itemQuantity,
        };

        try {
            setAdding(!buyNow);
            setBuying(buyNow);
            setFeedback("");

            const response = await axios.post(
                `${API_URL}/cart/add-to-cart`,
                cartAction,
                { withCredentials: true }
            );

            if (!response.data.success) {
                throw new Error(
                    response.data.message ||
                    "Unable to add this product."
                );
            }

            sessionStorage.removeItem("a7_pending_cart");

            window.dispatchEvent(new Event("cart-updated"));

            if (buyNow) {
                navigate("/cart");
            } else {
                setFeedback("Added to your shopping bag successfully.");
            }
        } catch (err) {
            if (
                axios.isAxiosError(err) &&
                err.response?.status === 401
            ) {
                const pending: IPendingCartAction = {
                    ...cartAction,
                    returnTo:
                        location.pathname +
                        location.search +
                        location.hash,
                };

                sessionStorage.setItem(
                    "a7_pending_cart",
                    JSON.stringify(pending)
                );

                setLoginOpen(true);
                return;
            }

            setFeedback(
                axios.isAxiosError(err)
                    ? err.response?.data?.message || err.message
                    : err instanceof Error
                        ? err.message
                        : "Something went wrong."
            );
        } finally {
            setAdding(false);
            setBuying(false);
        }
    };

    const handleLoginSuccess = async () => {
        setLoginOpen(false);

        const pendingWishlistId = sessionStorage.getItem("a7_pending_wishlist");
        const savedCart = sessionStorage.getItem("a7_pending_cart");

        if (pendingWishlistId) {
            sessionStorage.removeItem("a7_pending_wishlist");
            await handleWishlistToggle(pendingWishlistId);
        }

        if (savedCart) {
            try {
                const pending = JSON.parse(savedCart) as IPendingCartAction;
                sessionStorage.removeItem("a7_pending_cart");

                if (pending.returnTo) {
                    navigate(pending.returnTo, { replace: true });
                }

                await handleAddToCart(pending, false);
            } catch {
                sessionStorage.removeItem("a7_pending_cart");
                setFeedback("Unable to restore your cart action.");
            }
        }

        window.dispatchEvent(new Event("cart-updated"));
        window.dispatchEvent(new Event("wishlist-updated"));
        window.dispatchEvent(new Event("review-auth-updated"));
    };

    const changeQuantity = (amount: number) => {
        setQuantity((previous) =>
            Math.min(
                maximumQuantity,
                Math.max(1, previous + amount)
            )
        );
    };

    if (loading) {
        return (
            <main className="min-h-screen bg-white px-5 py-10 sm:px-8 lg:px-12">
                <div className="mx-auto max-w-[1400px] animate-pulse">
                    <div className="h-4 w-48 bg-neutral-100" />

                    <div className="mt-8 grid gap-10 lg:grid-cols-2">
                        <div className="aspect-[4/5] bg-neutral-100" />

                        <div className="space-y-6 py-5">
                            <div className="h-4 w-32 bg-neutral-100" />
                            <div className="h-10 w-3/4 bg-neutral-100" />
                            <div className="h-8 w-40 bg-neutral-100" />
                            <div className="h-16 bg-neutral-100" />
                            <div className="h-12 bg-neutral-100" />
                            <div className="h-12 bg-neutral-100" />
                        </div>
                    </div>
                </div>
            </main>
        );
    }

    if (error || !product) {
        return (
            <main className="flex min-h-[70vh] flex-col items-center justify-center px-5 text-center">
                <p className="text-[10px] font-semibold tracking-[0.3em] text-neutral-400">
                    A7 / PRODUCT
                </p>

                <h1 className="mt-5 text-2xl font-semibold">
                    Product unavailable
                </h1>

                <p className="mt-3 max-w-md text-sm text-neutral-500">
                    {error || "We couldn't find this product."}
                </p>

                <Link
                    to="/shop"
                    className="mt-8 flex items-center gap-2 bg-black px-7 py-3.5 text-xs font-semibold tracking-widest text-white transition hover:bg-neutral-800"
                >
                    <FiArrowLeft />
                    BACK TO SHOP
                </Link>
            </main>
        );
    }

    return (
        <main className="min-h-screen bg-white text-[#171717]">
            <div className="mx-auto max-w-[1500px] px-4 pb-20 pt-6 sm:px-8 lg:px-12">
                <nav className="mb-7 flex flex-wrap items-center gap-2 text-[10px] text-neutral-400">
                    <Link to="/" className="hover:text-black">
                        Home
                    </Link>

                    <FiChevronRight size={12} />

                    <Link to="/shop" className="hover:text-black">
                        Shop
                    </Link>

                    <FiChevronRight size={12} />

                    <span>{getCategoryName(product.category)}</span>

                    <FiChevronRight size={12} />

                    <span className="max-w-40 truncate text-neutral-800">
                        {product.name}
                    </span>
                </nav>

                <div className="grid gap-9 lg:grid-cols-[1.08fr_0.92fr] lg:gap-14">
                    <section className="min-w-0">
                        <div className="grid grid-cols-[64px_minmax(0,1fr)] gap-3 sm:grid-cols-[88px_minmax(0,1fr)] sm:gap-5">
                            <div className="flex max-h-[680px] flex-col gap-3 overflow-y-auto">
                                {images.map((image, index) => (
                                    <button
                                        type="button"
                                        key={`${image}-${index}`}
                                        onClick={() => setSelectedImage(index)}
                                        className={`aspect-[3/4] w-full shrink-0 overflow-hidden border transition ${
                                            selectedImage === index
                                                ? "border-black"
                                                : "border-transparent"
                                        }`}
                                    >
                                        <img
                                            src={image}
                                            alt={`${product.name} view ${index + 1}`}
                                            className="h-full w-full object-cover"
                                        />
                                    </button>
                                ))}
                            </div>

                            <div className="relative aspect-[4/5] overflow-hidden bg-[#F3F2EE]">
                                {images.length > 0 ? (
                                    <img
                                        src={images[selectedImage] || images[0]}
                                        alt={product.name}
                                        className="h-full w-full object-cover"
                                    />
                                ) : (
                                    <div className="flex h-full items-center justify-center text-xs tracking-widest text-neutral-400">
                                        A7 FASHION
                                    </div>
                                )}

                                {discount > 0 && (
                                    <span className="absolute left-4 top-4 bg-black px-3 py-2 text-[9px] font-semibold tracking-widest text-white">
                                        {discount}% OFF
                                    </span>
                                )}

                                <button
                                    type="button"
                                    onClick={() => void handleWishlistToggle(product._id)}
                                    disabled={wishlistBusy.has(product._id)}
                                    aria-label={
                                        wishlistIds.has(product._id)
                                            ? "Remove from wishlist"
                                            : "Add to wishlist"
                                    }
                                    aria-pressed={wishlistIds.has(product._id)}
                                    className={`absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-sm transition hover:scale-105 disabled:cursor-wait disabled:opacity-60 ${
                                        wishlistIds.has(product._id)
                                            ? "text-red-500"
                                            : "text-neutral-700"
                                    }`}
                                >
                                    <FiHeart
                                        size={18}
                                        fill={wishlistIds.has(product._id) ? "currentColor" : "none"}
                                    />
                                </button>

                                {images.length > 1 && (
                                    <div className="absolute bottom-4 right-4 flex gap-2">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setSelectedImage((index) =>
                                                    index === 0
                                                        ? images.length - 1
                                                        : index - 1
                                                )
                                            }
                                            className="flex h-9 w-9 items-center justify-center rounded-full bg-white shadow-sm"
                                            aria-label="Previous image"
                                        >
                                            <FiArrowLeft />
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() =>
                                                setSelectedImage((index) =>
                                                    (index + 1) % images.length
                                                )
                                            }
                                            className="flex h-9 w-9 items-center justify-center rounded-full bg-white shadow-sm"
                                            aria-label="Next image"
                                        >
                                            <FiArrowRight />
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>
                    </section>

                    <section className="min-w-0 lg:sticky lg:top-32 lg:self-start">
                        <p className="text-[10px] font-semibold tracking-[0.28em] text-neutral-400">
                            {getCategoryName(product.category).toUpperCase()}
                        </p>

                        {product.brand && (
                            <p className="mt-5 text-xs font-semibold tracking-[0.18em] text-neutral-500">
                                {product.brand.toUpperCase()}
                            </p>
                        )}

                        <h1 className="mt-2 text-2xl font-medium leading-tight tracking-tight sm:text-3xl lg:text-[38px]">
                            {product.name}
                        </h1>

                        {product.isFeatured && (
                            <span className="mt-4 inline-flex bg-[#F5F4F0] px-3 py-2 text-[9px] font-semibold tracking-[0.16em] text-neutral-700">
                                FEATURED COLLECTION
                            </span>
                        )}

                        <div className="mt-7 flex flex-wrap items-baseline gap-3">
                            <span className="text-2xl font-semibold">
                                ₹{formatPrice(product.price)}
                            </span>

                            {product.originalPrice &&
                                product.originalPrice > product.price && (
                                    <>
                                        <span className="text-sm text-neutral-400 line-through">
                                            ₹{formatPrice(product.originalPrice)}
                                        </span>

                                        <span className="text-xs font-semibold text-green-700">
                                            Save ₹
                                            {formatPrice(
                                                product.originalPrice - product.price
                                            )}
                                        </span>
                                    </>
                                )}
                        </div>

                        <p className="mt-2 text-[10px] text-neutral-400">
                            Inclusive of all applicable taxes
                        </p>

                        {colorVariants.length > 1 && (
                            <div className="mt-7">
                                <div className="flex items-center justify-between">
                                    <p className="text-[10px] font-semibold tracking-[0.18em]">
                                        SELECT COLOUR
                                    </p>

                                    <span className="text-xs text-neutral-500">
                                        {product.color}
                                    </span>
                                </div>

                                <div className="mt-4 flex flex-wrap gap-3">
                                    {colorVariants.map((variant) => {
                                        const active =
                                            variant._id === product._id;

                                        return (
                                            <Link
                                                key={variant._id}
                                                to={`/product/${variant.slug || variant._id}`}
                                                title={variant.color}
                                                aria-label={`View ${variant.color} ${variant.name}`}
                                                aria-current={active ? "page" : undefined}
                                                className={`flex items-center gap-2 border px-3 py-2 transition ${
                                                    active
                                                        ? "border-black"
                                                        : "border-neutral-200 hover:border-black"
                                                }`}
                                            >
                                                <span
                                                    className="h-5 w-5 rounded-full border border-black/10"
                                                    style={{
                                                        backgroundColor: getColorHex(
                                                            variant.color
                                                        ),
                                                    }}
                                                />

                                                <span className="text-[10px] font-medium">
                                                    {variant.color}
                                                </span>
                                            </Link>
                                        );
                                    })}
                                </div>
                            </div>
                        )}

                        <div className="my-7 border-t border-neutral-200" />

                        <div>
                            <div className="flex items-center justify-between">
                                <p className="text-[10px] font-semibold tracking-[0.18em]">
                                    SELECT YOUR SIZE
                                </p>

                                <span className="text-[10px] text-neutral-400">
                                    {availableSizes.length} sizes available
                                </span>
                            </div>

                            <div className="mt-4 flex flex-wrap gap-2">
                                {(product.sizes || []).map((item) => {
                                    const available = item.stock > 0;

                                    return (
                                        <button
                                            type="button"
                                            key={item.size}
                                            disabled={!available}
                                            onClick={() => {
                                                setSelectedSize(item.size);
                                                setQuantity(1);
                                                setFeedback("");
                                            }}
                                            className={`relative flex h-12 min-w-12 items-center justify-center border px-4 text-xs font-medium transition ${
                                                selectedSize === item.size
                                                    ? "border-black bg-black text-white"
                                                    : available
                                                        ? "border-neutral-200 hover:border-black"
                                                        : "cursor-not-allowed border-neutral-100 bg-neutral-50 text-neutral-300"
                                            }`}
                                        >
                                            {item.size}

                                            {!available && (
                                                <span className="absolute inset-0 rotate-[-45deg] border-t border-neutral-300" />
                                            )}
                                        </button>
                                    );
                                })}
                            </div>

                            {selectedSizeData && (
                                <p className="mt-3 text-[10px] text-neutral-500">
                                    {selectedSizeData.stock} available in size {selectedSize}
                                </p>
                            )}
                        </div>

                        <div className="mt-7">
                            <p className="mb-3 text-[10px] font-semibold tracking-[0.18em]">
                                QUANTITY
                            </p>

                            <div className="flex h-12 w-36 items-center justify-between border border-neutral-200">
                                <button
                                    type="button"
                                    onClick={() => changeQuantity(-1)}
                                    disabled={quantity <= 1}
                                    aria-label="Decrease quantity"
                                    className="flex h-full w-12 items-center justify-center text-neutral-600 transition hover:bg-neutral-50 disabled:opacity-30"
                                >
                                    <FiMinus size={15} />
                                </button>

                                <span className="text-sm font-medium tabular-nums">
                                    {quantity}
                                </span>

                                <button
                                    type="button"
                                    onClick={() => changeQuantity(1)}
                                    disabled={!selectedSizeData || quantity >= maximumQuantity}
                                    aria-label="Increase quantity"
                                    className="flex h-full w-12 items-center justify-center text-neutral-600 transition hover:bg-neutral-50 disabled:opacity-30"
                                >
                                    <FiPlus size={15} />
                                </button>
                            </div>
                        </div>

                        <div className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <button
                                type="button"
                                disabled={
                                    adding ||
                                    buying ||
                                    !selectedSize ||
                                    !availableSizes.length
                                }
                                onClick={() => void handleAddToCart()}
                                className="flex h-13 min-h-12 items-center justify-center gap-2 bg-black px-5 text-[10px] font-semibold tracking-[0.16em] text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:bg-neutral-300"
                            >
                                <FiShoppingCart size={16} />
                                {adding ? "ADDING..." : "ADD TO BAG"}
                            </button>

                            <button
                                type="button"
                                disabled={
                                    adding ||
                                    buying ||
                                    !selectedSize ||
                                    !availableSizes.length
                                }
                                onClick={() => void handleAddToCart(undefined, true)}
                                className="flex min-h-12 items-center justify-center gap-2 border border-black px-5 text-[10px] font-semibold tracking-[0.16em] transition hover:bg-neutral-100 disabled:cursor-not-allowed disabled:border-neutral-300 disabled:text-neutral-400"
                            >
                                <FiShoppingBag size={16} />
                                {buying ? "PLEASE WAIT..." : "BUY NOW"}
                            </button>
                        </div>

                        <div className="mt-3 min-h-5" aria-live="polite">
                            {feedback && (
                                <p className="flex items-center gap-2 text-xs text-neutral-700">
                                    <FiCheck size={14} />
                                    {feedback}
                                </p>
                            )}
                        </div>

                        <div className="mt-6 border-y border-neutral-200">
                            <div className="flex items-center gap-4 border-b border-neutral-100 py-5">
                                <FiTruck size={19} className="shrink-0 text-neutral-500" />

                                <div>
                                    <p className="text-xs font-medium">
                                        Delivery information
                                    </p>

                                    <p className="mt-1 text-[10px] text-neutral-500">
                                        Shipping options and availability are shown during checkout.
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-4 py-5">
                                <FiShield size={19} className="shrink-0 text-neutral-500" />

                                <div>
                                    <p className="text-xs font-medium">
                                        Secure shopping
                                    </p>

                                    <p className="mt-1 text-[10px] text-neutral-500">
                                        Your order is processed through our secure checkout.
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="mt-7">
                            <div className="flex gap-6 border-b border-neutral-200">
                                <button
                                    type="button"
                                    onClick={() => setActiveTab("description")}
                                    className={`border-b-2 pb-3 text-[10px] font-semibold tracking-widest transition ${
                                        activeTab === "description"
                                            ? "border-black text-black"
                                            : "border-transparent text-neutral-400"
                                    }`}
                                >
                                    DESCRIPTION
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setActiveTab("details")}
                                    className={`border-b-2 pb-3 text-[10px] font-semibold tracking-widest transition ${
                                        activeTab === "details"
                                            ? "border-black text-black"
                                            : "border-transparent text-neutral-400"
                                    }`}
                                >
                                    PRODUCT DETAILS
                                </button>
                            </div>

                            {activeTab === "description" ? (
                                <p className="whitespace-pre-line py-5 text-xs leading-7 text-neutral-600">
                                    {product.description ||
                                        "Explore this piece from the A7 FASHION collection."}
                                </p>
                            ) : (
                                <div className="divide-y divide-neutral-100 py-2">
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
                                            availableSizes
                                                .map((item) => item.size)
                                                .join(", "),
                                        ],
                                    ]
                                        .filter((item) => Boolean(item[1]))
                                        .map(([label, value]) => (
                                            <div
                                                key={label}
                                                className="flex items-start justify-between gap-5 py-3 text-xs"
                                            >
                                                <span className="text-neutral-400">
                                                    {label}
                                                </span>

                                                <span className="text-right font-medium text-neutral-800">
                                                    {value}
                                                </span>
                                            </div>
                                        ))}
                                </div>
                            )}
                        </div>
                    </section>
                </div>

                <ReviewSection
                    productId={product._id}
                    apiUrl={API_URL || ""}
                    onLoginRequired={() => setLoginOpen(true)}
                />

                {relatedProducts.length > 0 && (
                    <section className="mt-24 border-t border-neutral-200 pt-12">
                        <div className="flex items-end justify-between gap-4">
                            <div>
                                <p className="text-[10px] font-semibold tracking-[0.3em] text-neutral-400">
                                    COMPLETE YOUR COLLECTION
                                </p>

                                <h2 className="mt-3 text-2xl font-medium tracking-tight sm:text-3xl">
                                    More from {getCategoryName(product.category)}
                                </h2>

                                <p className="mt-2 text-xs text-neutral-500">
                                    Discover more pieces from this collection.
                                </p>
                            </div>

                            <Link
                                to={`/category/${typeof product.category === "object" ? product.category.slug : ""}`}
                                className="hidden items-center gap-2 text-[10px] font-semibold tracking-widest transition hover:text-neutral-500 sm:flex"
                            >
                                VIEW COLLECTION
                                <FiArrowRight size={15} />
                            </Link>
                        </div>

                        <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-9 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-4">
                            {relatedProducts.map((item) => {
                                const image = getProductImages(item)[0];

                                const itemDiscount = getDiscount(
                                    item.price,
                                    item.originalPrice
                                );

                                return (
                                    <article
                                        key={item._id}
                                        className="group min-w-0"
                                    >
                                        <div className="relative aspect-[3/4] overflow-hidden bg-[#F1F0EC]">
                                            <Link
                                                to={`/product/${item.slug || item._id}`}
                                                aria-label={`View ${item.name}`}
                                                className="absolute inset-0 z-0"
                                            >
                                            {image ? (
                                                <img
                                                    src={image}
                                                    alt={item.name}
                                                    loading="lazy"
                                                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                                                />
                                            ) : (
                                                <div className="flex h-full items-center justify-center text-xs tracking-widest text-neutral-400">
                                                    A7 FASHION
                                                </div>
                                            )}
                                            </Link>

                                            <button
                                                type="button"
                                                onClick={() => void handleWishlistToggle(item._id)}
                                                disabled={wishlistBusy.has(item._id)}
                                                aria-label={
                                                    wishlistIds.has(item._id)
                                                        ? `Remove ${item.name} from wishlist`
                                                        : `Add ${item.name} to wishlist`
                                                }
                                                aria-pressed={wishlistIds.has(item._id)}
                                                className={`absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white shadow-sm transition hover:scale-105 disabled:cursor-wait disabled:opacity-60 ${
                                                    wishlistIds.has(item._id)
                                                        ? "text-red-500"
                                                        : "text-neutral-700"
                                                }`}
                                            >
                                                <FiHeart
                                                    size={16}
                                                    fill={wishlistIds.has(item._id) ? "currentColor" : "none"}
                                                />
                                            </button>

                                            {itemDiscount > 0 && (
                                                <span className="absolute left-3 top-3 bg-white px-2 py-1.5 text-[8px] font-semibold">
                                                    {itemDiscount}% OFF
                                                </span>
                                            )}

                                            <span className="absolute bottom-3 right-3 flex h-9 w-9 items-center justify-center rounded-full bg-white text-black opacity-0 transition group-hover:opacity-100">
                                                <FiArrowRight size={17} />
                                            </span>
                                        </div>

                                        <Link
                                            to={`/product/${item.slug || item._id}`}
                                            className="block"
                                        >
                                            <p className="mt-4 text-[9px] font-semibold tracking-[0.18em] text-neutral-400">
                                                {getCategoryName(item.category).toUpperCase()}
                                            </p>

                                            <h3 className="mt-2 truncate text-xs font-medium transition group-hover:underline sm:text-sm">
                                                {item.name}
                                            </h3>
                                        </Link>

                                        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                                            <span className="font-semibold">
                                                ₹{formatPrice(item.price)}
                                            </span>

                                            {item.originalPrice &&
                                                item.originalPrice > item.price && (
                                                    <span className="text-neutral-400 line-through">
                                                        ₹{formatPrice(item.originalPrice)}
                                                    </span>
                                                )}
                                        </div>
                                    </article>
                                );
                            })}
                        </div>
                    </section>
                )}

                <div className="mt-20 border-t border-neutral-200 pt-8 text-center">
                    <p className="text-[10px] font-semibold tracking-[0.3em] text-neutral-400">
                        A7 FASHION
                    </p>

                    <p className="mt-3 text-xs text-neutral-500">
                        Designed for everyday confidence.
                    </p>
                </div>
            </div>

            <LoginModal
                open={loginOpen}
                onClose={() => setLoginOpen(false)}
                onSuccess={handleLoginSuccess}
            />
        </main>
    );
};

export default Product;