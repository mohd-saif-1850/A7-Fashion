import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import {
    FiArrowLeft,
    FiArrowUpRight,
    FiHeart,
    FiRefreshCw,
} from "react-icons/fi";

const API_URL = import.meta.env.VITE_PUBLIC_BACKEND?.replace(/\/+$/, "");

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

const normalizeWishlistItem = (item: IWishlistApiItem): IProduct | null => {
    const productId =
        typeof item.productId === "string"
            ? item.productId
            : item.productId?._id;

    if (!productId || !item.slug) return null;

    return {
        _id: productId,
        name: item.name,
        slug: item.slug,
        price: Number(item.price) || 0,
        originalPrice:
            item.originalPrice === undefined
                ? undefined
                : Number(item.originalPrice),
        media: Array.isArray(item.images) ? item.images : [],
    };
};

const Wishlist = () => {
    const [products, setProducts] = useState<IProduct[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [removingId, setRemovingId] = useState<string | null>(null);

    const loadWishlist = useCallback(async () => {
        if (!API_URL) {
            setError("Backend URL is not configured. Check VITE_PUBLIC_BACKEND.");
            setLoading(false);
            return;
        }

        try {
            setLoading(true);
            setError("");

            const response = await axios.get(`${API_URL}/wishlist`, {
                withCredentials: true,
            });

            const payload = response.data?.data ?? response.data;
            const entries: IWishlistApiItem[] = Array.isArray(payload?.items)
                ? payload.items
                : [];

            const normalized = entries
                .map(normalizeWishlistItem)
                .filter((product): product is IProduct => product !== null);

            setProducts(normalized);
        } catch (err) {
            if (axios.isAxiosError(err)) {
                if (err.response?.status === 401) {
                    setError("Please log in to view your wishlist.");
                } else {
                    setError(
                        err.response?.data?.message ||
                            err.message ||
                            "Unable to load your wishlist."
                    );
                }
            } else {
                setError(
                    err instanceof Error
                        ? err.message
                        : "Unable to load your wishlist."
                );
            }
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadWishlist();
    }, [loadWishlist]);

    useEffect(() => {
        const handleWishlistUpdate = () => {
            void loadWishlist();
        };

        window.addEventListener("wishlist-updated", handleWishlistUpdate);
        return () =>
            window.removeEventListener("wishlist-updated", handleWishlistUpdate);
    }, [loadWishlist]);

    const removeFromWishlist = async (productId: string) => {
        if (!API_URL || removingId) return;

        try {
            setRemovingId(productId);
            setError("");

            const response = await axios.post(
                `${API_URL}/wishlist/remove`,
                { productId },
                { withCredentials: true }
            );

            if (response.data?.success === false) {
                throw new Error(
                    response.data.message || "Unable to remove this item."
                );
            }

            setProducts((current) =>
                current.filter((product) => product._id !== productId)
            );
            window.dispatchEvent(new Event("wishlist-updated"));
        } catch (err) {
            if (axios.isAxiosError(err)) {
                setError(
                    err.response?.data?.message ||
                        err.message ||
                        "Unable to remove this item."
                );
            } else {
                setError(
                    err instanceof Error
                        ? err.message
                        : "Unable to remove this item."
                );
            }
        } finally {
            setRemovingId(null);
        }
    };

    return (
        <main className="min-h-screen bg-white text-[#171717]">
            <section className="mx-auto max-w-[1440px] px-5 pb-20 pt-10 sm:px-10 lg:px-16">
                <div className="mb-8 flex items-center justify-between border-b border-neutral-200 pb-6">
                    <div>
                        <Link
                            to="/shop"
                            className="mb-5 inline-flex items-center gap-2 text-[10px] font-semibold tracking-[0.16em] text-neutral-500 transition hover:text-black"
                        >
                            <FiArrowLeft size={14} />
                            CONTINUE SHOPPING
                        </Link>
                        <h1 className="font-serif text-3xl sm:text-4xl">
                            My Wishlist
                        </h1>
                        <p className="mt-2 text-xs text-neutral-500">
                            {loading
                                ? "Loading saved pieces..."
                                : `${products.length} saved ${
                                      products.length === 1 ? "piece" : "pieces"
                                  }`}
                        </p>
                    </div>

                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#F5F4F1]">
                        <FiHeart size={20} />
                    </div>
                </div>

                {error && (
                    <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border border-neutral-200 bg-[#F8F7F4] px-4 py-3 text-xs">
                        <span>{error}</span>
                        <div className="flex items-center gap-4">
                            {error.toLowerCase().includes("log in") && (
                                <Link
                                    to="/login"
                                    className="font-semibold underline underline-offset-4"
                                >
                                    LOG IN
                                </Link>
                            )}
                            <button
                                type="button"
                                onClick={() => void loadWishlist()}
                                className="inline-flex items-center gap-2 font-semibold"
                            >
                                <FiRefreshCw size={13} />
                                RETRY
                            </button>
                        </div>
                    </div>
                )}

                {loading ? (
                    <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-4">
                        {Array.from({ length: 4 }).map((_, index) => (
                            <div key={index}>
                                <div className="aspect-[3/4] animate-pulse bg-neutral-100" />
                                <div className="mt-4 h-3 w-2/3 animate-pulse bg-neutral-100" />
                                <div className="mt-3 h-3 w-1/3 animate-pulse bg-neutral-100" />
                            </div>
                        ))}
                    </div>
                ) : products.length > 0 ? (
                    <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-4">
                        {products.map((product) => {
                            const image = getImage(product);

                            return (
                                <article
                                    key={product._id}
                                    className="group min-w-0"
                                >
                                    <div className="relative aspect-[3/4] overflow-hidden bg-[#F1F0EC]">
                                        <Link
                                            to={`/product/${product.slug}`}
                                            aria-label={`View ${product.name}`}
                                            className="block h-full w-full"
                                        >
                                            {image ? (
                                                <img
                                                    src={image}
                                                    alt={product.name}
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
                                            aria-label={`Remove ${product.name} from wishlist`}
                                            disabled={removingId === product._id}
                                            onClick={() =>
                                                void removeFromWishlist(product._id)
                                            }
                                            className="absolute right-3 top-3 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white text-rose-500 shadow-sm transition hover:scale-105 disabled:opacity-50"
                                        >
                                            <FiHeart
                                                size={18}
                                                className="fill-rose-500"
                                            />
                                        </button>

                                        <Link
                                            to={`/product/${product.slug}`}
                                            aria-label={`Open ${product.name}`}
                                            className="absolute bottom-3 right-3 flex h-9 w-9 items-center justify-center rounded-full bg-white text-black opacity-0 shadow-sm transition group-hover:opacity-100"
                                        >
                                            <FiArrowUpRight size={18} />
                                        </Link>
                                    </div>

                                    <Link
                                        to={`/product/${product.slug}`}
                                        className="block"
                                    >
                                        <div className="mt-4">
                                            <p className="truncate text-xs font-medium sm:text-sm">
                                                {product.name}
                                            </p>
                                            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                                                <span className="font-semibold">
                                                    ₹{formatPrice(product.price)}
                                                </span>
                                                {product.originalPrice !== undefined &&
                                                    product.originalPrice >
                                                        product.price && (
                                                        <span className="text-neutral-400 line-through">
                                                            ₹
                                                            {formatPrice(
                                                                product.originalPrice
                                                            )}
                                                        </span>
                                                    )}
                                            </div>
                                        </div>
                                    </Link>

                                    <Link
                                        to={`/product/${product.slug}`}
                                        className="mt-4 flex h-10 w-full items-center justify-center gap-2 border border-neutral-300 text-[9px] font-semibold tracking-[0.15em] transition hover:border-black hover:bg-black hover:text-white"
                                    >
                                        VIEW PRODUCT
                                        <FiArrowUpRight size={13} />
                                    </Link>
                                </article>
                            );
                        })}
                    </div>
                ) : (
                    <div className="flex min-h-[420px] flex-col items-center justify-center text-center">
                        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#F5F4F1]">
                            <FiHeart size={25} className="text-neutral-500" />
                        </div>
                        <h2 className="mt-6 font-serif text-2xl">
                            Your wishlist is empty
                        </h2>
                        <p className="mt-3 max-w-sm text-sm leading-6 text-neutral-500">
                            Save the pieces you love and they will be waiting
                            here for you.
                        </p>
                        <Link
                            to="/shop"
                            className="mt-7 inline-flex h-12 items-center gap-2 bg-[#171717] px-7 text-[10px] font-semibold tracking-[0.16em] text-white transition hover:bg-neutral-700"
                        >
                            EXPLORE COLLECTION
                            <FiArrowUpRight size={15} />
                        </Link>
                    </div>
                )}
            </section>
        </main>
    );
};

export default Wishlist;
