import { useState } from "react";
import { useUser } from "../context/UserContext";

const Icon = ({
    name,
    size = 21,
}: {
    name: string;
    size?: number;
}) => {
    const common = {
        width: size,
        height: size,
        viewBox: "0 0 24 24",
        fill: "none",
        stroke: "currentColor",
        strokeWidth: 1.6,
        strokeLinecap: "round" as const,
        strokeLinejoin: "round" as const,
    };

    switch (name) {
        case "search":
            return (
                <svg {...common}>
                    <circle cx="11" cy="11" r="7" />
                    <path d="m16 16 4 4" />
                </svg>
            );

        case "user":
            return (
                <svg {...common}>
                    <circle cx="12" cy="8" r="4" />
                    <path d="M4 21a8 8 0 0 1 16 0" />
                </svg>
            );

        case "bag":
            return (
                <svg {...common}>
                    <path d="M5 8h14l1 13H4L5 8Z" />
                    <path d="M9 9V6a3 3 0 0 1 6 0v3" />
                </svg>
            );

        case "menu":
            return (
                <svg {...common}>
                    <path d="M4 7h16M4 12h16M4 17h16" />
                </svg>
            );

        case "close":
            return (
                <svg {...common}>
                    <path d="m18 6-12 12M6 6l12 12" />
                </svg>
            );

        case "chevron":
            return (
                <svg {...common}>
                    <path d="m7 10 5 5 5-5" />
                </svg>
            );

        case "logout":
            return (
                <svg {...common}>
                    <path d="M10 17l5-5-5-5M15 12H3" />
                    <path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" />
                </svg>
            );

        default:
            return null;
    }
};

const navLinks = [
    { name: "Home", href: "/" },
    { name: "Shop All", href: "/shop" },
    { name: "Jackets", href: "/category/jackets" },
    { name: "Sportswear", href: "/category/sportswear" },
    { name: "New Arrivals", href: "/new-arrivals" },
];

