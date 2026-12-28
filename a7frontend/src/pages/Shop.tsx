import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import {
    FiArrowUpRight,
    FiCheck,
    FiHeart,
    FiSearch,
    FiShoppingCart,
    FiSliders,
    FiX,
} from "react-icons/fi";
import LoginModal from "../components/LoginModal";

const API_URL = import.meta.env.VITE_PUBLIC_BACKEND?.replace(/\/+$/, "");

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
    returnTo: string;
}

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

const formatPrice = (price: number) =>
    new Intl.NumberFormat("en-IN", {
        maximumFractionDigits: 0,
    }).format(price);

const Shop = () => {
    const location = useLocation();
    const navigate = useNavigate();

    const [products, setProducts] = useState<IProduct[]>([]);
    const [categories, setCategories] = useState<ICategory[]>([]);
    const [selectedCategory, setSelectedCategory] = useState("all");
    const [search, setSearch] = useState("");
    const [sort, setSort] = useState("featured");
    const [selectedSizes, setSelectedSizes] = useState<Record<string, string>>({});
    const [addingProductId, setAddingProductId] = useState<string | null>(null);

    const [cartFeedback, setCartFeedback] = useState<{
        productId: string;
        message: string;
        success: boolean;
    } | null>(null);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [retryKey, setRetryKey] = useState(0);
    const [loginOpen, setLoginOpen] = useState(false);
    const [wishlistIds, setWishlistIds] = useState<string[]>([]);
    const [wishlistBusy, setWishlistBusy] = useState<string[]>([]);
    const [pendingWishlistId, setPendingWishlistId] = useState("");
    const [wishlistError, setWishlistError] = useState("");

    useEffect(() => {
        const controller = new AbortController();

        const loadShop = async () => {
            if (!API_URL) {
                setError("Backend URL is not configured.");
                setLoading(false);
                return;
            }

            try {
                setLoading(true);
                setError("");

                const [productResponse, categoryResponse] = await Promise.all([
                    axios.get(`${API_URL}/products/get-all-product`, {
                        params: { page: 1, limit: 100 },
                        signal: controller.signal,
                        withCredentials: true,
                    }),
                    axios.get(`${API_URL}/categories/get-all-category`, {
                        signal: controller.signal,
                        withCredentials: true,
                    }),
                ]);

                if (!productResponse.data.success) {
                    throw new Error(
                        productResponse.data.message || "Unable to load products."
                    );
                }

                setProducts(
                    (productResponse.data.products || []).filter(
                        (product: IProduct) => product.isActive !== false
                    )
                );

                setCategories(
                    (categoryResponse.data.categories || []).filter(
                        (category: ICategory) => category.isActive !== false
                    )
                );
            } catch (err) {
                if (axios.isCancel(err)) return;

                setError(
                    axios.isAxiosError(err)
                        ? err.response?.data?.message || err.message
                        : err instanceof Error
                            ? err.message
                            : "Something went wrong."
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
        const controller = new AbortController();

        const loadWishlist = async () => {
            if (!API_URL) return;

            try {
                const response = await axios.get(`${API_URL}/wishlist/`, {
                    withCredentials: true,
                    signal: controller.signal,
                });

                const items =
                    response.data?.data?.items ||
                    response.data?.items ||
                    response.data?.data?.wishlist ||
                    response.data?.wishlist ||
                    [];

                setWishlistIds(
                    items
                        .map((item: any) =>
                            typeof item === "string"
                                ? item
                                : item?.productId || item?._id
                        )
                        .filter(
                            (id: unknown): id is string =>
                                typeof id === "string"
                        )
                );
            } catch (err) {
                if (!controller.signal.aborted && !axios.isCancel(err)) {
                    setWishlistIds([]);
                }
            }
        };

        void loadWishlist();

        return () => controller.abort();
    }, []);

    const toggleWishlist = async (productId: string) => {
        if (!API_URL || wishlistBusy.includes(productId)) return;

        setWishlistError("");
        setWishlistBusy((current) => [...current, productId]);

        try {
            const response = await axios.post(
                `${API_URL}/wishlist/toggle`,
                { productId },
                { withCredentials: true }
            );

            if (!response.data?.success) {
                throw new Error(
                    response.data?.message || "Unable to update wishlist."
                );
            }

            const isWishlisted =
                response.data?.data?.isWishlisted ??
                response.data?.isWishlisted ??
                !wishlistIds.includes(productId);

            setWishlistIds((current) =>
                isWishlisted
                    ? current.includes(productId)
                        ? current
                        : [...current, productId]
                    : current.filter((id) => id !== productId)
            );

            window.dispatchEvent(new Event("wishlist-updated"));
        } catch (err) {
            if (
                axios.isAxiosError(err) &&
                err.response?.status === 401
            ) {
                setPendingWishlistId(productId);
                setLoginOpen(true);
                return;
            }

            setWishlistError(
                axios.isAxiosError(err)
                    ? err.response?.data?.message || err.message
                    : err instanceof Error
                        ? err.message
                        : "Unable to update wishlist."
            );
        } finally {
            setWishlistBusy((current) =>
                current.filter((id) => id !== productId)
            );
        }
    };

    const filteredProducts = useMemo(() => {
        let result = [...products];

        if (selectedCategory !== "all") {
            result = result.filter(
                (product) => getCategoryId(product.category) === selectedCategory
            );
        }

        if (search.trim()) {
            const query = search.toLowerCase().trim();

            result = result.filter(
                (product) =>
                    product.name.toLowerCase().includes(query) ||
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

    const handleAddToCart = async (
        product: IProduct,
        retryAction?: IPendingCartAction
    ) => {
        const size = retryAction?.size || selectedSizes[product._id];

        if (!size) {
            setCartFeedback({
                productId: product._id,
                message: "Please select a size first.",
                success: false,
            });
            return;
        }

        if (!API_URL) {
            setCartFeedback({
                productId: product._id,
                message: "Backend URL is not configured.",
                success: false,
            });
            return;
        }

        const action = {
            productId: product._id,
            size,
            quantity: retryAction?.quantity || 1,
        };

        try {
            setAddingProductId(product._id);
            setCartFeedback(null);

            const response = await axios.post(
                `${API_URL}/cart/add-to-cart`,
                action,
                {
                    withCredentials: true,
                }
            );

            if (!response.data.success) {
                throw new Error(
                    response.data.message || "Unable to add product to cart."
                );
            }

            sessionStorage.removeItem("a7_pending_cart");

            setCartFeedback({
                productId: product._id,
                message: "Added to cart successfully.",
                success: true,
            });

            window.dispatchEvent(new Event("cart-updated"));
        } catch (err) {
            if (
                axios.isAxiosError(err) &&
                err.response?.status === 401
            ) {
                const pending: IPendingCartAction = {
                    ...action,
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

            const message = axios.isAxiosError(err)
                ? err.response?.data?.message || err.message
                : err instanceof Error
                    ? err.message
                    : "Something went wrong.";

            setCartFeedback({
                productId: product._id,
                message,
                success: false,
            });
        } finally {
            setAddingProductId(null);
        }
    };

    const handleLoginSuccess = async () => {
        setLoginOpen(false);

        const wishlistProductId = pendingWishlistId;
        setPendingWishlistId("");

        if (wishlistProductId) {
            await toggleWishlist(wishlistProductId);
        }

        const saved = sessionStorage.getItem("a7_pending_cart");

        if (!saved) {
            window.dispatchEvent(new Event("cart-updated"));
            return;
        }

        try {
            const pending = JSON.parse(saved) as IPendingCartAction;

            if (pending.returnTo) {
                navigate(pending.returnTo, { replace: true });
            }

            const product = products.find(
                (item) => item._id === pending.productId
            );

            if (!product) {
                sessionStorage.removeItem("a7_pending_cart");
                setCartFeedback({
                    productId: pending.productId,
                    message: "This product is no longer available.",
                    success: false,
                });
                return;
            }

            await handleAddToCart(product, pending);
        } catch {
            sessionStorage.removeItem("a7_pending_cart");

            setCartFeedback({
                productId: "",
                message: "Unable to restore your previous cart action.",
                success: false,
            });
        }
    };

    return (
        <main className="min-h-screen bg-white text-[#171717]">
            <section className="mx-auto max-w-[1600px] px-4 pb-20 pt-8 sm:px-8 lg:px-12">
                <div className="border-b border-neutral-200 pb-6">
                    <div className="flex flex-col gap-5">
                        <div className="flex items-center justify-between">
                            <p className="text-[10px] font-semibold tracking-[0.3em] text-neutral-400">
                                A7 / COLLECTION
                            </p>

                            <p className="text-[10px] tracking-widest text-neutral-400">
                                {loading
                                    ? "LOADING"
                                    : `${filteredProducts.length} PRODUCTS`}
                            </p>
                        </div>

                        <div className="flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
                            <div className="flex gap-2 overflow-x-auto pb-1">
                                <button
                                    type="button"
                                    onClick={() => setSelectedCategory("all")}
                                    className={`shrink-0 border px-5 py-3 text-[9px] font-semibold tracking-[0.16em] transition ${
                                        selectedCategory === "all"
                                            ? "border-black bg-black text-white"
                                            : "border-neutral-200 text-neutral-500 hover:border-black hover:text-black"
                                    }`}
                                >
                                    ALL PRODUCTS
                                </button>

                                {categories.map((category) => (
                                    <button
                                        type="button"
                                        key={category._id}
                                        onClick={() =>
                                            setSelectedCategory(category._id)
                                        }
                                        className={`shrink-0 border px-5 py-3 text-[9px] font-semibold tracking-[0.16em] transition ${
                                            selectedCategory === category._id
                                                ? "border-black bg-black text-white"
                                                : "border-neutral-200 text-neutral-500 hover:border-black hover:text-black"
                                        }`}
                                    >
                                        {category.name.toUpperCase()}
                                    </button>
                                ))}
                            </div>

                            <div className="flex flex-col gap-3 sm:flex-row">
                                <div className="flex h-11 items-center gap-3 border border-neutral-200 px-4 sm:w-64">
                                    <FiSearch className="shrink-0 text-neutral-400" />

                                    <input
                                        type="search"
                                        value={search}
                                        onChange={(event) =>
                                            setSearch(event.target.value)
                                        }
                                        placeholder="Search products..."
                                        className="w-full bg-transparent text-xs outline-none placeholder:text-neutral-400"
                                    />

                                    {search && (
                                        <button
                                            type="button"
                                            onClick={() => setSearch("")}
                                            aria-label="Clear search"
                                        >
                                            <FiX />
                                        </button>
                                    )}
                                </div>

                                <div className="flex h-11 items-center gap-3 border border-neutral-200 px-4">
                                    <FiSliders className="text-neutral-400" />

                                    <select
                                        value={sort}
                                        onChange={(event) =>
                                            setSort(event.target.value)
                                        }
                                        className="w-full bg-transparent text-xs outline-none sm:w-40"
                                        aria-label="Sort products"
                                    >
                                        <option value="featured">Featured</option>
                                        <option value="newest">Newest</option>
                                        <option value="price-low">
                                            Price: Low to High
                                        </option>
                                        <option value="price-high">
                                            Price: High to Low
                                        </option>
                                    </select>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="mt-6 flex items-center justify-between">
                    <p className="text-[11px] text-neutral-500">
                        {loading
                            ? "Loading collection..."
                            : `Showing ${filteredProducts.length} of ${products.length} pieces`}
                    </p>

                    {(selectedCategory !== "all" ||
                        search ||
                        sort !== "featured") && (
                        <button
                            type="button"
                            onClick={clearFilters}
                            className="text-[9px] font-semibold tracking-widest text-neutral-500 underline underline-offset-4 hover:text-black"
                        >
                            CLEAR FILTERS
                        </button>
                    )}
                </div>

                {wishlistError && (
                    <div
                        role="status"
                        className="mt-5 border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700"
                    >
                        {wishlistError}
                    </div>
                )}

                {error ? (
                    <div className="py-24 text-center">
                        <p className="text-sm text-red-600">{error}</p>

                        <button
                            type="button"
                            onClick={() => setRetryKey((value) => value + 1)}
                            className="mt-5 border border-black px-6 py-3 text-xs font-semibold transition hover:bg-black hover:text-white"
                        >
                            TRY AGAIN
                        </button>
                    </div>
                ) : loading ? (
                    <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
                        {Array.from({ length: 8 }).map((_, index) => (
                            <div key={index}>
                                <div className="aspect-[3/4] animate-pulse bg-neutral-100" />
                                <div className="mt-4 h-3 w-2/3 animate-pulse bg-neutral-100" />
                                <div className="mt-3 h-4 w-1/3 animate-pulse bg-neutral-100" />
                                <div className="mt-4 h-10 animate-pulse bg-neutral-100" />
                            </div>
                        ))}
                    </div>
                ) : filteredProducts.length ? (
                    <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 sm:gap-y-12 lg:grid-cols-3 xl:grid-cols-4">
                        {filteredProducts.map((product) => {
                            const image = getImage(product);

                            const hasDiscount =
                                product.originalPrice !== undefined &&
                                product.originalPrice > product.price;

                            const availableSizes = (product.sizes || []).filter(
                                (item) => item.stock > 0
                            );

                            const selectedSize =
                                selectedSizes[product._id] || "";

                            const isAdding =
                                addingProductId === product._id;

                            const feedback =
                                cartFeedback?.productId === product._id
                                    ? cartFeedback
                                    : null;

                            return (
                                <article
                                    key={product._id}
                                    className="group min-w-0"
                                >
                                    <div className="relative">
                                        <Link
                                            to={`/product/${product.slug}`}
                                            className="block"
                                        >
                                            <div className="relative aspect-[3/4] overflow-hidden bg-[#F1F0EC]">
                                                {image ? (
                                                    <img
                                                        src={image}
                                                        alt={product.name}
                                                        loading="lazy"
                                                        decoding="async"
                                                        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                                                    />
                                                ) : (
                                                    <div className="flex h-full items-center justify-center text-xs tracking-widest text-neutral-400">
                                                        A7 FASHION
                                                    </div>
                                                )}

                                                {product.isFeatured && (
                                                    <span className="absolute left-3 top-3 bg-white px-3 py-2 text-[8px] font-semibold tracking-widest sm:left-4 sm:top-4">
                                                        FEATURED
                                                    </span>
                                                )}

                                                <span className="absolute bottom-3 right-3 flex h-9 w-9 items-center justify-center rounded-full bg-white text-black opacity-0 shadow-sm transition-all group-hover:opacity-100">
                                                    <FiArrowUpRight size={18} />
                                                </span>
                                            </div>
                                        </Link>

                                        <button
                                            type="button"
                                            onClick={() => void toggleWishlist(product._id)}
                                            disabled={wishlistBusy.includes(product._id)}
                                            aria-label={
                                                wishlistIds.includes(product._id)
                                                    ? "Remove from wishlist"
                                                    : "Add to wishlist"
                                            }
                                            aria-pressed={wishlistIds.includes(product._id)}
                                            className={`absolute right-3 top-3 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/95 text-black shadow-sm transition hover:scale-105 disabled:cursor-wait disabled:opacity-50 ${
                                                wishlistIds.includes(product._id)
                                                    ? "text-rose-600"
                                                    : "text-neutral-700"
                                            }`}
                                        >
                                            <FiHeart
                                                size={17}
                                                fill={
                                                    wishlistIds.includes(product._id)
                                                        ? "currentColor"
                                                        : "none"
                                                }
                                            />
                                        </button>
                                    </div>

                                    <div className="mt-4">
                                        <p className="text-[9px] font-semibold tracking-[0.2em] text-neutral-400">
                                            {typeof product.category === "object"
                                                ? product.category.name.toUpperCase()
                                                : "A7 COLLECTION"}
                                        </p>

                                        <Link
                                            to={`/product/${product.slug}`}
                                            className="mt-2 block truncate text-xs font-medium transition hover:text-neutral-500 sm:text-sm"
                                        >
                                            {product.name}
                                        </Link>

                                        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                                            <span className="font-semibold">
                                                ₹{formatPrice(product.price)}
                                            </span>

                                            {hasDiscount && (
                                                <span className="text-neutral-400 line-through">
                                                    ₹{formatPrice(product.originalPrice!)}
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    <div className="mt-4">
                                        <div className="mb-2 flex items-center justify-between">
                                            <label
                                                htmlFor={`size-${product._id}`}
                                                className="text-[9px] font-semibold tracking-[0.16em] text-neutral-500"
                                            >
                                                SELECT SIZE
                                            </label>

                                            <span className="text-[9px] text-neutral-400">
                                                {availableSizes.length} AVAILABLE
                                            </span>
                                        </div>

                                        <select
                                            id={`size-${product._id}`}
                                            value={selectedSize}
                                            onChange={(event) =>
                                                setSelectedSizes((previous) => ({
                                                    ...previous,
                                                    [product._id]: event.target.value,
                                                }))
                                            }
                                            disabled={!availableSizes.length}
                                            className="h-10 w-full border border-neutral-200 bg-white px-3 text-xs outline-none transition focus:border-black disabled:bg-neutral-100"
                                        >
                                            <option value="">
                                                {availableSizes.length
                                                    ? "Choose your size"
                                                    : "Out of stock"}
                                            </option>

                                            {availableSizes.map((item) => (
                                                <option
                                                    key={item.size}
                                                    value={item.size}
                                                >
                                                    {item.size}
                                                </option>
                                            ))}
                                        </select>

                                        <button
                                            type="button"
                                            onClick={() =>
                                                void handleAddToCart(product)
                                            }
                                            disabled={
                                                isAdding ||
                                                !availableSizes.length
                                            }
                                            className="mt-2 flex h-11 w-full items-center justify-center gap-2 bg-[#171717] px-4 text-[9px] font-semibold tracking-[0.16em] text-white transition hover:bg-neutral-700 disabled:cursor-not-allowed disabled:bg-neutral-300"
                                        >
                                            {isAdding ? (
                                                "ADDING..."
                                            ) : (
                                                <>
                                                    <FiShoppingCart size={14} />
                                                    ADD TO CART
                                                </>
                                            )}
                                        </button>

                                        <div
                                            className="min-h-5 pt-2"
                                            aria-live="polite"
                                        >
                                            {feedback && (
                                                <p
                                                    className={`flex items-center gap-1 text-[10px] ${
                                                        feedback.success
                                                            ? "text-green-700"
                                                            : "text-red-600"
                                                    }`}
                                                >
                                                    {feedback.success && (
                                                        <FiCheck size={12} />
                                                    )}
                                                    {feedback.message}
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                ) : (
                    <div className="py-24 text-center">
                        <p className="text-lg font-medium">
                            No products found.
                        </p>

                        <p className="mt-2 text-sm text-neutral-500">
                            Try changing your search or category.
                        </p>

                        <button
                            type="button"
                            onClick={clearFilters}
                            className="mt-6 border border-black px-6 py-3 text-[10px] font-semibold tracking-widest transition hover:bg-black hover:text-white"
                        >
                            CLEAR FILTERS
                        </button>
                    </div>
                )}
            </section>

            <LoginModal
                open={loginOpen}
                onClose={() => {
                    setLoginOpen(false);
                    setPendingWishlistId("");
                }}
                onSuccess={handleLoginSuccess}
            />
        </main>
    );
};

export default Shop;