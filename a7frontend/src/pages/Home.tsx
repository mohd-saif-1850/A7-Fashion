import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
    FiArrowLeft,
    FiArrowRight,
    FiArrowUpRight,
} from "react-icons/fi";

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
    resourceType?: "image" | "video";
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
    media: IProductMedia[];
    isActive: boolean;
    isFeatured?: boolean;
    priority?: number;
    createdAt?: string;
}

interface ProductResponse {
    success: boolean;
    products: IProduct[];
    message?: string;
}

interface CategoryResponse {
    success: boolean;
    categories: ICategory[];
    message?: string;
}

const getImage = (product?: IProduct) => {
    const media = product?.media?.find(
        (item) =>
            item.resourceType !== "video" &&
            (item.url || item.secure_url || item.secureUrl)
    );

    return media?.url || media?.secure_url || media?.secureUrl || "";
};

const getCategoryName = (category: IProduct["category"]) => {
    if (typeof category === "object" && category !== null) {
        return category.name || "Collection";
    }

    return "Collection";
};

const getCategorySlug = (category: IProduct["category"]) => {
    if (typeof category === "object" && category !== null) {
        return category.slug || "";
    }

    return "";
};

const getCategoryId = (category: IProduct["category"]) => {
    if (typeof category === "object" && category !== null) {
        return category._id;
    }

    return category;
};

const formatPrice = (price: number) =>
    new Intl.NumberFormat("en-IN", {
        maximumFractionDigits: 0,
    }).format(price);

const getDiscount = (product: IProduct) => {
    if (!product.originalPrice || product.originalPrice <= product.price) {
        return 0;
    }

    return Math.round(
        ((product.originalPrice - product.price) / product.originalPrice) * 100
    );
};

