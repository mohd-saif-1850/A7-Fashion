import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import {
    ArrowLeft,
    ArrowRight,
    ArrowUpRight,
    Heart,
    ShoppingBag,
    Ruler,
    CreditCard,
    PackageCheck,
    Truck,
} from "lucide-react";
import { FaInstagram } from "react-icons/fa";
import LoginModal from "../components/LoginModal";

const API_URL = import.meta.env.VITE_PUBLIC_BACKEND?.replace(/\/+$/, "");

interface ICategory {
    _id: string;
    name: string;
    slug: string;
    sizes?: string[];
    isActive?: boolean;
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
    media?: IProductMedia[];
    images?: string[];
    isActive?: boolean;
    isFeatured?: boolean;
    priority?: number;
    createdAt?: string;
}

interface ProductResponse {
    success: boolean;
    products?: IProduct[];
    data?: { products?: IProduct[] };
    message?: string;
}

interface CategoryResponse {
    success?: boolean;
    categories?: ICategory[];
    data?: { categories?: ICategory[] };
}

const imageOf = (product?: IProduct) => {
    if (!product) return "";
    const media = product.media?.find(
        (item) =>
            item.resourceType !== "video" &&
            (item.url || item.secure_url || item.secureUrl)
    );
    return (
        media?.url ||
        media?.secure_url ||
        media?.secureUrl ||
        product.images?.[0] ||
        ""
    );
};

const categoryName = (category: IProduct["category"]) =>
    typeof category === "object" && category !== null
        ? category.name || "A7 Collection"
        : "A7 Collection";

const categorySlug = (category: IProduct["category"]) =>
    typeof category === "object" && category !== null ? category.slug || "" : "";

const categoryId = (category: IProduct["category"]) =>
    typeof category === "object" && category !== null ? category._id : category;

const money = (value: number) =>
    new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(value);

const discountOf = (product: IProduct) =>
    product.originalPrice && product.originalPrice > product.price
        ? Math.round(
              ((product.originalPrice - product.price) / product.originalPrice) *
                  100
          )
        : 0;

const reveal = {
    hidden: { opacity: 0, y: 24 },
    visible: { opacity: 1, y: 0 },
};

