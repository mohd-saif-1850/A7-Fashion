import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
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
} from "react-icons/fi";

import { useUser } from "../context/UserContext";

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
    const { user, isAuthenticated, isLoading, logout } = useUser();

    const [mobileMenu, setMobileMenu] = useState(false);
    const [accountMenu, setAccountMenu] = useState(false);
    const [isLoggingOut, setIsLoggingOut] = useState(false);

    const closeMenus = () => {
        setMobileMenu(false);
        setAccountMenu(false);
    };

    const handleLogout = async () => {
        if (isLoggingOut) return;

        try {
            setIsLoggingOut(true);
            await logout();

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

    return (
        <header className="sticky top-0 z-50 w-full bg-white">
            <div className="border-b border-neutral-100">
                <div className="mx-auto flex h-[76px] max-w-[1440px] items-center justify-between px-5 sm:px-8 lg:px-12">

                    {/* Logo */}
                    <Link to="/" onClick={closeMenus}>
                        <img
                            src="/logo.png"
                            alt="A7 Fashion"
                            className="h-12 w-auto object-contain"
                        />
                    </Link>

                    {/* Desktop Shop Navigation */}
                    <nav className="hidden items-center gap-7 lg:flex xl:gap-9">
                        {shopLinks.map((link) => (
                            <Link
                                key={link.name}
                                to={link.href}
                                className="relative py-2 text-[13px] font-medium tracking-wide text-neutral-600 transition hover:text-black after:absolute after:bottom-0 after:left-0 after:h-px after:w-0 after:bg-black after:transition-all after:duration-300 hover:after:w-full"
                            >
                                {link.name}
                            </Link>
                        ))}
                    </nav>

                    {/* Actions */}
                    <div className="flex items-center gap-2 sm:gap-4">

                        {/* Account */}
                        <div className="relative">
                            <button
                                type="button"
                                onClick={() => {
                                    setAccountMenu((prev) => !prev);
                                    setMobileMenu(false);
                                }}
                                aria-label="Account menu"
                                aria-expanded={accountMenu}
                                className="flex items-center gap-2 rounded-full p-2 text-neutral-700 transition hover:bg-neutral-100"
                            >
                                <FiUser size={20} />

                                <span className="hidden max-w-24 truncate text-xs font-medium sm:block">
                                    {isLoading
                                        ? "Account"
                                        : isAuthenticated
                                            ? user?.name?.split(" ")[0] || "Account"
                                            : "Account"}
                                </span>

                                <FiChevronDown
                                    size={15}
                                    className={`hidden transition-transform sm:block ${
                                        accountMenu ? "rotate-180" : ""
                                    }`}
                                />
                            </button>

                            {accountMenu && (
                                <div className="absolute right-0 top-12 w-64 overflow-hidden rounded-xl border border-neutral-100 bg-white shadow-[0_12px_40px_rgba(0,0,0,0.09)]">

                                    {isLoading ? (
                                        <p className="px-5 py-4 text-sm text-neutral-500">
                                            Loading account...
                                        </p>
                                    ) : (
                                        <>
                                            {isAuthenticated && (
                                                <div className="border-b border-neutral-100 px-5 py-4">
                                                    <p className="text-sm font-semibold text-neutral-900">
                                                        {user?.name}
                                                    </p>
                                                    <p className="mt-1 truncate text-xs text-neutral-500">
                                                        {user?.email}
                                                    </p>
                                                </div>
                                            )}

                                            {!isAuthenticated && (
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
                                                        className="mt-3 block rounded-lg bg-black px-4 py-2.5 text-center text-sm font-medium text-white hover:bg-neutral-800"
                                                    >
                                                        Sign In
                                                    </Link>
                                                </div>
                                            )}

                                            {/* All account and information pages */}
                                            <div className="p-2">
                                                {accountLinks.map((link) => {
                                                    const Icon = link.icon;
                                                    const isInformationPage =
                                                        link.name === "About Us";

                                                    return (
                                                        <div key={link.name}>
                                                            {isInformationPage && (
                                                                <div className="my-2 border-t border-neutral-100" />
                                                            )}

                                                            <Link
                                                                to={link.href}
                                                                onClick={closeMenus}
                                                                className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-neutral-600 transition hover:bg-neutral-50 hover:text-black"
                                                            >
                                                                <Icon size={17} />
                                                                {link.name}
                                                            </Link>
                                                        </div>
                                                    );
                                                })}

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
                                                            {isLoggingOut
                                                                ? "Logging out..."
                                                                : "Logout"}
                                                        </button>
                                                    </>
                                                )}
                                            </div>
                                        </>
                                    )}
                                </div>
                            )}
                        </div>

                        {/* Shopping Bag */}
                        <Link
                            to="/cart"
                            aria-label="Shopping cart"
                            className="rounded-full p-2 text-neutral-700 transition hover:bg-neutral-100"
                        >
                            <FiShoppingCart size={20} />
                        </Link>

                        {/* Mobile Toggle */}
                        <button
                            type="button"
                            onClick={() => {
                                setMobileMenu((prev) => !prev);
                                setAccountMenu(false);
                            }}
                            aria-label="Toggle navigation"
                            aria-expanded={mobileMenu}
                            className="rounded-full p-2 text-neutral-700 transition hover:bg-neutral-100 lg:hidden"
                        >
                            {mobileMenu ? <FiX size={22} /> : <FiMenu size={22} />}
                        </button>
                    </div>
                </div>
            </div>

            {/* Mobile Navigation */}
            {mobileMenu && (
                <div className="border-b border-neutral-100 bg-white px-6 py-5 shadow-sm lg:hidden">
                    <nav className="flex flex-col">
                        {shopLinks.map((link) => (
                            <Link
                                key={link.name}
                                to={link.href}
                                onClick={closeMenus}
                                className="border-b border-neutral-100 py-4 text-sm font-medium text-neutral-700 hover:text-black"
                            >
                                {link.name}
                            </Link>
                        ))}
                    </nav>

                    <div className="mt-5">
                        <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-neutral-400">
                            {isAuthenticated ? "My Account" : "Information"}
                        </p>

                        {accountLinks.map((link) => {
                            const Icon = link.icon;

                            if (
                                isAuthenticated === false &&
                                ["My Account", "My Orders", "My Wallet"].includes(link.name)
                            ) {
                                return null;
                            }

                            return (
                                <Link
                                    key={link.name}
                                    to={link.href}
                                    onClick={closeMenus}
                                    className="flex items-center gap-3 py-3 text-sm text-neutral-700 hover:text-black"
                                >
                                    <Icon size={17} />
                                    {link.name}
                                </Link>
                            );
                        })}
                    </div>

                    <Link
                        to="/cart"
                        onClick={closeMenus}
                        className="mt-3 flex items-center gap-3 border-t border-neutral-100 py-4 text-sm font-medium text-neutral-700"
                    >
                        <FiShoppingCart size={18} />
                        Shopping Bag
                    </Link>

                    {isAuthenticated && (
                        <button
                            type="button"
                            disabled={isLoggingOut}
                            onClick={handleLogout}
                            className="flex w-full items-center gap-3 border-t border-neutral-100 py-4 text-left text-sm font-medium text-red-600 disabled:opacity-50"
                        >
                            <FiLogOut size={18} />
                            {isLoggingOut ? "Logging out..." : "Logout"}
                        </button>
                    )}
                </div>
            )}

            {/* Announcement Bar */}
            <div className="flex h-8 items-center justify-center bg-[#F7F6F2] px-4">
                <p className="text-[9px] font-semibold tracking-[0.2em] text-neutral-600 sm:text-[10px]">
                    ELEVATE YOUR EVERYDAY STYLE
                </p>
            </div>
        </header>
    );
};

export default Navbar;