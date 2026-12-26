import { useCallback, useEffect, useState, type FormEvent, type KeyboardEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import {
    FiUser,
    FiShoppingCart,
    FiMenu,
    FiX,
    FiChevronDown,
    FiLogOut,
    FiCreditCard,
    FiPackage,
    FiInfo,
    FiPhone,
    FiGrid,
    FiArrowUpRight,
    FiSearch,
    FiGift,
    FiLoader,
} from "react-icons/fi";
import { useUser } from "../context/UserContext";

const API_URL = import.meta.env.VITE_PUBLIC_BACKEND?.replace(/\/+$/, "");

interface SearchProduct {
    _id: string;
    name: string;
    slug?: string;
    brand?: string;
    color?: string;
    price: number;
    originalPrice?: number;
    media?: {
        url?: string;
        secure_url?: string;
        secureUrl?: string;
        resourceType?: string;
    }[];
    images?: string[];
    category?: {
        name?: string;
        slug?: string;
    };
}

const getProductImage = (product: SearchProduct) => {
    const image = product.media?.find(
        (item) => item.resourceType !== "video"
    );

    return (
        image?.url ||
        image?.secure_url ||
        image?.secureUrl ||
        product.images?.[0] ||
        ""
    );
};

const formatPrice = (price: number) =>
    `₹${Number(price || 0).toLocaleString("en-IN")}`;

const shopLinks = [
    { name: "Home", href: "/" },
    { name: "Shop All", href: "/shop" },
    { name: "Jackets", href: "/category/jackets" },
    { name: "Sportswear", href: "/category/sportswear" },
    { name: "New Arrivals", href: "/new-arrivals" },
];

const accountLinks = [
    { name: "My Account", href: "/profile", icon: FiUser },
    { name: "My Orders", href: "/orders", icon: FiPackage },
    { name: "My Wallet", href: "/wallet", icon: FiCreditCard },
    { name: "About Us", href: "/about", icon: FiInfo },
    { name: "Contact Us", href: "/contact", icon: FiPhone },
];

interface SearchFormProps {
    searchQuery: string;
    setSearchQuery: (value: string) => void;
    navigate: ReturnType<typeof useNavigate>;
}

const SearchForm = ({
    searchQuery,
    setSearchQuery,
    navigate,
}: SearchFormProps) => {
    const [suggestions, setSuggestions] = useState<SearchProduct[]>([]);
    const [loading, setLoading] = useState(false);
    const [isFocused, setIsFocused] = useState(false);
    const [selectedIndex, setSelectedIndex] = useState(-1);

    const query = searchQuery.trim();

    useEffect(() => {
        if (query.length < 2 || !API_URL) {
            setSuggestions([]);
            setLoading(false);
            setSelectedIndex(-1);
            return;
        }

        const controller = new AbortController();

        const timeout = window.setTimeout(async () => {
            try {
                setLoading(true);

                const response = await axios.get(
                    `${API_URL}/products/search-suggestions`,
                    {
                        params: { q: query },
                        signal: controller.signal,
                    }
                );

                if (!controller.signal.aborted) {
                    setSuggestions(response.data?.products || []);
                    setSelectedIndex(-1);
                }
            } catch (error) {
                if (
                    !controller.signal.aborted &&
                    !axios.isCancel(error)
                ) {
                    setSuggestions([]);
                    console.error("Search suggestions failed:", error);
                }
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        }, 350);

        return () => {
            window.clearTimeout(timeout);
            controller.abort();
        };
    }, [query]);

    const submitSearch = (event?: FormEvent<HTMLFormElement>) => {
        event?.preventDefault();

        if (query.length < 2) return;

        setIsFocused(false);
        navigate(`/search?q=${encodeURIComponent(query)}`);
    };

    const openProduct = (product: SearchProduct) => {
        setIsFocused(false);
        setSelectedIndex(-1);
        navigate(`/product/${product.slug || product._id}`);
    };

    const handleKeyDown = (
        event: KeyboardEvent<HTMLInputElement>
    ) => {
        if (event.key === "Escape") {
            setIsFocused(false);
            setSelectedIndex(-1);
            return;
        }

        if (event.key === "ArrowDown" && suggestions.length) {
            event.preventDefault();
            setSelectedIndex((current) =>
                current < suggestions.length - 1 ? current + 1 : 0
            );
            return;
        }

        if (event.key === "ArrowUp" && suggestions.length) {
            event.preventDefault();
            setSelectedIndex((current) =>
                current > 0 ? current - 1 : suggestions.length - 1
            );
            return;
        }

        if (
            event.key === "Enter" &&
            selectedIndex >= 0 &&
            suggestions[selectedIndex]
        ) {
            event.preventDefault();
            openProduct(suggestions[selectedIndex]);
        }
    };

    const showDropdown = isFocused && query.length >= 2;

    return (
        <div className="relative min-w-0 flex-1 md:w-[190px] md:flex-none xl:w-[220px]">
            <form
                onSubmit={submitSearch}
                className="flex h-10 min-w-0 items-center gap-2 rounded-full border border-neutral-200 bg-[#FAFAFA] px-2.5 transition focus-within:border-neutral-500 sm:h-11 sm:px-3"
            >
                <FiSearch
                    size={17}
                    className="shrink-0 text-neutral-400"
                />

                <input
                    type="search"
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                    onFocus={() => setIsFocused(true)}
                    onKeyDown={handleKeyDown}
                    placeholder="Search..."
                    aria-label="Search products"
                    aria-expanded={showDropdown}
                    aria-autocomplete="list"
                    className="min-w-0 flex-1 bg-transparent text-xs text-neutral-800 outline-none placeholder:text-neutral-400 sm:text-sm"
                />

                {loading && (
                    <FiLoader
                        size={15}
                        className="shrink-0 animate-spin text-neutral-500"
                    />
                )}

                {!loading && query.length >= 2 && (
                    <button
                        type="button"
                        onClick={() => {
                            setSearchQuery("");
                            setSuggestions([]);
                        }}
                        aria-label="Clear search"
                        className="shrink-0 text-neutral-400 hover:text-black"
                    >
                        <FiX size={15} />
                    </button>
                )}

                {query.length >= 2 && (
                    <button
                        type="submit"
                        aria-label="Submit search"
                        className="shrink-0 text-neutral-500 hover:text-black"
                    >
                        <FiArrowUpRight size={16} />
                    </button>
                )}
            </form>

            {showDropdown && (
                <>
                    <button
                        type="button"
                        aria-label="Close suggestions"
                        onClick={() => setIsFocused(false)}
                        className="fixed inset-0 z-40 cursor-default"
                    />

                    <div className="absolute left-0 top-[calc(100%+9px)] z-50 w-[min(360px,calc(100vw-24px))] overflow-hidden rounded-2xl border border-neutral-100 bg-white shadow-[0_18px_55px_rgba(0,0,0,0.14)] md:w-[380px]">
                        <div className="flex items-center justify-between border-b border-neutral-100 px-4 py-3">
                            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-neutral-400">
                                {loading ? "Searching..." : "Suggestions"}
                            </p>

                            <span className="text-[10px] text-neutral-400">
                                {suggestions.length
                                    ? `${suggestions.length} products`
                                    : ""}
                            </span>
                        </div>

                        {loading && suggestions.length === 0 ? (
                            <div className="flex items-center justify-center gap-3 px-4 py-8 text-sm text-neutral-500">
                                <FiLoader className="animate-spin" />
                                Finding products...
                            </div>
                        ) : suggestions.length > 0 ? (
                            <div className="max-h-[360px] overflow-y-auto p-2">
                                {suggestions.map((product, index) => {
                                    const image = getProductImage(product);

                                    return (
                                        <button
                                            type="button"
                                            key={product._id}
                                            onMouseDown={(event) =>
                                                event.preventDefault()
                                            }
                                            onClick={() => openProduct(product)}
                                            className={`flex w-full items-center gap-3 rounded-xl p-2 text-left transition ${
                                                selectedIndex === index
                                                    ? "bg-neutral-100"
                                                    : "hover:bg-neutral-50"
                                            }`}
                                        >
                                            <div className="h-[58px] w-[48px] shrink-0 overflow-hidden rounded-lg bg-neutral-100">
                                                {image ? (
                                                    <img
                                                        src={image}
                                                        alt={product.name}
                                                        loading="lazy"
                                                        className="h-full w-full object-cover"
                                                    />
                                                ) : (
                                                    <div className="flex h-full items-center justify-center">
                                                        <FiPackage className="text-neutral-400" />
                                                    </div>
                                                )}
                                            </div>

                                            <div className="min-w-0 flex-1">
                                                {product.brand && (
                                                    <p className="truncate text-[9px] font-semibold uppercase tracking-wider text-neutral-400">
                                                        {product.brand}
                                                    </p>
                                                )}

                                                <p className="mt-0.5 line-clamp-1 text-xs font-semibold text-neutral-900">
                                                    {product.name}
                                                </p>

                                                <p className="mt-1 truncate text-[10px] text-neutral-500">
                                                    {[
                                                        product.color,
                                                        product.category?.name,
                                                    ]
                                                        .filter(Boolean)
                                                        .join(" · ")}
                                                </p>

                                                <div className="mt-1 flex items-center gap-2">
                                                    <span className="text-xs font-semibold text-neutral-900">
                                                        {formatPrice(product.price)}
                                                    </span>

                                                    {product.originalPrice &&
                                                        product.originalPrice > product.price && (
                                                            <span className="text-[10px] text-neutral-400 line-through">
                                                                {formatPrice(product.originalPrice)}
                                                            </span>
                                                        )}
                                                </div>
                                            </div>

                                            <FiArrowUpRight
                                                size={16}
                                                className="mr-1 shrink-0 text-neutral-400"
                                            />
                                        </button>
                                    );
                                })}
                            </div>
                        ) : (
                            <div className="px-5 py-7 text-center">
                                <FiSearch
                                    size={22}
                                    className="mx-auto text-neutral-300"
                                />
                                <p className="mt-3 text-sm font-semibold text-neutral-800">
                                    No matching products
                                </p>
                                <p className="mt-1 text-xs text-neutral-500">
                                    Try another name or category.
                                </p>
                            </div>
                        )}

                        <button
                            type="button"
                            onClick={() => submitSearch()}
                            className="flex w-full items-center justify-between border-t border-neutral-100 px-4 py-3.5 text-left text-xs font-semibold text-neutral-800 transition hover:bg-neutral-50"
                        >
                            View all results for "{query}"
                            <FiArrowUpRight size={16} />
                        </button>
                    </div>
                </>
            )}
        </div>
    );
};

const Navbar = () => {
    const navigate = useNavigate();
    const location = useLocation();

    const { user, isAuthenticated, isLoading, logout } = useUser();

    const [mobileMenu, setMobileMenu] = useState(false);
    const [accountMenu, setAccountMenu] = useState(false);
    const [isLoggingOut, setIsLoggingOut] = useState(false);
    const [cartCount, setCartCount] = useState(0);
    const [searchQuery, setSearchQuery] = useState("");

    const closeMenus = () => {
        setMobileMenu(false);
        setAccountMenu(false);
    };

    const fetchCartCount = useCallback(async () => {
        if (!isAuthenticated || !API_URL) {
            setCartCount(0);
            return;
        }

        try {
            const response = await axios.get(`${API_URL}/cart/get-cart`, {
                withCredentials: true,
            });

            const totalItems = response.data?.data?.totalItems;

            setCartCount(
                typeof totalItems === "number" ? totalItems : 0
            );
        } catch (error) {
            if (
                axios.isAxiosError(error) &&
                error.response?.status === 401
            ) {
                setCartCount(0);
                return;
            }

            console.error("Unable to fetch cart:", error);
        }
    }, [isAuthenticated]);

    useEffect(() => {
        fetchCartCount();

        const handleCartUpdate = () => fetchCartCount();

        const handleVisibilityChange = () => {
            if (document.visibilityState === "visible") {
                fetchCartCount();
            }
        };

        window.addEventListener("cart-updated", handleCartUpdate);
        window.addEventListener("focus", handleCartUpdate);
        document.addEventListener("visibilitychange", handleVisibilityChange);

        return () => {
            window.removeEventListener("cart-updated", handleCartUpdate);
            window.removeEventListener("focus", handleCartUpdate);
            document.removeEventListener(
                "visibilitychange",
                handleVisibilityChange
            );
        };
    }, [fetchCartCount]);

    useEffect(() => {
        closeMenus();

        const currentQuery = new URLSearchParams(location.search).get("q");

        if (location.pathname === "/search") {
            setSearchQuery(currentQuery || "");
        }
    }, [location.pathname, location.search]);

    const handleLogout = async () => {
        if (isLoggingOut) return;

        try {
            setIsLoggingOut(true);
            await logout();
            setCartCount(0);
            closeMenus();
            navigate("/login", { replace: true });
        } catch (error) {
            console.error("Logout failed:", error);

            alert(
                error instanceof Error
                    ? error.message
                    : "Unable to logout. Please try again."
            );
        } finally {
            setIsLoggingOut(false);
        }
    };

    const isAdmin = isAuthenticated && user?.role === "admin";

    const CartLink = ({ mobile = false }: { mobile?: boolean }) => (
        <Link
            to="/cart"
            onClick={closeMenus}
            aria-label={`Shopping cart with ${cartCount} items`}
            className={
                mobile
                    ? "flex items-center justify-between rounded-xl px-3 py-3 text-sm font-medium text-neutral-800 transition hover:bg-neutral-100"
                    : "relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-neutral-700 transition hover:bg-neutral-100 sm:h-10 sm:w-10"
            }
        >
            <span className="flex items-center gap-3">
                <FiShoppingCart size={mobile ? 19 : 20} />
                {mobile && "Cart"}
            </span>

            {cartCount > 0 && (
                <span
                    className={
                        mobile
                            ? "rounded-full bg-black px-2 py-0.5 text-[10px] font-semibold text-white"
                            : "absolute right-0 top-0 flex h-[16px] min-w-[16px] items-center justify-center rounded-full bg-black px-1 text-[9px] font-bold text-white"
                    }
                >
                    {cartCount > 99 ? "99+" : cartCount}
                </span>
            )}
        </Link>
    );

    return (
        <header className="sticky top-0 z-50 w-full bg-white">
            <div className="border-b border-neutral-100">
                <div className="mx-auto flex h-[68px] max-w-[1440px] items-center gap-2 px-3 sm:h-[76px] sm:gap-4 sm:px-6 lg:gap-6 lg:px-12">
                    <Link
                        to="/"
                        onClick={closeMenus}
                        className="shrink-0"
                    >
                        <img
                            src="/logo.png"
                            alt="A7 Fashion"
                            className="h-9 w-auto object-contain sm:h-11"
                        />
                    </Link>

                    <nav className="hidden min-w-0 flex-1 items-center justify-center gap-4 lg:flex xl:gap-7">
                        {shopLinks.map((link) => (
                            <Link
                                key={link.name}
                                to={link.href}
                                className={`relative whitespace-nowrap py-2 text-[11px] font-medium tracking-wide transition after:absolute after:bottom-0 after:left-0 after:h-px after:bg-black after:transition-all after:duration-300 xl:text-xs ${
                                    location.pathname === link.href
                                        ? "text-black after:w-full"
                                        : "text-neutral-500 after:w-0 hover:text-black hover:after:w-full"
                                }`}
                            >
                                {link.name}
                            </Link>
                        ))}
                    </nav>

                    <SearchForm
                        searchQuery={searchQuery}
                        setSearchQuery={setSearchQuery}
                        navigate={navigate}
                    />

                    <div className="flex shrink-0 items-center gap-1 sm:gap-2">
                        <div className="relative hidden sm:block">
                            <button
                                type="button"
                                onClick={() => setAccountMenu((prev) => !prev)}
                                aria-label="Account menu"
                                aria-expanded={accountMenu}
                                className="flex h-9 items-center gap-2 rounded-full px-2 text-neutral-700 transition hover:bg-neutral-100 sm:px-3"
                            >
                                <FiUser size={19} />

                                <span className="hidden max-w-24 truncate text-xs font-medium xl:block">
                                    {isLoading
                                        ? "Account"
                                        : isAuthenticated
                                            ? user?.name?.split(" ")[0] || "Account"
                                            : "Account"}
                                </span>

                                <FiChevronDown
                                    size={14}
                                    className={`hidden transition-transform xl:block ${
                                        accountMenu ? "rotate-180" : ""
                                    }`}
                                />
                            </button>

                            {accountMenu && (
                                <div className="absolute right-0 top-12 z-50 w-64 overflow-hidden rounded-2xl border border-neutral-100 bg-white shadow-[0_16px_50px_rgba(0,0,0,0.10)]">
                                    {isLoading ? (
                                        <p className="px-5 py-5 text-sm text-neutral-500">
                                            Loading account...
                                        </p>
                                    ) : (
                                        <>
                                            {isAuthenticated ? (
                                                <div className="border-b border-neutral-100 px-5 py-4">
                                                    <p className="truncate text-sm font-semibold text-neutral-900">
                                                        {user?.name}
                                                    </p>
                                                    <p className="mt-1 truncate text-xs text-neutral-500">
                                                        {user?.email}
                                                    </p>
                                                </div>
                                            ) : (
                                                <div className="border-b border-neutral-100 p-4">
                                                    <p className="text-sm font-semibold text-neutral-900">
                                                        Welcome to A7 FASHION
                                                    </p>
                                                    <p className="mt-1 text-xs text-neutral-500">
                                                        Sign in to access your account.
                                                    </p>
                                                    <Link
                                                        to="/login"
                                                        onClick={closeMenus}
                                                        className="mt-3 flex items-center justify-center gap-2 rounded-lg bg-black px-4 py-2.5 text-sm font-medium text-white transition hover:bg-neutral-800"
                                                    >
                                                        Sign In
                                                        <FiArrowUpRight size={15} />
                                                    </Link>
                                                </div>
                                            )}

                                            <div className="p-2">
                                                {accountLinks.map((link) => {
                                                    const Icon = link.icon;

                                                    if (
                                                        !isAuthenticated &&
                                                        ["My Account", "My Orders", "My Wallet"].includes(link.name)
                                                    ) {
                                                        return null;
                                                    }

                                                    return (
                                                        <Link
                                                            key={link.name}
                                                            to={link.href}
                                                            onClick={closeMenus}
                                                            className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-neutral-600 transition hover:bg-neutral-50 hover:text-black"
                                                        >
                                                            <Icon size={17} />
                                                            {link.name}
                                                        </Link>
                                                    );
                                                })}

                                                <Link
                                                    to="/refer-and-earn"
                                                    onClick={closeMenus}
                                                    className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-neutral-600 transition hover:bg-neutral-50 hover:text-black"
                                                >
                                                    <FiGift size={17} />
                                                    Refer & Earn
                                                </Link>

                                                {isAdmin && (
                                                    <>
                                                        <div className="my-2 border-t border-neutral-100" />
                                                        <Link
                                                            to="/admin"
                                                            onClick={closeMenus}
                                                            className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold text-neutral-900 transition hover:bg-neutral-50"
                                                        >
                                                            <FiGrid size={17} />
                                                            Admin Dashboard
                                                            <FiArrowUpRight className="ml-auto" size={15} />
                                                        </Link>
                                                    </>
                                                )}

                                                {isAuthenticated && (
                                                    <>
                                                        <div className="my-2 border-t border-neutral-100" />
                                                        <button
                                                            type="button"
                                                            disabled={isLoggingOut}
                                                            onClick={handleLogout}
                                                            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                                                        >
                                                            <FiLogOut size={17} />
                                                            {isLoggingOut ? "Logging out..." : "Logout"}
                                                        </button>
                                                    </>
                                                )}
                                            </div>
                                        </>
                                    )}
                                </div>
                            )}
                        </div>

                        <Link
                            to={isAuthenticated ? "/profile" : "/login"}
                            aria-label="My account"
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-neutral-700 transition hover:bg-neutral-100 sm:hidden"
                        >
                            <FiUser size={19} />
                        </Link>

                        <CartLink />

                        <button
                            type="button"
                            onClick={() => {
                                setMobileMenu((prev) => !prev);
                                setAccountMenu(false);
                            }}
                            aria-label={mobileMenu ? "Close menu" : "Open menu"}
                            aria-expanded={mobileMenu}
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-neutral-700 transition hover:bg-neutral-100 sm:h-10 sm:w-10 lg:hidden"
                        >
                            {mobileMenu ? <FiX size={22} /> : <FiMenu size={22} />}
                        </button>
                    </div>
                </div>
            </div>

            {mobileMenu && (
                <div className="absolute left-0 right-0 top-full max-h-[calc(100vh-70px)] overflow-y-auto border-b border-neutral-200 bg-white px-5 pb-7 pt-4 shadow-xl lg:hidden">
                    <nav className="flex flex-col">
                        <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-neutral-400">
                            Discover
                        </p>

                        {shopLinks.map((link) => (
                            <Link
                                key={link.name}
                                to={link.href}
                                onClick={closeMenus}
                                className={`rounded-xl px-3 py-3.5 text-sm font-medium transition ${
                                    location.pathname === link.href
                                        ? "bg-neutral-100 text-black"
                                        : "text-neutral-600 hover:bg-neutral-50 hover:text-black"
                                }`}
                            >
                                {link.name}
                            </Link>
                        ))}
                    </nav>

                    <div className="my-5 border-t border-neutral-100" />

                    <div className="flex flex-col gap-1">
                        <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-neutral-400">
                            Your Account
                        </p>

                        {isAuthenticated ? (
                            <div className="mb-2 rounded-xl bg-[#F7F6F2] px-4 py-3">
                                <p className="truncate text-sm font-semibold text-neutral-900">
                                    {user?.name || "Welcome back"}
                                </p>
                                <p className="mt-1 truncate text-xs text-neutral-500">
                                    {user?.email}
                                </p>
                            </div>
                        ) : (
                            <Link
                                to="/login"
                                onClick={closeMenus}
                                className="mb-2 flex items-center justify-between rounded-xl bg-black px-4 py-3.5 text-sm font-medium text-white"
                            >
                                Sign In
                                <FiArrowUpRight size={17} />
                            </Link>
                        )}

                        {accountLinks.map((link) => {
                            const Icon = link.icon;

                            if (
                                !isAuthenticated &&
                                ["My Account", "My Orders", "My Wallet"].includes(link.name)
                            ) {
                                return null;
                            }

                            return (
                                <Link
                                    key={link.name}
                                    to={link.href}
                                    onClick={closeMenus}
                                    className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-neutral-600 transition hover:bg-neutral-50 hover:text-black"
                                >
                                    <Icon size={18} />
                                    {link.name}
                                </Link>
                            );
                        })}

                        <Link
                            to="/refer-and-earn"
                            onClick={closeMenus}
                            className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-neutral-600 transition hover:bg-neutral-50 hover:text-black"
                        >
                            <FiGift size={18} />
                            Refer & Earn
                        </Link>

                        {isAdmin && (
                            <Link
                                to="/admin"
                                onClick={closeMenus}
                                className="mt-2 flex items-center gap-3 rounded-xl bg-neutral-900 px-3 py-3.5 text-sm font-medium text-white transition hover:bg-neutral-800"
                            >
                                <FiGrid size={18} />
                                Admin Dashboard
                                <FiArrowUpRight className="ml-auto" size={16} />
                            </Link>
                        )}

                        <CartLink mobile />

                        {isAuthenticated && (
                            <button
                                type="button"
                                disabled={isLoggingOut}
                                onClick={handleLogout}
                                className="mt-2 flex items-center gap-3 rounded-xl px-3 py-3.5 text-left text-sm font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                            >
                                <FiLogOut size={18} />
                                {isLoggingOut ? "Logging out..." : "Logout"}
                            </button>
                        )}
                    </div>
                </div>
            )}

            <div className="hidden h-8 items-center justify-center bg-[#F7F6F2] px-4 lg:flex">
                <p className="text-center text-[10px] font-semibold tracking-[0.2em] text-neutral-600">
                    ELEVATE YOUR EVERYDAY STYLE
                </p>
            </div>
        </header>
    );
};

export default Navbar;