const Home = () => {
    const reduceMotion = useReducedMotion();
    const [products, setProducts] = useState<IProduct[]>([]);
    const [categories, setCategories] = useState<ICategory[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [slide, setSlide] = useState(0);
    const [wishlistIds, setWishlistIds] = useState<string[]>([]);
    const [wishlistBusy, setWishlistBusy] = useState<string[]>([]);
    const [wishlistMessage, setWishlistMessage] = useState("");
    const [loginOpen, setLoginOpen] = useState(false);
    const [pendingWishlistId, setPendingWishlistId] = useState("");

    useEffect(() => {
        const controller = new AbortController();

        const load = async () => {
            if (!API_URL) {
                setError("Backend URL is not configured. Check VITE_PUBLIC_BACKEND.");
                setLoading(false);
                return;
            }

            try {
                const [productRes, categoryRes] = await Promise.all([
                    fetch(
                        `${API_URL}/products/get-all-product?page=1&limit=100`,
                        { signal: controller.signal }
                    ),
                    fetch(`${API_URL}/categories/get-all-category`, {
                        signal: controller.signal,
                    }),
                ]);

                if (!productRes.ok) throw new Error("Could not load products.");
                const productJson: ProductResponse = await productRes.json();
                const categoryJson: CategoryResponse = categoryRes.ok
                    ? await categoryRes.json()
                    : {};

                if (productJson.success === false) {
                    throw new Error(productJson.message || "Could not load products.");
                }

                const productList =
                    productJson.products || productJson.data?.products || [];
                const categoryList =
                    categoryJson.categories ||
                    categoryJson.data?.categories ||
                    [];

                setProducts(productList.filter((item) => item.isActive !== false));
                setCategories(categoryList.filter((item) => item.isActive !== false));
            } catch (err) {
                if (err instanceof Error && err.name === "AbortError") return;
                setError(
                    err instanceof Error ? err.message : "Something went wrong."
                );
            } finally {
                if (!controller.signal.aborted) setLoading(false);
            }
        };

        void load();
        return () => controller.abort();
    }, []);

    useEffect(() => {
        const controller = new AbortController();

        const loadWishlist = async () => {
            if (!API_URL) return;
            try {
                const response = await fetch(`${API_URL}/wishlist/`, {
                    credentials: "include",
                    signal: controller.signal,
                });
                if (!response.ok) return;
                const result = await response.json();
                const items =
                    result?.data?.items ||
                    result?.items ||
                    result?.data?.wishlist ||
                    [];
                setWishlistIds(
                    items
                        .map((item: any) =>
                            typeof item === "string"
                                ? item
                                : item?.productId || item?._id
                        )
                        .filter(
                            (id: unknown): id is string => typeof id === "string"
                        )
                );
            } catch {
                if (!controller.signal.aborted) setWishlistIds([]);
            }
        };

        void loadWishlist();
        return () => controller.abort();
    }, []);

    const toggleWishlist = async (productId: string) => {
        if (!API_URL || wishlistBusy.includes(productId)) return;

        setWishlistMessage("");
        setWishlistBusy((current) => [...current, productId]);

        try {
            const response = await fetch(`${API_URL}/wishlist/toggle`, {
                method: "POST",
                credentials: "include",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ productId }),
            });
            const result = await response.json().catch(() => ({}));

            if (response.status === 401) {
                setPendingWishlistId(productId);
                setLoginOpen(true);
                return;
            }
            if (!response.ok || result?.success === false) {
                throw new Error(result?.message || "Could not update your wishlist.");
            }

            const nextState =
                result?.data?.isWishlisted ??
                result?.isWishlisted ??
                !wishlistIds.includes(productId);

            setWishlistIds((current) =>
                nextState
                    ? current.includes(productId)
                        ? current
                        : [...current, productId]
                    : current.filter((id) => id !== productId)
            );
            window.dispatchEvent(new Event("wishlist-updated"));
        } catch (err) {
            setWishlistMessage(
                err instanceof Error ? err.message : "Could not update your wishlist."
            );
        } finally {
            setWishlistBusy((current) =>
                current.filter((id) => id !== productId)
            );
        }
    };

    const handleLoginSuccess = async () => {
        setLoginOpen(false);
        const productId = pendingWishlistId;
        setPendingWishlistId("");
        if (productId) await toggleWishlist(productId);
    };

    const heroProducts = useMemo(() => {
        const sorted = [...products].sort((a, b) => {
            const priority = (b.priority || 0) - (a.priority || 0);
            if (priority) return priority;
            return (
                new Date(b.createdAt || 0).getTime() -
                new Date(a.createdAt || 0).getTime()
            );
        });
        const featured = sorted.filter(
            (product) => product.isFeatured && imageOf(product)
        );
        return (featured.length ? featured : sorted.filter(imageOf)).slice(0, 7);
    }, [products]);

    const editProducts = useMemo(() => {
        const sorted = [...products].sort(
            (a, b) => (b.priority || 0) - (a.priority || 0)
        );
        const featured = sorted.filter((product) => product.isFeatured);
        return (featured.length ? featured : sorted).slice(0, 4);
    }, [products]);

    const collectionTiles = useMemo(
        () =>
            categories.slice(0, 3).map((category) => {
                const matching = products.filter(
                    (product) =>
                        categorySlug(product.category) === category.slug ||
                        categoryId(product.category) === category._id
                );
                return {
                    ...category,
                    image: matching.map(imageOf).find(Boolean) || "",
                    count: matching.length,
                };
            }),
        [categories, products]
    );

    useEffect(() => setSlide(0), [heroProducts.length]);

    useEffect(() => {
        if (heroProducts.length < 2) return;
        const timer = window.setInterval(
            () => setSlide((current) => (current + 1) % heroProducts.length),
            6000
        );
        return () => window.clearInterval(timer);
    }, [heroProducts.length]);

    const current = heroProducts[slide];
    const next = () =>
        setSlide((value) => (value + 1) % Math.max(heroProducts.length, 1));
    const previous = () =>
        setSlide(
            (value) =>
                (value - 1 + Math.max(heroProducts.length, 1)) %
                Math.max(heroProducts.length, 1)
        );

    const steps = [
        {
            number: "01",
            title: "Find your piece",
            description: "Explore the edit and find something that feels like you.",
            icon: ShoppingBag,
            color: "bg-[#F6D6C9]",
            ink: "text-[#873F2C]",
            shape: "rounded-[2rem_2rem_2rem_0.4rem]",
        },
        {
            number: "02",
            title: "Get the right fit",
            description: "Choose your size and make the piece yours.",
            icon: Ruler,
            color: "bg-[#DCE8C9]",
            ink: "text-[#46603A]",
            shape: "rounded-[2rem_0.4rem_2rem_2rem]",
        },
        {
            number: "03",
            title: "Checkout securely",
            description: "Pay through a simple and protected checkout.",
            icon: CreditCard,
            color: "bg-[#D8E2F5]",
            ink: "text-[#40577D]",
            shape: "rounded-[0.4rem_2rem_2rem_2rem]",
        },
        {
            number: "04",
            title: "We prepare it",
            description: "Your order is checked, packed and readied to go.",
            icon: PackageCheck,
            color: "bg-[#F2E4B9]",
            ink: "text-[#80632A]",
            shape: "rounded-[2rem_2rem_0.4rem_2rem]",
        },
        {
            number: "05",
            title: "At your doorstep",
            description: "Track your order and get ready to wear it your way.",
            icon: Truck,
            color: "bg-[#E7D9ED]",
            ink: "text-[#694A78]",
            shape: "rounded-[2rem_0.4rem_2rem_2rem]",
        },
    ];

    return (
        <main className="overflow-hidden bg-[#F9F8F5] text-[#22221F]">
            <section className="px-4 pb-5 pt-4 sm:px-7 sm:pt-7 lg:px-10">
                <div className="mx-auto max-w-[1600px]">
                    <div className="mb-5 flex items-center justify-between border-b border-[#DAD8D1] pb-3">
                        <p className="text-[9px] font-semibold uppercase tracking-[0.24em] text-[#77766F]">
                            A7 FASHION / NEW PERSPECTIVE
                        </p>
                        <p className="hidden text-[9px] uppercase tracking-[0.2em] text-[#77766F] sm:block">
                            Contemporary essentials · India
                        </p>
                        <Link
                            to="/shop"
                            className="inline-flex items-center gap-2 text-[9px] font-bold uppercase tracking-[0.16em] hover:opacity-60"
                        >
                            Shop now <ArrowUpRight size={13} />
                        </Link>
                    </div>

                    <div className="grid min-h-[590px] overflow-hidden bg-[#EAE8E1] lg:grid-cols-[0.78fr_1.22fr]">
                        <div className="relative z-10 order-2 flex flex-col justify-between px-6 py-9 sm:px-12 sm:py-12 lg:order-1 lg:px-14 lg:py-14 xl:px-20">
                            <div>
                                <p className="flex items-center gap-3 text-[9px] font-bold uppercase tracking-[0.28em] text-[#77766F]">
                                    <span className="h-px w-8 bg-[#8E8B82]" />
                                    The A7 selection
                                </p>
                                {loading ? (
                                    <div className="mt-12 space-y-5">
                                        <div className="h-12 w-4/5 animate-pulse bg-[#D5D2C9]" />
                                        <div className="h-12 w-3/5 animate-pulse bg-[#D5D2C9]" />
                                        <div className="h-4 w-2/3 animate-pulse bg-[#D5D2C9]" />
                                    </div>
                                ) : current ? (
                                    <motion.div
                                        key={current._id}
                                        initial={reduceMotion ? false : { opacity: 0, y: 20 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ duration: 0.55 }}
                                    >
                                        <p className="mt-14 text-[9px] font-semibold uppercase tracking-[0.22em] text-[#77766F]">
                                            {categoryName(current.category)}
                                        </p>
                                        <h1 className="mt-5 max-w-[590px] font-serif text-[3.6rem] font-normal leading-[0.94] tracking-[-0.065em] sm:text-7xl xl:text-[6.5rem]">
                                            {current.name}
                                        </h1>
                                        <p className="mt-6 max-w-sm text-xs leading-7 text-[#77766F] sm:text-sm">
                                            {current.description ||
                                                "Everyday pieces, considered details and a fit that feels right."}
                                        </p>
                                        <div className="mt-7 flex items-center gap-3">
                                            <span className="text-base font-semibold">
                                                ₹{money(current.price)}
                                            </span>
                                            {current.originalPrice &&
                                                current.originalPrice > current.price && (
                                                    <span className="text-xs text-[#89877F] line-through">
                                                        ₹{money(current.originalPrice)}
                                                    </span>
                                                )}
                                            {discountOf(current) > 0 && (
                                                <span className="text-[9px] font-bold uppercase tracking-wider text-[#77766F]">
                                                    {discountOf(current)}% off
                                                </span>
                                            )}
                                        </div>
                                        <Link
                                            to={`/product/${current.slug}`}
                                            className="group mt-8 inline-flex items-center gap-8 bg-[#22221F] px-6 py-4 text-[9px] font-bold uppercase tracking-[0.18em] text-white transition hover:bg-[#45443E]"
                                        >
                                            Discover the piece
                                            <ArrowUpRight
                                                size={16}
                                                className="transition-transform group-hover:translate-x-1 group-hover:-translate-y-1"
                                            />
                                        </Link>
                                    </motion.div>
                                ) : (
                                    <div className="mt-14">
                                        <h1 className="font-serif text-6xl leading-none tracking-tight sm:text-7xl">
                                            Dress like
                                            <br />
                                            yourself.
                                        </h1>
                                        <Link
                                            to="/shop"
                                            className="mt-8 inline-flex bg-[#22221F] px-6 py-4 text-[9px] font-bold uppercase tracking-widest text-white"
                                        >
                                            Explore the shop
                                        </Link>
                                    </div>
                                )}
                            </div>

                            <div className="mt-12 flex items-center gap-3">
                                <button
                                    type="button"
                                    onClick={previous}
                                    disabled={heroProducts.length < 2}
                                    aria-label="Previous featured product"
                                    className="flex h-10 w-10 items-center justify-center rounded-full border border-[#BDBAB1] transition hover:bg-[#22221F] hover:text-white disabled:opacity-30"
                                >
                                    <ArrowLeft size={15} />
                                </button>
                                <button
                                    type="button"
                                    onClick={next}
                                    disabled={heroProducts.length < 2}
                                    aria-label="Next featured product"
                                    className="flex h-10 w-10 items-center justify-center rounded-full border border-[#BDBAB1] transition hover:bg-[#22221F] hover:text-white disabled:opacity-30"
                                >
                                    <ArrowRight size={15} />
                                </button>
                                <div className="ml-2 flex items-center gap-1.5">
                                    {heroProducts.map((product, index) => (
                                        <button
                                            key={product._id}
                                            type="button"
                                            onClick={() => setSlide(index)}
                                            aria-label={`Show ${product.name}`}
                                            className={`h-[3px] transition-all ${
                                                slide === index
                                                    ? "w-9 bg-[#22221F]"
                                                    : "w-3 bg-[#BDBAB1]"
                                            }`}
                                        />
                                    ))}
                                </div>
                                <span className="ml-auto text-[9px] tabular-nums tracking-[0.15em] text-[#77766F]">
                                    {String(slide + 1).padStart(2, "0")} /{" "}
                                    {String(heroProducts.length).padStart(2, "0")}
                                </span>
                            </div>
                        </div>

                        <div className="relative order-1 min-h-[350px] overflow-hidden bg-[#D5D2C9] sm:min-h-[500px] lg:order-2 lg:min-h-[590px]">
                            {current && imageOf(current) ? (
                                <motion.img
                                    key={current._id}
                                    src={imageOf(current)}
                                    alt={current.name}
                                    initial={reduceMotion ? false : { opacity: 0, scale: 1.04 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    transition={{ duration: 0.8 }}
                                    className="absolute inset-0 h-full w-full object-cover"
                                />
                            ) : (
                                <div className="absolute inset-0 flex items-center justify-center font-serif text-4xl text-[#77766F]">
                                    A7 FASHION
                                </div>
                            )}
                            <div className="absolute left-5 top-5 flex items-center gap-2 bg-[#F9F8F5]/90 px-3 py-2 text-[8px] font-bold uppercase tracking-[0.2em] backdrop-blur">
                                <span className="h-1.5 w-1.5 rounded-full bg-[#77766F]" />
                                The current edit
                            </div>
                            <div className="absolute bottom-5 right-5 hidden max-w-[190px] bg-[#F9F8F5]/90 p-4 text-right backdrop-blur sm:block">
                                <p className="text-[8px] uppercase tracking-[0.2em] text-[#77766F]">
                                    Selected piece
                                </p>
                                <p className="mt-2 text-xs font-semibold">
                                    {current?.name || "A7 Collection"}
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DAD8D1] py-4">
                        <p className="text-[8px] font-semibold uppercase tracking-[0.22em] text-[#77766F]">
                            Built around the everyday
                        </p>
                        <p className="text-[8px] uppercase tracking-[0.22em] text-[#77766F]">
                            Less noise. Better choices.
                        </p>
                    </div>
                </div>
            </section>

            <section className="mx-auto max-w-[1600px] px-5 py-20 sm:px-10 sm:py-28 lg:px-16">
                <motion.div
                    variants={reveal}
                    initial="hidden"
                    whileInView="visible"
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.6 }}
                    className="mb-10 grid gap-6 sm:grid-cols-[1fr_auto] sm:items-end"
                >
                    <div>
                        <p className="text-[9px] font-bold uppercase tracking-[0.28em] text-[#89877F]">
                            Browse by mood
                        </p>
                        <h2 className="mt-4 max-w-2xl font-serif text-4xl leading-[1.04] tracking-[-0.05em] sm:text-6xl">
                            A collection for
                            <br className="hidden sm:block" /> every version of you.
                        </h2>
                    </div>
                    <Link
                        to="/shop"
                        className="inline-flex items-center gap-3 border-b border-[#22221F] pb-2 text-[9px] font-bold uppercase tracking-[0.17em] transition hover:gap-5"
                    >
                        View all collections <ArrowUpRight size={14} />
                    </Link>
                </motion.div>

                {loading ? (
                    <div className="grid gap-4 md:grid-cols-3">
                        {[1, 2, 3].map((item) => (
                            <div
                                key={item}
                                className="aspect-[4/5] animate-pulse bg-[#EAE8E1]"
                            />
                        ))}
                    </div>
                ) : collectionTiles.length ? (
                    <div className="grid gap-4 md:grid-cols-12">
                        {collectionTiles.map((collection, index) => (
                            <Link
                                key={collection._id}
                                to={`/category/${collection.slug}`}
                                className={`group relative min-h-[390px] overflow-hidden bg-[#E4E1D9] ${
                                    index === 0
                                        ? "md:col-span-6 md:row-span-2 md:min-h-[790px]"
                                        : "md:col-span-6 md:min-h-[388px]"
                                }`}
                            >
                                {collection.image && (
                                    <img
                                        src={collection.image}
                                        alt={collection.name}
                                        loading="lazy"
                                        className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.035]"
                                    />
                                )}
                                <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/5 to-transparent" />
                                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between p-6 text-white sm:p-9">
                                    <div>
                                        <p className="text-[8px] uppercase tracking-[0.25em] text-white/70">
                                            0{index + 1} / Collection
                                        </p>
                                        <h3 className="mt-3 font-serif text-4xl tracking-tight sm:text-5xl">
                                            {collection.name}
                                        </h3>
                                        <p className="mt-2 text-[10px] text-white/75">
                                            {collection.count}{" "}
                                            {collection.count === 1 ? "piece" : "pieces"}
                                        </p>
                                    </div>
                                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/70 transition group-hover:bg-white group-hover:text-[#22221F]">
                                        <ArrowUpRight size={18} />
                                    </span>
                                </div>
                            </Link>
                        ))}
                    </div>
                ) : (
                    <div className="bg-[#EAE8E1] px-6 py-20 text-center text-sm text-[#77766F]">
                        Collections will appear here when they are available.
                    </div>
                )}
            </section>

            <section className="bg-[#EEECE6] px-5 py-20 sm:px-10 sm:py-24 lg:px-16">
                <div className="mx-auto max-w-[1600px]">
                    <div className="mb-10 flex flex-wrap items-end justify-between gap-5">
                        <div>
                            <p className="text-[9px] font-bold uppercase tracking-[0.28em] text-[#89877F]">
                                A7 / Selected pieces
                            </p>
                            <h2 className="mt-3 font-serif text-4xl tracking-[-0.05em] sm:text-6xl">
                                The pieces edit.
                            </h2>
                            <p className="mt-3 max-w-md text-xs leading-6 text-[#77766F] sm:text-sm">
                                A few standouts to start with. No endless scrolling required.
                            </p>
                        </div>
                        <Link
                            to="/shop"
                            className="inline-flex items-center gap-3 border-b border-[#22221F] pb-2 text-[9px] font-bold uppercase tracking-[0.17em] transition hover:gap-5"
                        >
                            Shop everything <ArrowUpRight size={14} />
                        </Link>
                    </div>

                    {error ? (
                        <div className="border border-[#D6D2C8] bg-[#F9F8F5] px-6 py-14 text-center">
                            <p className="text-sm">{error}</p>
                            <p className="mt-2 text-xs text-[#77766F]">
                                Check your backend URL and product endpoint.
                            </p>
                        </div>
                    ) : loading ? (
                        <div className="grid grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-4 lg:gap-x-6">
                            {[1, 2, 3, 4].map((item) => (
                                <div key={item}>
                                    <div className="aspect-[3/4] animate-pulse bg-[#DCD9D1]" />
                                    <div className="mt-4 h-3 w-1/2 animate-pulse bg-[#DCD9D1]" />
                                    <div className="mt-3 h-4 w-3/4 animate-pulse bg-[#DCD9D1]" />
                                </div>
                            ))}
                        </div>
                    ) : editProducts.length ? (
                        <div className="grid grid-cols-2 gap-x-4 gap-y-9 lg:grid-cols-4 lg:gap-x-6">
                            {editProducts.map((product, index) => {
                                const image = imageOf(product);
                                const wished = wishlistIds.includes(product._id);
                                const discount = discountOf(product);
                                return (
                                    <motion.article
                                        key={product._id}
                                        initial={reduceMotion ? false : { opacity: 0, y: 20 }}
                                        whileInView={{ opacity: 1, y: 0 }}
                                        viewport={{ once: true, amount: 0.15 }}
                                        transition={{ duration: 0.5, delay: index * 0.07 }}
                                        className="group min-w-0"
                                    >
                                        <div className="relative aspect-[3/4] overflow-hidden bg-[#DCD9D1]">
                                            <Link
                                                to={`/product/${product.slug}`}
                                                aria-label={`View ${product.name}`}
                                                className="absolute inset-0 z-[1]"
                                            />
                                            {image ? (
                                                <img
                                                    src={image}
                                                    alt={product.name}
                                                    loading="lazy"
                                                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.045]"
                                                />
                                            ) : (
                                                <div className="flex h-full items-center justify-center font-serif text-2xl text-[#89877F]">
                                                    A7
                                                </div>
                                            )}
                                            <span className="absolute left-3 top-3 z-[2] text-[8px] font-bold uppercase tracking-[0.17em] text-[#22221F]">
                                                {product.isFeatured ? "A7 selected" : `Edit 0${index + 1}`}
                                            </span>
                                            {discount > 0 && (
                                                <span className="absolute bottom-3 left-3 z-[2] bg-[#F9F8F5] px-2.5 py-2 text-[8px] font-bold tracking-wider">
                                                    {discount}% OFF
                                                </span>
                                            )}
                                            <button
                                                type="button"
                                                onClick={() => void toggleWishlist(product._id)}
                                                disabled={wishlistBusy.includes(product._id)}
                                                aria-label={
                                                    wished
                                                        ? "Remove from wishlist"
                                                        : "Add to wishlist"
                                                }
                                                aria-pressed={wished}
                                                className={`absolute right-3 top-3 z-[3] flex h-10 w-10 items-center justify-center rounded-full bg-[#F9F8F5]/95 shadow-sm transition hover:scale-105 disabled:opacity-50 ${
                                                    wished ? "text-[#B3263A]" : "text-[#33322E]"
                                                }`}
                                            >
                                                <Heart
                                                    size={17}
                                                    strokeWidth={1.7}
                                                    fill={wished ? "currentColor" : "none"}
                                                />
                                            </button>
                                            <Link
                                                to={`/product/${product.slug}`}
                                                aria-label={`Open ${product.name}`}
                                                className="absolute bottom-3 right-3 z-[2] flex h-10 w-10 translate-y-2 items-center justify-center rounded-full bg-[#F9F8F5] opacity-0 transition duration-300 hover:bg-[#22221F] hover:text-white group-hover:translate-y-0 group-hover:opacity-100"
                                            >
                                                <ArrowUpRight size={17} />
                                            </Link>
                                        </div>
                                        <Link
                                            to={`/product/${product.slug}`}
                                            className="mt-4 block"
                                        >
                                            <p className="text-[8px] font-semibold uppercase tracking-[0.2em] text-[#89877F]">
                                                {categoryName(product.category)}
                                            </p>
                                            <h3 className="mt-2 truncate text-xs font-medium sm:text-sm">
                                                {product.name}
                                            </h3>
                                            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                                                <span className="font-semibold">
                                                    ₹{money(product.price)}
                                                </span>
                                                {product.originalPrice &&
                                                    product.originalPrice > product.price && (
                                                        <span className="text-[#89877F] line-through">
                                                            ₹{money(product.originalPrice)}
                                                        </span>
                                                    )}
                                            </div>
                                        </Link>
                                    </motion.article>
                                );
                            })}
                        </div>
                    ) : (
                        <div className="py-16 text-center text-sm text-[#77766F]">
                            New pieces are on their way.
                        </div>
                    )}
                    {wishlistMessage && (
                        <p
                            role="status"
                            className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 bg-[#22221F] px-5 py-3 text-xs text-white shadow-xl"
                        >
                            {wishlistMessage}
                        </p>
                    )}
                </div>
            </section>

            <section className="px-5 py-20 sm:px-10 sm:py-28 lg:px-16">
                <div className="mx-auto max-w-[1600px]">
                    <div className="mb-12 grid gap-5 sm:grid-cols-[1fr_0.65fr] sm:items-end">
                        <div>
                            <p className="text-[9px] font-bold uppercase tracking-[0.28em] text-[#89877F]">
                                The shopping journey
                            </p>
                            <h2 className="mt-4 max-w-2xl font-serif text-4xl leading-[1.03] tracking-[-0.05em] sm:text-6xl">
                                Five little steps.
                                <br />
                                One good find.
                            </h2>
                        </div>
                        <p className="max-w-sm text-xs leading-7 text-[#77766F] sm:justify-self-end sm:text-sm">
                            From the first look to the moment it arrives, we keep
                            the process clear and straightforward.
                        </p>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                        {steps.map((step, index) => {
                            const Icon = step.icon;
                            return (
                                <motion.div
                                    key={step.number}
                                    initial={reduceMotion ? false : { opacity: 0, y: 24 }}
                                    whileInView={{ opacity: 1, y: 0 }}
                                    viewport={{ once: true, amount: 0.2 }}
                                    transition={{ duration: 0.55, delay: index * 0.08 }}
                                    className="group"
                                >
                                    <div
                                        className={`relative flex aspect-[0.94/1] flex-col justify-between overflow-hidden p-6 transition duration-500 group-hover:-translate-y-1 sm:aspect-[0.82/1] ${step.color} ${step.ink} ${step.shape}`}
                                    >
                                        <div className="flex items-start justify-between">
                                            <span className="text-[10px] font-bold tracking-[0.18em]">
                                                {step.number}
                                            </span>
                                            <ArrowUpRight
                                                size={16}
                                                className="transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-1"
                                            />
                                        </div>
                                        <div className="relative">
                                            <Icon
                                                size={66}
                                                strokeWidth={1.15}
                                                className="mb-7 transition-transform duration-500 group-hover:rotate-[-7deg] group-hover:scale-110"
                                            />
                                            <h3 className="max-w-[180px] font-serif text-2xl leading-[1.05] tracking-tight">
                                                {step.title}
                                            </h3>
                                            <p className="mt-3 max-w-[210px] text-[11px] leading-5 opacity-75">
                                                {step.description}
                                            </p>
                                        </div>
                                        <span className="absolute -bottom-10 -right-5 select-none font-serif text-[9rem] leading-none opacity-[0.07]">
                                            {step.number}
                                        </span>
                                    </div>
                                </motion.div>
                            );
                        })}
                    </div>
                </div>
            </section>

            <section className="bg-[#252520] text-[#F9F8F5]">
                <div className="mx-auto grid max-w-[1600px] lg:grid-cols-2">
                    <div className="flex flex-col justify-center px-6 py-20 sm:px-12 sm:py-28 lg:px-20">
                        <p className="text-[9px] font-bold uppercase tracking-[0.3em] text-white/45">
                            A point of view
                        </p>
                        <h2 className="mt-7 font-serif text-6xl leading-[0.95] tracking-[-0.06em] sm:text-8xl">
                            Wear what
                            <br />
                            <span className="italic text-[#C9C5B9]">feels right.</span>
                        </h2>
                        <p className="mt-7 max-w-md text-xs leading-7 text-white/55 sm:text-sm">
                            Personal style is built one choice at a time. A7 brings
                            together contemporary pieces and everyday essentials
                            that make getting dressed feel like your own thing.
                        </p>
                        <Link
                            to="/shop"
                            className="group mt-9 inline-flex w-fit items-center gap-7 border-b border-white/40 pb-3 text-[9px] font-bold uppercase tracking-[0.2em] transition hover:border-white"
                        >
                            Find your next piece
                            <ArrowUpRight
                                size={16}
                                className="transition-transform group-hover:translate-x-1 group-hover:-translate-y-1"
                            />
                        </Link>
                    </div>
                    <div className="grid min-h-[480px] grid-cols-2 gap-2 p-2 sm:min-h-[650px] sm:gap-3 sm:p-3">
                        <div className="relative overflow-hidden bg-[#41413A]">
                            {editProducts[0] && imageOf(editProducts[0]) && (
                                <img
                                    src={imageOf(editProducts[0])}
                                    alt={editProducts[0].name}
                                    loading="lazy"
                                    className="h-full w-full object-cover opacity-90 transition duration-700 hover:scale-105"
                                />
                            )}
                        </div>
                        <div className="relative mt-14 overflow-hidden bg-[#41413A] sm:mt-24">
                            {editProducts[1] && imageOf(editProducts[1]) && (
                                <img
                                    src={imageOf(editProducts[1])}
                                    alt={editProducts[1].name}
                                    loading="lazy"
                                    className="h-full w-full object-cover opacity-90 transition duration-700 hover:scale-105"
                                />
                            )}
                        </div>
                    </div>
                </div>
            </section>

            <section className="px-5 py-20 sm:px-10 sm:py-24 lg:px-16">
                <div className="mx-auto max-w-[1200px]">
                    <div className="mb-12 text-center">
                        <p className="text-[9px] font-bold uppercase tracking-[0.28em] text-[#89877F]">
                            Why A7
                        </p>
                        <h2 className="mt-4 font-serif text-4xl tracking-[-0.05em] sm:text-6xl">
                            The details matter.
                        </h2>
                    </div>
                    <div className="grid gap-10 border-y border-[#DAD8D1] py-10 sm:grid-cols-3 sm:gap-8">
                        {[
                            {
                                number: "01",
                                title: "Considered design",
                                description:
                                    "Clean, contemporary styles with details that earn their place.",
                            },
                            {
                                number: "02",
                                title: "Everyday comfort",
                                description:
                                    "Pieces selected to work with real routines and real wardrobes.",
                            },
                            {
                                number: "03",
                                title: "Your kind of style",
                                description:
                                    "A space to find the fits, colours and pieces that feel like you.",
                            },
                        ].map((item) => (
                            <div key={item.number} className="text-center">
                                <span className="text-[9px] tracking-[0.2em] text-[#A09D94]">
                                    {item.number}
                                </span>
                                <h3 className="mt-4 font-serif text-2xl">
                                    {item.title}
                                </h3>
                                <p className="mx-auto mt-3 max-w-xs text-xs leading-6 text-[#77766F]">
                                    {item.description}
                                </p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            <section className="px-5 pb-20 sm:px-10 sm:pb-28 lg:px-16">
                <div className="mx-auto flex max-w-[1600px] flex-col items-start justify-between gap-8 border-t border-[#DAD8D1] pt-10 sm:flex-row sm:items-end">
                    <div>
                        <p className="text-[9px] font-bold uppercase tracking-[0.28em] text-[#89877F]">
                            Make room for something new
                        </p>
                        <h2 className="mt-4 max-w-2xl font-serif text-5xl leading-[0.98] tracking-[-0.055em] sm:text-7xl">
                            Your wardrobe.
                            <br />
                            Your rules.
                        </h2>
                    </div>
                    <Link
                        to="/shop"
                        className="inline-flex items-center gap-8 bg-[#22221F] px-7 py-5 text-[9px] font-bold uppercase tracking-[0.18em] text-white transition hover:bg-[#45443E]"
                    >
                        Explore A7 <ArrowUpRight size={16} />
                    </Link>
                </div>
            </section>

            <footer className="bg-[#1C1C19] px-6 pb-7 pt-14 text-white sm:px-10 lg:px-16">
                <div className="mx-auto max-w-[1600px]">
                    <div className="grid gap-12 border-b border-white/10 pb-12 sm:grid-cols-2 lg:grid-cols-[1.4fr_0.8fr_0.9fr_1.2fr]">
                        <div>
                            <Link
                                to="/"
                                className="font-serif text-4xl tracking-[-0.06em]"
                            >
                                A7<span className="text-[#B6A98E]">.</span>
                            </Link>
                            <p className="mt-5 max-w-xs text-xs leading-7 text-white/45">
                                Contemporary menswear and everyday essentials.
                                Find the pieces that feel like you.
                            </p>
                            <a
                                href="https://www.instagram.com/"
                                target="_blank"
                                rel="noreferrer"
                                aria-label="Instagram"
                                className="mt-6 inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/20 transition hover:border-white hover:text-[#C9C5B9]"
                            >
                                <FaInstagram size={16} />
                            </a>
                        </div>

                        <div>
                            <h3 className="text-[9px] font-bold uppercase tracking-[0.22em] text-[#B6A98E]">
                                Explore
                            </h3>
                            <div className="mt-6 flex flex-col gap-4 text-xs text-white/55">
                                <Link to="/shop" className="transition hover:text-white">
                                    Shop all
                                </Link>
                                <Link
                                    to="/new-arrivals"
                                    className="transition hover:text-white"
                                >
                                    New arrivals
                                </Link>
                                <Link
                                    to="/about-us"
                                    className="transition hover:text-white"
                                >
                                    Our story
                                </Link>
                            </div>
                        </div>

                        <div>
                            <h3 className="text-[9px] font-bold uppercase tracking-[0.22em] text-[#B6A98E]">
                                Help
                            </h3>
                            <div className="mt-6 flex flex-col gap-4 text-xs text-white/55">
                                <Link
                                    to="/contact-us"
                                    className="transition hover:text-white"
                                >
                                    Contact
                                </Link>
                                <Link
                                    to="/return-policy"
                                    className="transition hover:text-white"
                                >
                                    Returns & refunds
                                </Link>
                                <Link
                                    to="/terms-and-conditions"
                                    className="transition hover:text-white"
                                >
                                    Terms & conditions
                                </Link>
                            </div>
                        </div>

                        <div>
                            <h3 className="text-[9px] font-bold uppercase tracking-[0.22em] text-[#B6A98E]">
                                The A7 note
                            </h3>
                            <p className="mt-6 max-w-xs text-xs leading-7 text-white/45">
                                Good style starts with the pieces you reach for
                                again and again. Take a look around.
                            </p>
                            <Link
                                to="/shop"
                                className="mt-6 inline-flex items-center gap-3 border-b border-white/35 pb-2 text-[9px] font-bold uppercase tracking-[0.18em] transition hover:border-white"
                            >
                                Discover the edit <ArrowUpRight size={14} />
                            </Link>
                        </div>
                    </div>

                    <div className="flex flex-col gap-3 pt-7 text-[8px] uppercase tracking-[0.16em] text-white/35 sm:flex-row sm:items-center sm:justify-between">
                        <p>© {new Date().getFullYear()} A7 FASHION. All rights reserved.</p>
                        <a
                            href="https://a7fashion.in"
                            className="transition hover:text-white/70"
                        >
                            a7fashion.in
                        </a>
                        <p>Made for your everyday.</p>
                    </div>
                </div>
            </footer>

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

export default Home;