const Home = () => {
    const [products, setProducts] = useState<IProduct[]>([]);
    const [categories, setCategories] = useState<ICategory[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [activeSlide, setActiveSlide] = useState(0);

    useEffect(() => {
        const controller = new AbortController();

        const fetchHomeData = async () => {
            if (!API_URL) {
                setError("Backend URL is not configured.");
                setLoading(false);
                return;
            }

            try {
                setLoading(true);
                setError("");

                const [productResponse, categoryResponse] = await Promise.all([
                    fetch(
                        `${API_URL}/products/get-all-product?page=1&limit=100`,
                        { signal: controller.signal }
                    ),
                    fetch(`${API_URL}/categories/get-all-category`, {
                        signal: controller.signal,
                    }),
                ]);

                if (!productResponse.ok || !categoryResponse.ok) {
                    throw new Error("Unable to load homepage data.");
                }

                const productData: ProductResponse =
                    await productResponse.json();

                const categoryData: CategoryResponse =
                    await categoryResponse.json();

                if (!productData.success) {
                    throw new Error(
                        productData.message || "Unable to load products."
                    );
                }

                setProducts(
                    (productData.products || []).filter(
                        (product) => product.isActive !== false
                    )
                );

                setCategories(
                    (categoryData.categories || []).filter(
                        (category) => category.isActive !== false
                    )
                );
            } catch (err) {
                if (err instanceof Error && err.name === "AbortError") return;

                setError(
                    err instanceof Error
                        ? err.message
                        : "Something went wrong while loading the homepage."
                );
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        };

        void fetchHomeData();

        return () => controller.abort();
    }, []);

    const carouselProducts = useMemo(() => {
        const sorted = [...products].sort((a, b) => {
            const priorityDifference =
                (b.priority || 0) - (a.priority || 0);

            if (priorityDifference !== 0) return priorityDifference;

            return (
                new Date(b.createdAt || 0).getTime() -
                new Date(a.createdAt || 0).getTime()
            );
        });

        const featured = sorted.filter((product) => product.isFeatured);

        return (featured.length ? featured : sorted)
            .filter((product) => getImage(product))
            .slice(0, 8);
    }, [products]);

    const featuredProducts = useMemo(() => {
        const sorted = [...products].sort(
            (a, b) => (b.priority || 0) - (a.priority || 0)
        );

        const featured = sorted.filter((product) => product.isFeatured);

        return (featured.length ? featured : sorted).slice(0, 4);
    }, [products]);

    const collections = useMemo(() => {
        return categories.slice(0, 3).map((category) => {
            const categoryProducts = products.filter(
                (product) =>
                    getCategorySlug(product.category) === category.slug ||
                    getCategoryId(product.category) === category._id
            );

            const image = categoryProducts
                .map((product) => getImage(product))
                .find(Boolean);

            return {
                ...category,
                image: image || "",
                productCount: categoryProducts.length,
            };
        });
    }, [categories, products]);

    useEffect(() => {
        setActiveSlide(0);
    }, [carouselProducts.length]);

    useEffect(() => {
        if (carouselProducts.length < 2) return;

        const interval = window.setInterval(() => {
            setActiveSlide(
                (current) => (current + 1) % carouselProducts.length
            );
        }, 5500);

        return () => window.clearInterval(interval);
    }, [carouselProducts.length]);

    const nextSlide = () => {
        if (carouselProducts.length < 2) return;

        setActiveSlide(
            (current) => (current + 1) % carouselProducts.length
        );
    };

    const previousSlide = () => {
        if (carouselProducts.length < 2) return;

        setActiveSlide(
            (current) =>
                (current - 1 + carouselProducts.length) %
                carouselProducts.length
        );
    };

    const currentProduct = carouselProducts[activeSlide];
    const currentImage = getImage(currentProduct);

    return (
        <main className="overflow-hidden bg-white text-[#1D1D1B]">
            <section className="bg-[#F4F2ED] px-3 py-4 sm:px-6 sm:py-6 lg:px-10">
                <div className="mx-auto max-w-[1600px]">
                    <div className="relative overflow-hidden bg-[#E9E6DF]">
                        {loading ? (
                            <div className="grid min-h-[420px] animate-pulse lg:grid-cols-2">
                                <div className="flex flex-col justify-center p-8 sm:p-14">
                                    <div className="h-3 w-32 bg-neutral-300" />
                                    <div className="mt-9 h-12 w-3/4 bg-neutral-300" />
                                    <div className="mt-5 h-4 w-1/2 bg-neutral-300" />
                                    <div className="mt-10 h-12 w-40 bg-neutral-300" />
                                </div>
                                <div className="min-h-[300px] bg-neutral-300" />
                            </div>
                        ) : currentProduct ? (
                            <div className="grid min-h-[420px] lg:min-h-[500px] lg:grid-cols-[0.88fr_1.12fr]">
                                <div className="order-2 flex flex-col justify-center px-6 pb-8 pt-7 sm:px-12 sm:pb-10 lg:order-1 lg:px-16 lg:py-12 xl:px-20">
                                    <div className="mb-8 flex items-center gap-3">
                                        <span className="h-px w-9 bg-[#8A857A]" />
                                        <p className="text-[9px] font-semibold tracking-[0.28em] text-neutral-500 sm:text-[10px]">
                                            A7 FASHION · THE SELECTION
                                        </p>
                                    </div>

                                    <div
                                        key={currentProduct._id}
                                        className="animate-[fadeUp_500ms_ease-out]"
                                    >
                                        <p className="text-[9px] font-semibold uppercase tracking-[0.23em] text-neutral-500">
                                            {getCategoryName(
                                                currentProduct.category
                                            )}
                                        </p>

                                        <h1 className="mt-4 max-w-xl text-4xl font-medium leading-[1.08] tracking-[-0.055em] sm:text-5xl xl:text-6xl">
                                            {currentProduct.name}
                                        </h1>

                                        <p className="mt-5 line-clamp-3 max-w-md text-xs leading-7 text-neutral-500 sm:text-sm">
                                            {currentProduct.description ||
                                                "Discover the details, quality and character of this A7 FASHION essential."}
                                        </p>

                                        <div className="mt-7 flex flex-wrap items-center gap-3">
                                            <span className="text-lg font-semibold">
                                                ₹{formatPrice(currentProduct.price)}
                                            </span>

                                            {currentProduct.originalPrice !== undefined &&
                                                currentProduct.originalPrice > currentProduct.price && (
                                                <>
                                                    <span className="text-sm text-neutral-400 line-through">
                                                        ₹
                                                        {formatPrice(
                                                            currentProduct.originalPrice
                                                        )}
                                                    </span>

                                                    <span className="bg-[#D9D4C9] px-2.5 py-1 text-[9px] font-bold tracking-wider text-[#514D44]">
                                                        {getDiscount(
                                                            currentProduct
                                                        )}
                                                        % OFF
                                                    </span>
                                                </>
                                            )}
                                        </div>

                                        <Link
                                            to={`/product/${currentProduct.slug}`}
                                            className="group mt-9 inline-flex w-fit items-center gap-7 bg-[#20201E] px-7 py-4 text-[9px] font-bold tracking-[0.17em] text-white transition hover:bg-neutral-700 sm:px-9 sm:py-5"
                                        >
                                            DISCOVER THIS PIECE
                                            <FiArrowUpRight
                                                size={17}
                                                className="transition-transform group-hover:translate-x-1 group-hover:-translate-y-1"
                                            />
                                        </Link>
                                    </div>

                                    <div className="mt-10 flex items-center gap-3 sm:mt-12">
                                        <button
                                            type="button"
                                            onClick={previousSlide}
                                            disabled={carouselProducts.length < 2}
                                            aria-label="Previous product"
                                            className="flex h-10 w-10 items-center justify-center rounded-full border border-neutral-400 text-neutral-700 transition hover:bg-[#20201E] hover:text-white disabled:opacity-30"
                                        >
                                            <FiArrowLeft size={16} />
                                        </button>

                                        <button
                                            type="button"
                                            onClick={nextSlide}
                                            disabled={carouselProducts.length < 2}
                                            aria-label="Next product"
                                            className="flex h-10 w-10 items-center justify-center rounded-full border border-neutral-400 text-neutral-700 transition hover:bg-[#20201E] hover:text-white disabled:opacity-30"
                                        >
                                            <FiArrowRight size={16} />
                                        </button>

                                        <div className="ml-2 flex items-center gap-1.5 sm:ml-4 sm:gap-2">
                                            {carouselProducts.map(
                                                (product, index) => (
                                                    <button
                                                        key={product._id}
                                                        type="button"
                                                        onClick={() =>
                                                            setActiveSlide(index)
                                                        }
                                                        aria-label={`Show ${product.name}`}
                                                        className={`h-[3px] transition-all duration-500 ${
                                                            activeSlide === index
                                                                ? "w-8 bg-[#20201E] sm:w-10"
                                                                : "w-3 bg-neutral-400 hover:bg-neutral-600"
                                                        }`}
                                                    />
                                                )
                                            )}
                                        </div>

                                        <span className="ml-auto text-[9px] tracking-[0.18em] text-neutral-500">
                                            {String(activeSlide + 1).padStart(
                                                2,
                                                "0"
                                            )}{" "}
                                            /{" "}
                                            {String(
                                                carouselProducts.length
                                            ).padStart(2, "0")}
                                        </span>
                                    </div>
                                </div>

                                <div className="relative order-1 min-h-[310px] overflow-hidden bg-[#DDD9D0] sm:min-h-[390px] lg:order-2 lg:min-h-[500px]">
                                    {currentImage ? (
                                        <img
                                            key={currentProduct._id}
                                            src={currentImage}
                                            alt={currentProduct.name}
                                            className="absolute inset-0 h-full w-full animate-[fadeUp_600ms_ease-out] object-cover object-center"
                                        />
                                    ) : (
                                        <div className="absolute inset-0 flex items-center justify-center text-xs tracking-[0.3em] text-neutral-500">
                                            A7 FASHION
                                        </div>
                                    )}

                                    <div className="absolute left-5 top-5 bg-white/90 px-4 py-2 text-[8px] font-bold tracking-[0.2em] text-neutral-800 backdrop-blur-sm">
                                        {currentProduct.isFeatured
                                            ? "A7 FEATURED"
                                            : "A7 COLLECTION"}
                                    </div>

                                    <div className="absolute bottom-5 right-5 hidden max-w-[230px] bg-white/90 px-5 py-4 text-right backdrop-blur-sm sm:block">
                                        <p className="text-[8px] tracking-[0.2em] text-neutral-500">
                                            SELECTED FOR YOU
                                        </p>
                                        <p className="mt-2 text-xs font-semibold text-neutral-800">
                                            {currentProduct.name}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div className="flex min-h-[420px] flex-col items-center justify-center px-6 text-center">
                                <p className="text-[9px] tracking-[0.3em] text-neutral-500">
                                    A7 FASHION
                                </p>
                                <h1 className="mt-5 text-4xl font-medium tracking-tight sm:text-5xl">
                                    Discover your style.
                                </h1>
                                <Link
                                    to="/shop"
                                    className="mt-8 bg-[#20201E] px-8 py-4 text-[9px] font-bold tracking-widest text-white"
                                >
                                    EXPLORE COLLECTION
                                </Link>
                            </div>
                        )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 px-2 pt-4 sm:px-3">
                        <p className="text-[8px] font-semibold tracking-[0.22em] text-neutral-500 sm:text-[9px]">
                            CONTEMPORARY MENSWEAR
                        </p>
                        <p className="text-[8px] tracking-[0.18em] text-neutral-400 sm:text-[9px]">
                            DESIGNED TO DEFINE YOUR STYLE
                        </p>
                    </div>
                </div>
            </section>

            <section className="border-y border-neutral-200 bg-white px-5 py-6">
                <div className="mx-auto grid max-w-6xl grid-cols-1 gap-5 text-center sm:grid-cols-3 sm:gap-8">
                    {[
                        "DESIGNED FOR EVERYDAY",
                        "QUALITY IN EVERY DETAIL",
                        "CONFIDENCE IN EVERY FIT",
                    ].map((item) => (
                        <p
                            key={item}
                            className="text-[9px] font-semibold tracking-[0.2em] text-neutral-500"
                        >
                            {item}
                        </p>
                    ))}
                </div>
            </section>

            <section className="mx-auto max-w-[1500px] px-6 py-20 sm:px-12 sm:py-24 lg:px-20 lg:py-28">
                <div className="mb-10 flex items-end justify-between gap-4">
                    <div>
                        <p className="text-[9px] font-semibold tracking-[0.3em] text-neutral-400">
                            DISCOVER A7
                        </p>
                        <h2 className="mt-3 text-3xl font-medium tracking-[-0.045em] sm:text-5xl">
                            Explore collections.
                        </h2>
                        <p className="mt-3 text-xs text-neutral-500 sm:text-sm">
                            Find the pieces that define your everyday style.
                        </p>
                    </div>

                    <Link
                        to="/shop"
                        className="hidden items-center gap-2 text-[9px] font-bold tracking-[0.18em] transition hover:gap-4 sm:flex"
                    >
                        VIEW ALL <FiArrowUpRight size={15} />
                    </Link>
                </div>

                {loading ? (
                    <div className="grid gap-5 md:grid-cols-2">
                        {[1, 2].map((item) => (
                            <div
                                key={item}
                                className="h-[430px] animate-pulse bg-neutral-100 sm:h-[540px]"
                            />
                        ))}
                    </div>
                ) : collections.length ? (
                    <div className="grid gap-5 md:grid-cols-2">
                        {collections.map((collection, index) => (
                            <Link
                                key={collection._id}
                                to={`/category/${collection.slug}`}
                                className={`group relative min-h-[400px] overflow-hidden bg-[#E8E5DE] sm:min-h-[520px] ${
                                    index === 0 && collections.length === 3
                                        ? "md:row-span-2 md:min-h-full"
                                        : ""
                                }`}
                            >
                                {collection.image && (
                                    <img
                                        src={collection.image}
                                        alt={collection.name}
                                        loading="lazy"
                                        className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                                    />
                                )}

                                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />

                                <div className="absolute bottom-0 left-0 right-0 flex items-end justify-between p-7 text-white sm:p-10">
                                    <div>
                                        <p className="mb-3 text-[9px] tracking-[0.25em] text-white/70">
                                            COLLECTION 0{index + 1}
                                        </p>
                                        <h3 className="text-4xl font-medium tracking-[-0.04em] sm:text-5xl">
                                            {collection.name}
                                        </h3>
                                        <p className="mt-3 text-xs text-white/70">
                                            {collection.productCount}{" "}
                                            {collection.productCount === 1
                                                ? "piece"
                                                : "pieces"}{" "}
                                            to explore
                                        </p>
                                    </div>

                                    <span className="flex h-12 w-12 items-center justify-center rounded-full border border-white/60 transition group-hover:bg-white group-hover:text-black">
                                        <FiArrowUpRight size={20} />
                                    </span>
                                </div>
                            </Link>
                        ))}
                    </div>
                ) : (
                    <div className="bg-[#F5F4F1] px-6 py-20 text-center">
                        <p className="text-sm text-neutral-500">
                            Collections will appear here once they're added.
                        </p>
                    </div>
                )}
            </section>

            <section className="bg-[#F5F4F1] px-6 py-20 sm:px-12 sm:py-24 lg:px-20 lg:py-28">
                <div className="mx-auto max-w-[1500px]">
                    <div className="mb-12 flex items-end justify-between gap-5">
                        <div>
                            <p className="text-[9px] font-semibold tracking-[0.3em] text-neutral-400">
                                THE A7 EDIT
                            </p>
                            <h2 className="mt-3 text-3xl font-medium tracking-[-0.045em] sm:text-5xl">
                                Pieces to own.
                            </h2>
                            <p className="mt-3 text-xs text-neutral-500 sm:text-sm">
                                The essentials worth adding to your rotation.
                            </p>
                        </div>

                        <Link
                            to="/shop"
                            className="hidden items-center gap-2 text-[9px] font-bold tracking-[0.18em] transition hover:gap-4 sm:flex"
                        >
                            SHOP ALL <FiArrowUpRight size={15} />
                        </Link>
                    </div>

                    {error ? (
                        <div className="py-16 text-center">
                            <p className="text-sm text-red-600">{error}</p>
                            <p className="mt-2 text-xs text-neutral-500">
                                Please check your backend connection.
                            </p>
                        </div>
                    ) : loading ? (
                        <div className="grid grid-cols-2 gap-x-4 gap-y-9 sm:gap-x-6 lg:grid-cols-4">
                            {[1, 2, 3, 4].map((item) => (
                                <div key={item}>
                                    <div className="aspect-[3/4] animate-pulse bg-neutral-200" />
                                    <div className="mt-4 h-3 w-1/2 animate-pulse bg-neutral-200" />
                                    <div className="mt-3 h-4 w-3/4 animate-pulse bg-neutral-200" />
                                </div>
                            ))}
                        </div>
                    ) : featuredProducts.length ? (
                        <div className="grid grid-cols-2 gap-x-4 gap-y-9 sm:gap-x-6 lg:grid-cols-4">
                            {featuredProducts.map((product) => {
                                const image = getImage(product);
                                const discount = getDiscount(product);

                                return (
                                    <Link
                                        to={`/product/${product.slug}`}
                                        key={product._id}
                                        className="group min-w-0"
                                    >
                                        <div className="relative aspect-[3/4] overflow-hidden bg-[#E5E2DC]">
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

                                            {product.isFeatured && (
                                                <span className="absolute left-3 top-3 bg-white px-3 py-2 text-[8px] font-bold tracking-[0.15em] sm:left-4 sm:top-4">
                                                    FEATURED
                                                </span>
                                            )}

                                            {discount > 0 && (
                                                <span className="absolute right-3 top-3 bg-[#20201E] px-2.5 py-2 text-[8px] font-bold tracking-wider text-white sm:right-4 sm:top-4">
                                                    -{discount}%
                                                </span>
                                            )}

                                            <span className="absolute bottom-3 right-3 flex h-10 w-10 items-center justify-center rounded-full bg-white text-black opacity-0 shadow-sm transition-all group-hover:opacity-100 sm:bottom-4 sm:right-4">
                                                <FiArrowUpRight size={18} />
                                            </span>
                                        </div>

                                        <div className="mt-4">
                                            <p className="text-[8px] font-semibold tracking-[0.2em] text-neutral-400 sm:text-[9px]">
                                                {getCategoryName(
                                                    product.category
                                                ).toUpperCase()}
                                            </p>

                                            <h3 className="mt-2 truncate text-xs font-medium transition-colors group-hover:text-neutral-500 sm:text-sm">
                                                {product.name}
                                            </h3>

                                            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                                                <span className="font-semibold">
                                                    ₹{formatPrice(product.price)}
                                                </span>

                                                {product.originalPrice !== undefined &&
                                                    product.originalPrice > product.price && (
                                                        <span className="line-through">
                                                            ₹{product.originalPrice.toLocaleString("en-IN")}
                                                        </span>
                                                    )}
                                            </div>
                                        </div>
                                    </Link>
                                );
                            })}
                        </div>
                    ) : (
                        <div className="py-16 text-center">
                            <p className="text-sm text-neutral-500">
                                New pieces are coming soon.
                            </p>
                        </div>
                    )}

                    <div className="mt-12 text-center sm:hidden">
                        <Link
                            to="/shop"
                            className="inline-flex items-center gap-3 border-b border-black pb-2 text-[9px] font-bold tracking-[0.2em]"
                        >
                            EXPLORE ALL PRODUCTS <FiArrowRight />
                        </Link>
                    </div>
                </div>
            </section>

            <section className="bg-[#22221F] px-6 py-20 text-white sm:px-12 sm:py-28 lg:px-20">
                <div className="mx-auto grid max-w-[1400px] items-center gap-12 lg:grid-cols-2 lg:gap-20">
                    <div>
                        <p className="text-[9px] font-semibold tracking-[0.35em] text-white/50">
                            THE A7 PHILOSOPHY
                        </p>

                        <h2 className="mt-7 text-5xl font-medium leading-[1.04] tracking-[-0.06em] sm:text-7xl">
                            Less ordinary.
                            <br />
                            <span className="font-serif font-normal italic text-[#C9C2B5]">
                                More you.
                            </span>
                        </h2>

                        <p className="mt-7 max-w-md text-sm leading-8 text-white/60">
                            Style is not about following every trend. It is
                            about knowing what works for you. A7 brings
                            together contemporary menswear and everyday
                            essentials for a more confident way of dressing.
                        </p>

                        <Link
                            to="/shop"
                            className="group mt-9 inline-flex items-center gap-6 border-b border-white/50 pb-3 text-[9px] font-bold tracking-[0.2em] transition hover:border-white"
                        >
                            EXPLORE THE COLLECTION
                            <FiArrowUpRight
                                size={16}
                                className="transition-transform group-hover:translate-x-1 group-hover:-translate-y-1"
                            />
                        </Link>
                    </div>

                    <div className="grid grid-cols-2 gap-3 sm:gap-5">
                        <div className="relative aspect-[4/5] overflow-hidden bg-[#3A3934]">
                            <img
                                src="https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=900&q=85"
                                alt="Men's outerwear"
                                loading="lazy"
                                className="h-full w-full object-cover opacity-85 transition duration-700 hover:scale-105"
                            />
                        </div>

                        <div className="relative mt-12 aspect-[4/5] overflow-hidden bg-[#3A3934] sm:mt-20">
                            <img
                                src="https://images.unsplash.com/photo-1617137968427-85924c800a22?auto=format&fit=crop&w=900&q=85"
                                alt="Contemporary men's fashion"
                                loading="lazy"
                                className="h-full w-full object-cover opacity-85 transition duration-700 hover:scale-105"
                            />
                        </div>
                    </div>
                </div>
            </section>

            <section className="mx-auto max-w-[1300px] px-6 py-20 sm:px-12 sm:py-28">
                <div className="mb-16 text-center">
                    <p className="text-[9px] font-semibold tracking-[0.3em] text-neutral-400">
                        THE A7 DIFFERENCE
                    </p>
                    <h2 className="mt-4 text-3xl font-medium tracking-[-0.045em] sm:text-5xl">
                        Made with intention.
                    </h2>
                </div>

                <div className="grid grid-cols-1 gap-12 text-center sm:grid-cols-3 sm:gap-8">
                    {[
                        {
                            number: "01",
                            title: "Thoughtful Design",
                            description:
                                "Modern silhouettes with attention to every detail.",
                        },
                        {
                            number: "02",
                            title: "Everyday Comfort",
                            description:
                                "Styles made to move with you throughout the day.",
                        },
                        {
                            number: "03",
                            title: "Timeless Appeal",
                            description:
                                "Versatile essentials that go beyond passing trends.",
                        },
                    ].map((item) => (
                        <div key={item.number}>
                            <span className="text-[10px] tracking-[0.2em] text-neutral-300">
                                {item.number}
                            </span>
                            <h3 className="mt-5 text-lg font-medium">
                                {item.title}
                            </h3>
                            <p className="mx-auto mt-3 max-w-xs text-xs leading-7 text-neutral-500 sm:text-sm">
                                {item.description}
                            </p>
                        </div>
                    ))}
                </div>
            </section>

            <section className="bg-[#F1EFEA] px-6 py-20 sm:px-12 sm:py-24">
                <div className="mx-auto max-w-2xl text-center">
                    <p className="text-[9px] font-semibold tracking-[0.3em] text-neutral-400">
                        YOUR STYLE STARTS HERE
                    </p>

                    <h2 className="mt-5 text-4xl font-medium leading-tight tracking-[-0.055em] sm:text-6xl">
                        Find your next
                        <br />
                        <span className="font-serif font-normal italic">
                            favourite.
                        </span>
                    </h2>

                    <p className="mx-auto mt-5 max-w-md text-xs leading-7 text-neutral-500 sm:text-sm">
                        Explore the latest from A7 FASHION. Discover your fit,
                        define your style and make it yours.
                    </p>

                    <Link
                        to="/shop"
                        className="mt-9 inline-flex items-center gap-5 bg-[#20201E] px-9 py-5 text-[9px] font-bold tracking-[0.2em] text-white transition hover:bg-neutral-700"
                    >
                        SHOP THE COLLECTION
                        <FiArrowUpRight size={17} />
                    </Link>
                </div>
            </section>
        </main>
    );
};

export default Home;