const Navbar = () => {
    const { user, isAuthenticated, isLoading, logout } = useUser();

    const [mobileMenu, setMobileMenu] = useState(false);
    const [accountMenu, setAccountMenu] = useState(false);

    return (
        <header className="sticky top-0 z-50 w-full bg-white">
            <div className="border-b border-neutral-100">
                <div className="mx-auto flex h-[76px] max-w-[1440px] items-center justify-between px-5 sm:px-8 lg:px-12">

                    <a href="/" className="flex shrink-0 items-center">
                        <img
                            src="/logo.png"
                            alt="A7 Fashion"
                            className="h-12 w-auto object-contain"
                        />
                    </a>

                    <nav className="hidden items-center gap-9 lg:flex">
                        {navLinks.map((link) => (
                            <a
                                key={link.name}
                                href={link.href}
                                className="relative py-2 text-[13px] font-medium tracking-wide text-neutral-600 transition-colors duration-200 hover:text-black after:absolute after:bottom-0 after:left-0 after:h-[1px] after:w-0 after:bg-black after:transition-all after:duration-300 hover:after:w-full"
                            >
                                {link.name}
                            </a>
                        ))}
                    </nav>

                    <div className="flex items-center gap-2 sm:gap-5">

                        <button
                            aria-label="Search products"
                            className="hidden rounded-full p-2 text-neutral-700 transition hover:bg-neutral-100 sm:block"
                        >
                            <Icon name="search" />
                        </button>

                        <div className="relative">
                            <button
                                onClick={() => setAccountMenu(!accountMenu)}
                                aria-label="Account"
                                className="flex items-center gap-2 rounded-full p-2 text-neutral-700 transition hover:bg-neutral-100"
                            >
                                <Icon name="user" />
                                <span className="hidden max-w-24 truncate text-xs font-medium sm:block">
                                    {isLoading
                                        ? "Account"
                                        : isAuthenticated
                                            ? user?.name.split(" ")[0]
                                            : "Account"}
                                </span>
                                <span className="hidden sm:block">
                                    <Icon name="chevron" size={15} />
                                </span>
                            </button>

                            {accountMenu && (
                                <div className="absolute right-0 top-12 w-64 overflow-hidden rounded-xl border border-neutral-100 bg-white shadow-[0_12px_40px_rgba(0,0,0,0.09)]">

                                    {isAuthenticated ? (
                                        <>
                                            <div className="border-b border-neutral-100 px-5 py-4">
                                                <p className="text-sm font-semibold text-neutral-900">
                                                    {user?.name}
                                                </p>
                                                <p className="mt-1 truncate text-xs text-neutral-500">
                                                    {user?.email}
                                                </p>
                                            </div>

                                            <div className="p-2">
                                                <a
                                                    href="/account"
                                                    className="block rounded-lg px-3 py-2.5 text-sm text-neutral-600 transition hover:bg-neutral-50 hover:text-black"
                                                >
                                                    My Account
                                                </a>

                                                <a
                                                    href="/orders"
                                                    className="block rounded-lg px-3 py-2.5 text-sm text-neutral-600 transition hover:bg-neutral-50 hover:text-black"
                                                >
                                                    My Orders
                                                </a>

                                                <button
                                                    onClick={() => {
                                                        logout();
                                                        setAccountMenu(false);
                                                    }}
                                                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm text-red-600 transition hover:bg-red-50"
                                                >
                                                    <Icon name="logout" size={17} />
                                                    Logout
                                                </button>
                                            </div>
                                        </>
                                    ) : (
                                        <div className="p-4">
                                            <p className="text-sm font-semibold text-neutral-900">
                                                Welcome to A7 FASHION
                                            </p>

                                            <p className="mt-1 text-xs leading-5 text-neutral-500">
                                                Sign in to access your account and orders.
                                            </p>

                                            <a
                                                href="/login"
                                                className="mt-4 block rounded-lg bg-black px-4 py-3 text-center text-sm font-medium text-white transition hover:bg-neutral-800"
                                            >
                                                Sign In
                                            </a>

                                            <a
                                                href="/login"
                                                className="mt-3 block text-center text-xs font-medium text-neutral-600 hover:text-black"
                                            >
                                                Create an account
                                            </a>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>

                        <a
                            href="/cart"
                            aria-label="Shopping cart"
                            className="rounded-full p-2 text-neutral-700 transition hover:bg-neutral-100"
                        >
                            <Icon name="bag" />
                        </a>

                        <button
                            onClick={() => setMobileMenu(!mobileMenu)}
                            aria-label="Toggle navigation"
                            className="rounded-full p-2 text-neutral-700 transition hover:bg-neutral-100 lg:hidden"
                        >
                            <Icon name={mobileMenu ? "close" : "menu"} />
                        </button>
                    </div>
                </div>
            </div>

            {mobileMenu && (
                <div className="border-b border-neutral-100 bg-white px-6 py-5 lg:hidden">
                    <nav className="flex flex-col">
                        {navLinks.map((link, index) => (
                            <a
                                key={link.name}
                                href={link.href}
                                onClick={() => setMobileMenu(false)}
                                className={`py-4 text-sm font-medium text-neutral-700 transition hover:text-black ${
                                    index !== navLinks.length - 1
                                        ? "border-b border-neutral-100"
                                        : ""
                                }`}
                            >
                                {link.name}
                            </a>
                        ))}

                        <a
                            href="/cart"
                            onClick={() => setMobileMenu(false)}
                            className="border-t border-neutral-100 py-4 text-sm font-medium text-neutral-700"
                        >
                            Shopping Bag
                        </a>
                    </nav>
                </div>
            )}

            <div className="flex h-8 items-center justify-center bg-[#F7F6F2] px-4">
                <p className="text-[9px] font-semibold tracking-[0.2em] text-neutral-600 sm:text-[10px]">
                    ELEVATE YOUR EVERYDAY STYLE
                </p>
            </div>
        </header>
    );
};

export default Navbar;