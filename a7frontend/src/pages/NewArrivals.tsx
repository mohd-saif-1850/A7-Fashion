import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import {
    FiArrowUpRight,
    FiCheck,
    FiShoppingCart,
} from "react-icons/fi";
import LoginModal from "../components/LoginModal";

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

const formatPrice = (price: number) =>
    new Intl.NumberFormat("en-IN", {
        maximumFractionDigits: 0,
    }).format(price);

const NewArrivals = () => {
    const location = useLocation();
    const navigate = useNavigate();

    const [products, setProducts] = useState<IProduct[]>([]);
    const [selectedSizes, setSelectedSizes] = useState<Record<string, string>>({});
    const [addingProductId, setAddingProductId] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [retryKey, setRetryKey] = useState(0);
    const [loginOpen, setLoginOpen] = useState(false);

    const [cartFeedback, setCartFeedback] = useState<{
        productId: string;
        message: string;
        success: boolean;
    } | null>(null);

    useEffect(() => {
        const controller = new AbortController();

        const loadProducts = async () => {
            if (!API_URL) {
                setError("Backend URL is not configured.");
                setLoading(false);
                return;
            }

            try {
                setLoading(true);
                setError("");

                const response = await axios.get(
                    `${API_URL}/products/new-arrivals`,
                    {
                        params: { limit: 12 },
                        signal: controller.signal,
                        withCredentials: true,
                    }
                );

                if (!response.data.success) {
                    throw new Error(
                        response.data.message || "Unable to load new arrivals."
                    );
                }

                setProducts(response.data.products || []);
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

        void loadProducts();

        return () => controller.abort();
    }, [retryKey]);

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

        if (!API_URL) return;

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
                { withCredentials: true }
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
        }
    };

    return (
        <main className="min-h-screen bg-white text-[#171717]">
            <section className="mx-auto max-w-[1600px] px-4 pb-20 pt-8 sm:px-8 lg:px-12">
                <div className="relative overflow-hidden bg-[#171717] px-6 py-16 text-white sm:px-12 sm:py-24">
                    <div className="absolute -right-20 -top-32 h-80 w-80 rounded-full border border-white/10" />
                    <div className="absolute -right-10 -top-20 h-60 w-60 rounded-full border border-white/10" />

                    <div className="relative max-w-2xl">
                        <p className="text-[9px] font-semibold tracking-[0.4em] text-[#C5A878]">
                            A7 / THE LATEST COLLECTION
                        </p>

                        <h1 className="mt-6 font-serif text-4xl leading-tight sm:text-6xl">
                            New Arrivals
                        </h1>

                        <p className="mt-5 max-w-md text-xs leading-7 text-neutral-400 sm:text-sm">
                            Discover the latest additions to our collection.
                            Fresh styles, considered details, and everyday
                            pieces made to stand out.
                        </p>

                        <div className="mt-8 flex items-center gap-3">
                            <span className="h-px w-10 bg-[#C5A878]" />
                            <span className="text-[9px] tracking-[0.25em] text-neutral-300">
                                DISCOVER WHAT'S NEW
                            </span>
                        </div>
                    </div>
                </div>

                <div className="mt-12 flex items-end justify-between border-b border-neutral-200 pb-5">
                    <div>
                        <p className="text-[9px] font-semibold tracking-[0.3em] text-neutral-400">
                            JUST LANDED
                        </p>
                        <h2 className="mt-2 font-serif text-2xl sm:text-3xl">
                            Latest Pieces
                        </h2>
                    </div>

                    <p className="text-[9px] tracking-widest text-neutral-400">
                        {loading ? "LOADING" : `${products.length} PRODUCTS`}
                    </p>
                </div>

                {error ? (
                    <div className="py-24 text-center">
                        <p className="text-sm text-red-600">{error}</p>
                        <button
                            type="button"
                            onClick={() => setRetryKey((value) => value + 1)}
                            className="mt-5 border border-black px-6 py-3 text-[10px] font-semibold tracking-widest hover:bg-black hover:text-white"
                        >
                            TRY AGAIN
                        </button>
                    </div>
                ) : loading ? (
                    <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-4">
                        {Array.from({ length: 8 }).map((_, index) => (
                            <div key={index}>
                                <div className="aspect-[3/4] animate-pulse bg-neutral-100" />
                                <div className="mt-4 h-3 w-2/3 animate-pulse bg-neutral-100" />
                                <div className="mt-3 h-4 w-1/3 animate-pulse bg-neutral-100" />
                            </div>
                        ))}
                    </div>
                ) : products.length ? (
                    <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 sm:gap-x-6 sm:gap-y-12 lg:grid-cols-4">
                        {products.map((product) => {
                            const image = getImage(product);
                            const hasDiscount =
                                product.originalPrice !== undefined &&
                                product.originalPrice > product.price;

                            const availableSizes = (product.sizes || []).filter(
                                (item) => item.stock > 0
                            );

                            const feedback =
                                cartFeedback?.productId === product._id
                                    ? cartFeedback
                                    : null;

                            const isAdding =
                                addingProductId === product._id;

                            return (
                                <article
                                    key={product._id}
                                    className="group min-w-0"
                                >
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

                                            <span className="absolute left-3 top-3 bg-[#171717] px-3 py-2 text-[8px] font-semibold tracking-[0.15em] text-white sm:left-4 sm:top-4">
                                                NEW
                                            </span>

                                            <span className="absolute bottom-3 right-3 flex h-9 w-9 items-center justify-center rounded-full bg-white text-black opacity-0 shadow-sm transition-all group-hover:opacity-100">
                                                <FiArrowUpRight size={18} />
                                            </span>
                                        </div>
                                    </Link>

                                    <div className="mt-4">
                                        <p className="text-[9px] font-semibold tracking-[0.2em] text-neutral-400">
                                            {typeof product.category === "object"
                                                ? product.category.name.toUpperCase()
                                                : "A7 COLLECTION"}
                                        </p>

                                        <Link
                                            to={`/product/${product.slug}`}
                                            className="mt-2 block truncate text-xs font-medium hover:text-neutral-500 sm:text-sm"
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
                                            value={selectedSizes[product._id] || ""}
                                            onChange={(event) =>
                                                setSelectedSizes((previous) => ({
                                                    ...previous,
                                                    [product._id]: event.target.value,
                                                }))
                                            }
                                            disabled={!availableSizes.length}
                                            className="h-10 w-full border border-neutral-200 bg-white px-3 text-xs outline-none focus:border-black disabled:bg-neutral-100"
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
                                            onClick={() => void handleAddToCart(product)}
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
                        <p className="font-serif text-2xl">
                            Nothing new just yet.
                        </p>
                        <p className="mt-3 text-sm text-neutral-500">
                            Check back soon for our latest arrivals.
                        </p>
                        <Link
                            to="/shop"
                            className="mt-7 inline-flex items-center gap-2 border border-black px-6 py-3 text-[10px] font-semibold tracking-widest transition hover:bg-black hover:text-white"
                        >
                            EXPLORE COLLECTION
                            <FiArrowUpRight size={14} />
                        </Link>
                    </div>
                )}
            </section>

            <LoginModal
                open={loginOpen}
                onClose={() => setLoginOpen(false)}
                onSuccess={handleLoginSuccess}
            />
        </main>
    );
};

export default NewArrivals;