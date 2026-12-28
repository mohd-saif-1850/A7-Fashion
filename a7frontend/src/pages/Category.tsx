import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { FiArrowUpRight, FiHeart, FiSliders, FiX } from "react-icons/fi";

const API_URL = import.meta.env.VITE_PUBLIC_BACKEND?.replace(/\/+$/, "");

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

const imageOf = (product: IProduct) => {
    const image = product.media?.find(
        (media) =>
            media.resourceType !== "video" &&
            (media.url || media.secure_url || media.secureUrl)
    );

    return image?.url || image?.secure_url || image?.secureUrl || "";
};

const money = (value: number) =>
    new Intl.NumberFormat("en-IN", {
        maximumFractionDigits: 0,
    }).format(value);

const Category = () => {
    const { slug } = useParams<{ slug: string }>();

    const [products, setProducts] = useState<IProduct[]>([]);
    const [category, setCategory] = useState<ICategory | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [sort, setSort] = useState("newest");
    const [maxPrice, setMaxPrice] = useState(10000);
    const [filterOpen, setFilterOpen] = useState(false);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [wishlistIds, setWishlistIds] = useState<string[]>([]);
    const [wishlistBusy, setWishlistBusy] = useState<string | null>(null);
    const [wishlistError, setWishlistError] = useState("");

    useEffect(() => {
        if (!API_URL || !slug) return;

        const controller = new AbortController();

        const loadCategory = async () => {
            try {
                setLoading(true);
                setError("");

                const categoryResponse = await fetch(
                    `${API_URL}/categories/get-all-category`,
                    { signal: controller.signal }
                );

                if (!categoryResponse.ok) {
                    throw new Error("Unable to load categories.");
                }

                const categoryData = await categoryResponse.json();

                const selectedCategory: ICategory | undefined =
                    categoryData.categories?.find(
                        (item: ICategory) => item.slug === slug
                    );

                if (!selectedCategory) {
                    throw new Error("This collection could not be found.");
                }

                setCategory(selectedCategory);

                const query = new URLSearchParams({
                    category: selectedCategory._id,
                    page: String(page),
                    limit: "12",
                    sort,
                    maxPrice: String(maxPrice),
                });

                const productResponse = await fetch(
                    `${API_URL}/products/get-all-product?${query}`,
                    { signal: controller.signal }
                );

                if (!productResponse.ok) {
                    throw new Error("Unable to load this collection.");
                }

                const productData = await productResponse.json();

                if (!productData.success) {
                    throw new Error(
                        productData.message || "Unable to load products."
                    );
                }

                setProducts(productData.products || []);
                setTotalPages(productData.totalPages || 1);
            } catch (err) {
                if (err instanceof Error && err.name === "AbortError") return;

                setError(
                    err instanceof Error
                        ? err.message
                        : "Something went wrong."
                );
            } finally {
                if (!controller.signal.aborted) setLoading(false);
            }
        };

        void loadCategory();

        return () => controller.abort();
    }, [slug, page, sort, maxPrice]);

    useEffect(() => {
        if (!API_URL) return;

        const controller = new AbortController();

        const loadWishlist = async () => {
            try {
                const response = await fetch(`${API_URL}/wishlist/`, {
                    credentials: "include",
                    signal: controller.signal,
                });

                if (!response.ok) return;

                const result = await response.json();
                const items =
                    result.items ||
                    result.data?.items ||
                    result.wishlist ||
                    result.data?.wishlist ||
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

                if (!controller.signal.aborted) setWishlistIds(ids);
            } catch {
                if (!controller.signal.aborted) setWishlistIds([]);
            }
        };

        void loadWishlist();

        return () => controller.abort();
    }, []);

    const toggleWishlist = async (productId: string) => {
        if (!API_URL || wishlistBusy) return;

        setWishlistBusy(productId);
        setWishlistError("");

        try {
            const response = await fetch(`${API_URL}/wishlist/toggle`, {
                method: "POST",
                credentials: "include",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ productId }),
            });

            if (response.status === 401) {
                setWishlistError("Please log in to manage your wishlist.");
                return;
            }

            const result = await response.json();

            if (!response.ok || result.success === false) {
                throw new Error(result.message || "Unable to update wishlist.");
            }

            const isWishlisted =
                result.data?.isWishlisted ??
                result.isWishlisted ??
                !wishlistIds.includes(productId);

            setWishlistIds((current) =>
                isWishlisted
                    ? current.includes(productId) ? current : [...current, productId]
                    : current.filter((id) => id !== productId)
            );

            window.dispatchEvent(new Event("wishlist-updated"));
        } catch (err) {
            setWishlistError(
                err instanceof Error ? err.message : "Unable to update wishlist."
            );
        } finally {
            setWishlistBusy(null);
        }
    };

    const visibleProducts = useMemo(
        () => products.filter((product) => product.isActive !== false),
        [products]
    );

    return (
        <main className="min-h-screen bg-white text-[#171717]">
            <section className="relative flex min-h-[340px] items-end overflow-hidden bg-[#292824] px-6 py-16 sm:min-h-[440px] sm:px-12 lg:px-20">
                <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/35 to-transparent" />

                <div className="relative mx-auto w-full max-w-[1440px] text-white">
                    <p className="text-[10px] font-semibold tracking-[0.35em] text-white/60">
                        A7 FASHION / COLLECTION
                    </p>

                    <h1 className="mt-5 text-5xl font-medium tracking-tight sm:text-7xl">
                        {category?.name || "The collection"}
                        <span className="font-serif italic font-normal">.</span>
                    </h1>

                    <p className="mt-5 max-w-lg text-sm leading-7 text-white/70">
                        Discover the A7 FASHION men's collection. Modern
                        silhouettes, considered details and everyday style.
                    </p>
                </div>
            </section>

            <div className="mx-auto max-w-[1440px] px-6 py-10 sm:px-12 lg:px-20">
                <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-neutral-200 pb-6">
                    <div>
                        <p className="text-[10px] tracking-[0.2em] text-neutral-400">
                            THE COLLECTION
                        </p>
                        <p className="mt-2 text-sm">
                            {loading ? "Loading pieces..." : `${visibleProducts.length} pieces`}
                        </p>
                    </div>

                    <div className="flex items-center gap-3">
                        <button
                            onClick={() => setFilterOpen(!filterOpen)}
                            className="flex items-center gap-2 border border-neutral-300 px-4 py-3 text-[10px] font-semibold tracking-wider transition hover:border-black"
                        >
                            <FiSliders />
                            FILTER
                        </button>

                        <select
                            value={sort}
                            onChange={(event) => {
                                setSort(event.target.value);
                                setPage(1);
                            }}
                            className="border border-neutral-300 bg-white px-3 py-3 text-[10px] font-semibold tracking-wider outline-none"
                        >
                            <option value="newest">NEWEST</option>
                            <option value="price-low">PRICE: LOW TO HIGH</option>
                            <option value="price-high">PRICE: HIGH TO LOW</option>
                        </select>
                    </div>
                </div>

                {filterOpen && (
                    <div className="mb-8 flex flex-wrap items-center justify-between gap-5 border border-neutral-200 bg-[#F8F7F4] p-6">
                        <div className="w-full max-w-sm">
                            <div className="flex justify-between text-xs">
                                <label className="font-semibold tracking-wider">
                                    MAXIMUM PRICE
                                </label>
                                <span>₹{money(maxPrice)}</span>
                            </div>

                            <input
                                type="range"
                                min="500"
                                max="10000"
                                step="500"
                                value={maxPrice}
                                onChange={(event) => {
                                    setMaxPrice(Number(event.target.value));
                                    setPage(1);
                                }}
                                className="mt-5 w-full accent-black"
                            />
                        </div>

                        <button
                            onClick={() => {
                                setMaxPrice(10000);
                                setSort("newest");
                                setPage(1);
                            }}
                            className="text-xs font-semibold underline underline-offset-4"
                        >
                            RESET FILTERS
                        </button>

                        <button
                            onClick={() => setFilterOpen(false)}
                            className="flex items-center gap-2 text-xs"
                        >
                            CLOSE <FiX />
                        </button>
                    </div>
                )}

                {wishlistError && (
                    <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border border-neutral-200 bg-[#F8F7F4] px-4 py-3 text-xs">
                        <span>{wishlistError}</span>
                        {wishlistError.includes("log in") && (
                            <Link to="/login" className="font-semibold underline underline-offset-4">
                                LOG IN
                            </Link>
                        )}
                    </div>
                )}

                {error ? (
                    <div className="py-24 text-center">
                        <p className="text-sm text-red-600">{error}</p>
                        <Link to="/shop" className="mt-5 inline-block text-xs underline">
                            BACK TO SHOP
                        </Link>
                    </div>
                ) : loading ? (
                    <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
                        {[1, 2, 3, 4, 5, 6, 7, 8].map((item) => (
                            <div key={item}>
                                <div className="aspect-[3/4] animate-pulse bg-neutral-100" />
                                <div className="mt-4 h-3 w-2/3 animate-pulse bg-neutral-100" />
                                <div className="mt-3 h-3 w-1/3 animate-pulse bg-neutral-100" />
                            </div>
                        ))}
                    </div>
                ) : visibleProducts.length ? (
                    <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
                        {visibleProducts.map((product) => {
                            const isWishlisted = wishlistIds.includes(product._id);

                            return (
                                <article key={product._id} className="group relative min-w-0">
                                    <Link
                                        to={`/product/${product.slug}`}
                                        className="block"
                                    >
                                        <div className="relative aspect-[3/4] overflow-hidden bg-[#F0EFEC]">
                                            {imageOf(product) ? (
                                                <img
                                                    src={imageOf(product)}
                                                    alt={product.name}
                                                    loading="lazy"
                                                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                                                />
                                            ) : (
                                                <div className="flex h-full items-center justify-center text-xs tracking-widest text-neutral-400">
                                                    A7 FASHION
                                                </div>
                                            )}

                                            <span className="absolute bottom-4 right-4 flex h-10 w-10 items-center justify-center rounded-full bg-white text-black opacity-0 shadow-sm transition-all group-hover:opacity-100">
                                                <FiArrowUpRight size={19} />
                                            </span>
                                        </div>

                                        <div className="mt-4">
                                            <h2 className="truncate text-xs font-medium sm:text-sm">
                                                {product.name}
                                            </h2>

                                            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                                                <span className="font-semibold">
                                                    ₹{money(product.price)}
                                                </span>

                                                {product.originalPrice &&
                                                    product.originalPrice > product.price && (
                                                        <span className="text-neutral-400 line-through">
                                                            ₹{money(product.originalPrice)}
                                                        </span>
                                                    )}
                                            </div>
                                        </div>
                                    </Link>

                                    <button
                                        type="button"
                                        aria-label={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
                                        aria-pressed={isWishlisted}
                                        disabled={wishlistBusy === product._id}
                                        onClick={() => void toggleWishlist(product._id)}
                                        className="absolute right-3 top-3 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/95 text-neutral-800 shadow-sm transition hover:scale-105 disabled:opacity-50"
                                    >
                                        <FiHeart
                                            size={18}
                                            className={isWishlisted ? "fill-rose-500 text-rose-500" : ""}
                                        />
                                    </button>
                                </article>
                            );
                        })}
                    </div>
                ) : (
                    <div className="py-28 text-center">
                        <p className="font-serif text-3xl italic">
                            Nothing here just yet.
                        </p>
                        <p className="mt-3 text-sm text-neutral-500">
                            New pieces are on their way.
                        </p>
                        <Link
                            to="/shop"
                            className="mt-7 inline-block border-b border-black pb-2 text-[10px] font-semibold tracking-widest"
                        >
                            EXPLORE ALL COLLECTIONS
                        </Link>
                    </div>
                )}

                {!loading && totalPages > 1 && (
                    <div className="mt-16 flex items-center justify-center gap-5">
                        <button
                            disabled={page <= 1}
                            onClick={() => setPage((current) => current - 1)}
                            className="border border-neutral-300 px-5 py-3 text-xs disabled:opacity-30"
                        >
                            PREVIOUS
                        </button>

                        <span className="text-xs tabular-nums">
                            {page} / {totalPages}
                        </span>

                        <button
                            disabled={page >= totalPages}
                            onClick={() => setPage((current) => current + 1)}
                            className="border border-neutral-300 px-5 py-3 text-xs disabled:opacity-30"
                        >
                            NEXT
                        </button>
                    </div>
                )}
            </div>
        </main>
    );
};

export default Category;