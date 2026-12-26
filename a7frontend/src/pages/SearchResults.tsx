import { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import axios from "axios";
import {
    FiArrowRight,
    FiChevronLeft,
    FiChevronRight,
    FiSearch,
    FiSliders,
} from "react-icons/fi";

const API_URL = import.meta.env.VITE_PUBLIC_BACKEND?.replace(/\/+$/, "");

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
    success: boolean;
    query?: string;
    totalProducts?: number;
    currentPage?: number;
    totalPages?: number;
    products?: IProduct[];
    message?: string;
}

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
        maximumFractionDigits: 0,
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
        { value: product.description, weight: 1 },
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

const SearchResults = () => {
    const location = useLocation();

    const query = new URLSearchParams(location.search)
        .get("q")
        ?.trim() || "";

    const [products, setProducts] = useState<IProduct[]>([]);
    const [relatedProducts, setRelatedProducts] = useState<IProduct[]>([]);
    const [loading, setLoading] = useState(true);
    const [relatedLoading, setRelatedLoading] = useState(false);
    const [error, setError] = useState("");
    const [totalProducts, setTotalProducts] = useState(0);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [sort, setSort] = useState("relevance");
    const [showSort, setShowSort] = useState(false);

    const pageSize = 12;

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

            if (!API_URL) {
                setError("Backend URL is not configured.");
                setLoading(false);
                return;
            }

            try {
                setLoading(true);
                setError("");
                setRelatedProducts([]);

                const response = await axios.get<SearchResponse>(
                    `${API_URL}/products/search`,
                    {
                        params: {
                            q: query,
                            page: currentPage,
                            limit: pageSize,
                        },
                        withCredentials: true,
                        signal: controller.signal,
                    }
                );

                if (controller.signal.aborted) return;

                const resultProducts = response.data?.products || [];

                setProducts(resultProducts);
                setTotalProducts(
                    response.data?.totalProducts || 0
                );
                setTotalPages(
                    Math.max(response.data?.totalPages || 1, 1)
                );

                if (resultProducts.length === 0) {
                    setRelatedLoading(true);

                    try {
                        const relatedResponse = await axios.get(
                            `${API_URL}/products/get-all-product`,
                            {
                                params: {
                                    page: 1,
                                    limit: 100,
                                },
                                withCredentials: true,
                                signal: controller.signal,
                            }
                        );

                        if (controller.signal.aborted) return;

                        const allProducts: IProduct[] =
                            relatedResponse.data?.products || [];

                        const rankedProducts = allProducts
                            .filter(
                                (product) =>
                                    product.isActive !== false
                            )
                            .map((product) => ({
                                product,
                                score: getSearchScore(product, query),
                            }))
                            .filter((item) => item.score > 0)
                            .sort(
                                (a, b) => b.score - a.score
                            )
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
                    controller.signal.aborted ||
                    axios.isCancel(err)
                ) {
                    return;
                }

                setError(
                    axios.isAxiosError(err)
                        ? err.response?.data?.message ||
                              "Unable to search products. Please try again."
                        : "Something went wrong while searching."
                );

                setProducts([]);
                setRelatedProducts([]);
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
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

    const changePage = (page: number) => {
        if (page < 1 || page > totalPages) return;

        setCurrentPage(page);

        window.scrollTo({
            top: 0,
            behavior: "smooth",
        });
    };

    if (query.length < 2) {
        return (
            <main className="flex min-h-[65vh] flex-col items-center justify-center px-5 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-neutral-100">
                    <FiSearch size={25} className="text-neutral-500" />
                </div>

                <h1 className="mt-6 text-2xl font-medium tracking-tight">
                    What are you looking for?
                </h1>

                <p className="mt-3 max-w-sm text-sm leading-6 text-neutral-500">
                    Enter at least two characters to search our collection.
                </p>

                <Link
                    to="/shop"
                    className="mt-7 flex items-center gap-2 bg-black px-7 py-3.5 text-xs font-semibold tracking-widest text-white transition hover:bg-neutral-800"
                >
                    EXPLORE SHOP
                    <FiArrowRight size={15} />
                </Link>
            </main>
        );
    }

    return (
        <main className="min-h-screen bg-white text-[#171717]">
            <div className="mx-auto max-w-[1500px] px-5 pb-20 pt-10 sm:px-8 lg:px-12">
                <div className="border-b border-neutral-200 pb-8">
                    <p className="text-[10px] font-semibold tracking-[0.3em] text-neutral-400">
                        A7 / SEARCH
                    </p>

                    <h1 className="mt-4 text-3xl font-medium tracking-tight sm:text-4xl">
                        Search results
                    </h1>

                    <p className="mt-3 text-sm text-neutral-500">
                        Showing results for{" "}
                        <span className="font-semibold text-neutral-900">
                            "{query}"
                        </span>
                    </p>

                    {!loading && (
                        <p className="mt-2 text-xs text-neutral-400">
                            {totalProducts}{" "}
                            {totalProducts === 1 ? "product" : "products"} found
                        </p>
                    )}
                </div>

                {loading ? (
                    <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-9 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-4">
                        {Array.from({ length: 8 }).map((_, index) => (
                            <div key={index} className="animate-pulse">
                                <div className="aspect-[3/4] bg-neutral-100" />
                                <div className="mt-4 h-3 w-1/3 bg-neutral-100" />
                                <div className="mt-3 h-4 w-3/4 bg-neutral-100" />
                                <div className="mt-3 h-3 w-1/2 bg-neutral-100" />
                            </div>
                        ))}
                    </div>
                ) : error ? (
                    <div className="flex min-h-[40vh] flex-col items-center justify-center text-center">
                        <p className="text-sm font-semibold text-red-600">
                            Search failed
                        </p>

                        <p className="mt-2 max-w-md text-sm text-neutral-500">
                            {error}
                        </p>

                        <button
                            type="button"
                            onClick={() => window.location.reload()}
                            className="mt-6 bg-black px-6 py-3 text-xs font-semibold text-white transition hover:bg-neutral-800"
                        >
                            TRY AGAIN
                        </button>
                    </div>
                ) : products.length > 0 ? (
                    <>
                        <div className="flex flex-wrap items-center justify-between gap-4 py-6">
                            <p className="text-xs text-neutral-500">
                                Page {currentPage} of {totalPages}
                            </p>

                            <div className="relative">
                                <button
                                    type="button"
                                    onClick={() => setShowSort((value) => !value)}
                                    className="flex items-center gap-2 border border-neutral-200 px-4 py-2.5 text-xs font-medium transition hover:border-black"
                                >
                                    <FiSliders size={15} />
                                    Sort products
                                    <FiChevronRight
                                        size={14}
                                        className={`transition-transform ${
                                            showSort ? "rotate-90" : ""
                                        }`}
                                    />
                                </button>

                                {showSort && (
                                    <div className="absolute right-0 top-full z-20 mt-2 w-48 overflow-hidden rounded-xl border border-neutral-100 bg-white py-2 shadow-xl">
                                        {[
                                            ["relevance", "Relevance"],
                                            ["newest", "Newest"],
                                            ["price-low", "Price: Low to High"],
                                            ["price-high", "Price: High to Low"],
                                        ].map(([value, label]) => (
                                            <button
                                                type="button"
                                                key={value}
                                                onClick={() => {
                                                    setSort(value);
                                                    setShowSort(false);
                                                }}
                                                className={`block w-full px-4 py-3 text-left text-xs transition hover:bg-neutral-50 ${
                                                    sort === value
                                                        ? "font-semibold text-black"
                                                        : "text-neutral-500"
                                                }`}
                                            >
                                                {label}
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-4">
                            {displayedProducts.map((product) => {
                                const image = getProductImages(product)[0];
                                const discount = getDiscount(
                                    product.price,
                                    product.originalPrice
                                );

                                return (
                                    <Link
                                        to={`/product/${product.slug || product._id}`}
                                        key={product._id}
                                        className="group min-w-0"
                                    >
                                        <div className="relative aspect-[3/4] overflow-hidden bg-[#F1F0EC]">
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

                                            {discount > 0 && (
                                                <span className="absolute left-3 top-3 bg-white px-2.5 py-1.5 text-[9px] font-semibold tracking-wide">
                                                    {discount}% OFF
                                                </span>
                                            )}

                                            <span className="absolute bottom-3 right-3 flex h-9 w-9 items-center justify-center rounded-full bg-white text-black opacity-0 transition group-hover:opacity-100">
                                                <FiArrowRight size={17} />
                                            </span>
                                        </div>

                                        <p className="mt-4 truncate text-[9px] font-semibold tracking-[0.18em] text-neutral-400">
                                            {getCategoryName(product.category).toUpperCase()}
                                        </p>

                                        <h2 className="mt-2 line-clamp-2 min-h-9 text-xs font-medium sm:text-sm">
                                            {product.name}
                                        </h2>

                                        {product.color && (
                                            <p className="mt-1 truncate text-[10px] text-neutral-500">
                                                {product.color}
                                            </p>
                                        )}

                                        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                                            <span className="font-semibold">
                                                ₹{formatPrice(product.price)}
                                            </span>

                                            {product.originalPrice &&
                                                product.originalPrice > product.price && (
                                                    <span className="text-neutral-400 line-through">
                                                        ₹{formatPrice(product.originalPrice)}
                                                    </span>
                                                )}
                                        </div>
                                    </Link>
                                );
                            })}
                        </div>

                        {totalPages > 1 && (
                            <div className="mt-16 flex items-center justify-center gap-2">
                                <button
                                    type="button"
                                    disabled={currentPage === 1}
                                    onClick={() => changePage(currentPage - 1)}
                                    className="flex h-10 w-10 items-center justify-center border border-neutral-200 transition hover:border-black disabled:cursor-not-allowed disabled:opacity-30"
                                    aria-label="Previous page"
                                >
                                    <FiChevronLeft size={17} />
                                </button>

                                {Array.from(
                                    { length: totalPages },
                                    (_, index) => index + 1
                                )
                                    .filter(
                                        (page) =>
                                            page === 1 ||
                                            page === totalPages ||
                                            Math.abs(page - currentPage) <= 1
                                    )
                                    .map((page, index, pages) => (
                                        <span
                                            key={page}
                                            className="flex items-center gap-2"
                                        >
                                            {index > 0 &&
                                                page - pages[index - 1] > 1 && (
                                                    <span className="px-1 text-xs text-neutral-400">
                                                        ...
                                                    </span>
                                                )}

                                            <button
                                                type="button"
                                                onClick={() => changePage(page)}
                                                className={`h-10 min-w-10 border px-3 text-xs transition ${
                                                    currentPage === page
                                                        ? "border-black bg-black text-white"
                                                        : "border-neutral-200 hover:border-black"
                                                }`}
                                            >
                                                {page}
                                            </button>
                                        </span>
                                    ))}

                                <button
                                    type="button"
                                    disabled={currentPage === totalPages}
                                    onClick={() => changePage(currentPage + 1)}
                                    className="flex h-10 w-10 items-center justify-center border border-neutral-200 transition hover:border-black disabled:cursor-not-allowed disabled:opacity-30"
                                    aria-label="Next page"
                                >
                                    <FiChevronRight size={17} />
                                </button>
                            </div>
                        )}
                    </>
                ) : (
                    <section className="py-16">
                        <div className="mx-auto max-w-lg text-center">
                            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-neutral-100">
                                <FiSearch
                                    size={25}
                                    className="text-neutral-400"
                                />
                            </div>

                            <h2 className="mt-6 text-2xl font-medium tracking-tight">
                                No exact matches
                            </h2>

                            <p className="mt-3 text-sm leading-6 text-neutral-500">
                                We couldn't find a product matching "{query}".
                                Try a different keyword or explore these related products.
                            </p>

                            <Link
                                to="/shop"
                                className="mt-7 inline-flex items-center gap-2 bg-black px-7 py-3.5 text-xs font-semibold tracking-widest text-white transition hover:bg-neutral-800"
                            >
                                EXPLORE ALL PRODUCTS
                                <FiArrowRight size={15} />
                            </Link>
                        </div>

                        {relatedLoading ? (
                            <div className="mt-14 grid grid-cols-2 gap-4 sm:grid-cols-4">
                                {Array.from({ length: 4 }).map((_, index) => (
                                    <div
                                        key={index}
                                        className="aspect-[3/4] animate-pulse bg-neutral-100"
                                    />
                                ))}
                            </div>
                        ) : relatedProducts.length > 0 ? (
                            <div className="mt-16">
                                <div className="mb-7 flex items-end justify-between gap-4">
                                    <div>
                                        <p className="text-[10px] font-semibold tracking-[0.25em] text-neutral-400">
                                            YOU MAY ALSO LIKE
                                        </p>

                                        <h3 className="mt-2 text-xl font-medium sm:text-2xl">
                                            Explore related products
                                        </h3>
                                    </div>

                                    <Link
                                        to="/shop"
                                        className="hidden items-center gap-2 text-[10px] font-semibold tracking-widest transition hover:text-neutral-500 sm:flex"
                                    >
                                        VIEW ALL
                                        <FiArrowRight size={14} />
                                    </Link>
                                </div>

                                <div className="grid grid-cols-2 gap-x-4 gap-y-9 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-4">
                                    {relatedProducts.map((product) => {
                                        const image = getProductImages(product)[0];
                                        const discount = getDiscount(
                                            product.price,
                                            product.originalPrice
                                        );

                                        return (
                                            <Link
                                                to={`/product/${product.slug || product._id}`}
                                                key={product._id}
                                                className="group min-w-0"
                                            >
                                                <div className="relative aspect-[3/4] overflow-hidden bg-[#F1F0EC]">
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

                                                    {discount > 0 && (
                                                        <span className="absolute left-3 top-3 bg-white px-2.5 py-1.5 text-[9px] font-semibold">
                                                            {discount}% OFF
                                                        </span>
                                                    )}

                                                    <span className="absolute bottom-3 right-3 flex h-9 w-9 items-center justify-center rounded-full bg-white text-black opacity-0 transition group-hover:opacity-100">
                                                        <FiArrowRight size={17} />
                                                    </span>
                                                </div>

                                                <p className="mt-4 truncate text-[9px] font-semibold tracking-[0.18em] text-neutral-400">
                                                    {getCategoryName(product.category).toUpperCase()}
                                                </p>

                                                <h4 className="mt-2 line-clamp-2 min-h-9 text-xs font-medium sm:text-sm">
                                                    {product.name}
                                                </h4>

                                                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                                                    <span className="font-semibold">
                                                        ₹{formatPrice(product.price)}
                                                    </span>

                                                    {product.originalPrice &&
                                                        product.originalPrice > product.price && (
                                                            <span className="text-neutral-400 line-through">
                                                                ₹{formatPrice(product.originalPrice)}
                                                            </span>
                                                        )}
                                                </div>
                                            </Link>
                                        );
                                    })}
                                </div>
                            </div>
                        ) : (
                            <div className="mt-12 text-center">
                                <p className="text-sm text-neutral-500">
                                    We couldn't find related products either.
                                </p>

                                <Link
                                    to="/shop"
                                    className="mt-5 inline-flex items-center gap-2 text-xs font-semibold underline underline-offset-4"
                                >
                                    Browse the complete collection
                                    <FiArrowRight size={14} />
                                </Link>
                            </div>
                        )}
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
        </main>
    );
};

export default SearchResults;