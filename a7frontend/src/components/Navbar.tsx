import { useCallback, useEffect, useState } from "react";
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
} from "react-icons/fi";
import { useUser } from "../context/UserContext";

const API_URL = import.meta.env.VITE_PUBLIC_BACKEND?.replace(/\/+$/, "");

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

const Navbar = () => {
    const navigate = useNavigate();
    const location = useLocation();

    const { user, isAuthenticated, isLoading, logout } = useUser();

    const [mobileMenu, setMobileMenu] = useState(false);
    const [accountMenu, setAccountMenu] = useState(false);
    const [isLoggingOut, setIsLoggingOut] = useState(false);
    const [cartCount, setCartCount] = useState(0);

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
            if (axios.isAxiosError(error) && error.response?.status === 401) {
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
    }, [location.pathname]);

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
                    : "relative flex h-10 w-10 items-center justify-center rounded-full text-neutral-700 transition hover:bg-neutral-100"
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
                            : "absolute right-0 top-0 flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-black px-1 text-[9px] font-bold text-white"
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
                <div className="mx-auto flex h-[72px] max-w-[1440px] items-center justify-between px-5 sm:h-[78px] sm:px-8 lg:px-12">

                    <Link
                        to="/"
                        onClick={closeMenus}
                        className="shrink-0"
                    >
                        <img
                            src="/logo.png"
                            alt="A7 Fashion"
                            className="h-11 w-auto object-contain sm:h-12"
                        />
                    </Link>

                    <nav className="hidden items-center gap-7 lg:flex xl:gap-9">
                        {shopLinks.map((link) => (
                            <Link
                                key={link.name}
                                to={link.href}
                                className={`relative py-2 text-[13px] font-medium tracking-wide transition after:absolute after:bottom-0 after:left-0 after:h-px after:bg-black after:transition-all after:duration-300 ${
                                    location.pathname === link.href
                                        ? "text-black after:w-full"
                                        : "text-neutral-500 after:w-0 hover:text-black hover:after:w-full"
                                }`}
                            >
                                {link.name}
                            </Link>
                        ))}
                    </nav>

                    <div className="flex items-center gap-1.5 sm:gap-3">

                        <div className="relative hidden sm:block">
                            <button
                                type="button"
                                onClick={() => setAccountMenu((prev) => !prev)}
                                aria-label="Account menu"
                                aria-expanded={accountMenu}
                                className="flex items-center gap-2 rounded-full px-3 py-2 text-neutral-700 transition hover:bg-neutral-100"
                            >
                                <FiUser size={19} />
                                <span className="max-w-24 truncate text-xs font-medium">
                                    {isLoading
                                        ? "Account"
                                        : isAuthenticated
                                            ? user?.name?.split(" ")[0] || "Account"
                                            : "Account"}
                                </span>
                                <FiChevronDown
                                    size={14}
                                    className={`transition-transform ${
                                        accountMenu ? "rotate-180" : ""
                                    }`}
                                />
                            </button>

                            {accountMenu && (
                                <div className="absolute right-0 top-12 w-64 overflow-hidden rounded-2xl border border-neutral-100 bg-white shadow-[0_16px_50px_rgba(0,0,0,0.10)]">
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
                            className="flex h-10 w-10 items-center justify-center rounded-full text-neutral-700 transition hover:bg-neutral-100 sm:hidden"
                        >
                            <FiUser size={20} />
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
                            className="flex h-10 w-10 items-center justify-center rounded-full text-neutral-700 transition hover:bg-neutral-100 lg:hidden"
                        >
                            {mobileMenu ? <FiX size={22} /> : <FiMenu size={22} />}
                        </button>
                    </div>
                </div>
            </div>

            {mobileMenu && (
                <div className="absolute left-0 right-0 top-full max-h-[calc(100vh-105px)] overflow-y-auto border-b border-neutral-200 bg-white px-5 pb-7 pt-4 shadow-xl lg:hidden">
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

            <div className="flex h-8 items-center justify-center bg-[#F7F6F2] px-4">
                <p className="text-center text-[9px] font-semibold tracking-[0.2em] text-neutral-600 sm:text-[10px]">
                    ELEVATE YOUR EVERYDAY STYLE
                </p>
            </div>
        </header>
    );
};

export default Navbar;