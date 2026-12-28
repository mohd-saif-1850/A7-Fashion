import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
    FiGrid,
    FiShoppingBag,
    FiShoppingCart,
    FiLayers,
    FiTag,
    FiSettings,
    FiBarChart2,
    FiMenu,
    FiX,
    FiArrowUpRight,
    FiExternalLink,
    FiPackage,
    FiLogOut,
    FiHome,
    FiChevronRight,
    FiCommand,
    FiUsers,
} from "react-icons/fi";
import { useUser } from "../../context/UserContext";

const navigation = [
    {
        title: "Workspace",
        items: [
            { name: "Overview", path: "/admin", icon: FiGrid },
            { name: "Analytics", path: "/admin/analytics", icon: FiBarChart2 },
        ],
    },
    {
        title: "Store",
        items: [
            { name: "Products", path: "/admin/products", icon: FiShoppingBag },
            { name: "Categories", path: "/admin/categories", icon: FiLayers },
            { name: "Orders", path: "/admin/orders", icon: FiShoppingCart },
            { name: "Inventory", path: "/admin/inventory", icon: FiPackage },
            { name: "Promotions", path: "/admin/promotions", icon: FiTag },
        ],
    },
    {
        title: "Preferences",
        items: [
            { name: "Settings", path: "/admin/settings", icon: FiSettings },
            { name: "User Roles", path: "/admin/users", icon: FiUsers },
        ],
    },
];

const quickActions = [
    {
        title: "Products",
        description: "Create collections, update product details and manage your catalogue.",
        path: "/admin/products",
        icon: FiShoppingBag,
        number: "01",
        label: "CATALOGUE",
    },
    {
        title: "Orders",
        description: "Review incoming orders, process payments and manage fulfilment.",
        path: "/admin/orders",
        icon: FiShoppingCart,
        number: "02",
        label: "FULFILMENT",
    },
    {
        title: "Inventory",
        description: "Keep track of stock, product sizes and availability.",
        path: "/admin/inventory",
        icon: FiPackage,
        number: "03",
        label: "STOCK CONTROL",
    },
    {
        title: "Categories",
        description: "Organise products into collections and categories.",
        path: "/admin/categories",
        icon: FiLayers,
        number: "04",
        label: "ORGANISATION",
    },
    {
        title: "Promotions",
        description: "Manage discounts, offers and promotional campaigns.",
        path: "/admin/promotions",
        icon: FiTag,
        number: "05",
        label: "CAMPAIGNS",
    },
    {
        title: "Analytics",
        description: "Explore store performance and understand business trends.",
        path: "/admin/analytics",
        icon: FiBarChart2,
        number: "06",
        label: "INSIGHTS",
    },
    {
        title: "User Roles",
        description: "Manage customer, team and administrator account permissions.",
        path: "/admin/users",
        icon: FiUsers,
        number: "07",
        label: "ACCESS CONTROL",
    },
];

export default function Admin() {
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const { user, logout } = useUser();
    const location = useLocation();

    return (
        <div className="min-h-screen bg-[#f4f4f1] text-[#171714]">
            {sidebarOpen && (
                <button
                    aria-label="Close navigation"
                    onClick={() => setSidebarOpen(false)}
                    className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm lg:hidden"
                />
            )}

            <aside
                className={`fixed inset-y-0 left-0 z-50 flex w-[270px] flex-col border-r border-black/[0.06] bg-[#171714] text-white transition-transform duration-300 lg:translate-x-0 ${
                    sidebarOpen ? "translate-x-0" : "-translate-x-full"
                }`}
            >
                <div className="flex h-[88px] items-center justify-between border-b border-white/10 px-7">
                    <Link to="/admin" className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center border border-white/20 text-lg font-black tracking-tighter">
                            A7
                        </div>
                        <div>
                            <p className="text-[15px] font-bold tracking-[2px]">
                                A7 FASHION
                            </p>
                            <p className="mt-1 text-[9px] font-medium tracking-[2.5px] text-white/40">
                                ADMINISTRATION
                            </p>
                        </div>
                    </Link>

                    <button
                        onClick={() => setSidebarOpen(false)}
                        className="text-white/60 hover:text-white lg:hidden"
                    >
                        <FiX size={21} />
                    </button>
                </div>

                <div className="border-b border-white/10 px-6 py-5">
                    <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-xs font-bold text-black">
                            {user?.name?.charAt(0)?.toUpperCase() || "A"}
                        </div>
                        <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-white">
                                {user?.name || "Administrator"}
                            </p>
                            <p className="mt-1 text-[10px] text-white/40">
                                Store administrator
                            </p>
                        </div>
                        <span className="ml-auto h-2 w-2 rounded-full bg-emerald-400" />
                    </div>
                </div>

                <nav className="flex-1 overflow-y-auto px-4 py-7">
                    {navigation.map((section) => (
                        <div key={section.title} className="mb-8">
                            <p className="mb-3 px-3 text-[9px] font-bold uppercase tracking-[2px] text-white/30">
                                {section.title}
                            </p>

                            <div className="space-y-1">
                                {section.items.map((item) => {
                                    const Icon = item.icon;
                                    const active =
                                        item.path === "/admin"
                                            ? location.pathname === "/admin"
                                            : location.pathname === item.path ||
                                              location.pathname.startsWith(`${item.path}/`);

                                    return (
                                        <Link
                                            key={item.name}
                                            to={item.path}
                                            onClick={() => setSidebarOpen(false)}
                                            className={`group flex items-center gap-3 rounded-lg px-3 py-3 text-[12px] font-medium transition-all duration-200 ${
                                                active
                                                    ? "bg-white text-black shadow-lg"
                                                    : "text-white/55 hover:bg-white/[0.07] hover:text-white"
                                            }`}
                                        >
                                            <Icon size={17} />
                                            {item.name}
                                            {active && (
                                                <FiChevronRight
                                                    size={14}
                                                    className="ml-auto"
                                                />
                                            )}
                                        </Link>
                                    );
                                })}
                            </div>
                        </div>
                    ))}
                </nav>

                <div className="border-t border-white/10 p-4">
                    <Link
                        to="/"
                        className="mb-2 flex items-center gap-3 rounded-lg px-3 py-3 text-xs text-white/55 transition hover:bg-white/[0.07] hover:text-white"
                    >
                        <FiHome size={16} />
                        Visit storefront
                        <FiExternalLink size={13} className="ml-auto" />
                    </Link>

                    <button
                        onClick={() => logout()}
                        className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-xs text-white/55 transition hover:bg-red-500/10 hover:text-red-400"
                    >
                        <FiLogOut size={16} />
                        Sign out
                    </button>
                </div>
            </aside>

            <main className="min-h-screen lg:ml-[270px]">
                <header className="sticky top-0 z-30 flex h-[76px] items-center justify-between border-b border-black/[0.06] bg-[#f8f8f5]/90 px-5 backdrop-blur-xl sm:px-8 lg:px-12">
                    <div className="flex items-center gap-4">
                        <button
                            onClick={() => setSidebarOpen(true)}
                            className="rounded-lg border border-black/10 bg-white p-2.5 transition hover:bg-black hover:text-white lg:hidden"
                        >
                            <FiMenu size={18} />
                        </button>

                        <div>
                            <div className="flex items-center gap-2 text-[9px] font-semibold uppercase tracking-[1.8px] text-gray-400">
                                <span>A7 FASHION</span>
                                <span>/</span>
                                <span className="text-gray-700">Workspace</span>
                            </div>
                            <p className="mt-1 text-xs font-semibold">
                                Admin dashboard
                            </p>
                        </div>
                    </div>

                    <Link
                        to="/"
                        className="flex items-center gap-2 border border-black/10 bg-white px-3 py-2.5 text-[10px] font-semibold transition hover:border-black hover:bg-black hover:text-white sm:px-4"
                    >
                        <FiExternalLink size={13} />
                        <span>View store</span>
                    </Link>
                </header>

                <div className="mx-auto max-w-[1500px] px-5 py-8 sm:px-8 sm:py-10 lg:px-12 lg:py-12">
                    <section className="relative mb-10 overflow-hidden bg-[#1b1b18] px-7 py-10 text-white sm:px-10 sm:py-14 lg:px-14">
                        <div className="pointer-events-none absolute -right-16 -top-24 h-80 w-80 rounded-full border border-white/[0.07]" />
                        <div className="pointer-events-none absolute -right-4 -top-12 h-56 w-56 rounded-full border border-white/[0.07]" />
                        <div className="pointer-events-none absolute bottom-[-100px] right-[20%] h-52 w-52 rounded-full border border-white/[0.06]" />

                        <div className="relative z-10 max-w-2xl">
                            <div className="mb-7 inline-flex items-center gap-2 border border-white/15 px-3 py-2 text-[9px] font-semibold uppercase tracking-[2px] text-white/60">
                                <FiCommand size={13} />
                                Control center
                            </div>

                            <h1 className="text-4xl font-semibold leading-[1.1] tracking-[-2px] sm:text-5xl lg:text-6xl">
                                Welcome back
                                <span className="text-white/35">.</span>
                            </h1>

                            <p className="mt-4 max-w-md text-xs leading-6 text-white/50 sm:text-sm">
                                {user?.name
                                    ? `Good to have you here, ${user.name}. `
                                    : ""}
                                Everything you need to run your A7 FASHION store, all in one place.
                            </p>

                            <div className="mt-8 flex flex-wrap items-center gap-3">
                                <Link
                                    to="/admin/products"
                                    className="inline-flex items-center gap-3 bg-white px-5 py-3.5 text-[11px] font-bold text-black transition hover:bg-[#d8d8d0]"
                                >
                                    Manage products
                                    <FiArrowUpRight size={15} />
                                </Link>

                                <Link
                                    to="/admin/orders"
                                    className="inline-flex items-center gap-3 border border-white/20 px-5 py-3.5 text-[11px] font-semibold text-white transition hover:bg-white/10"
                                >
                                    View orders
                                    <FiShoppingCart size={14} />
                                </Link>
                            </div>
                        </div>

                        <div className="pointer-events-none absolute bottom-8 right-10 hidden select-none text-[150px] font-black leading-none tracking-[-18px] text-white/[0.035] xl:block">
                            A7
                        </div>
                    </section>

                    <section className="mb-12 grid grid-cols-1 gap-3 sm:grid-cols-3">
                        {[
                            {
                                label: "Store sections",
                                value: "05",
                                detail: "Management areas",
                                icon: FiShoppingBag,
                            },
                            {
                                label: "Workspace tools",
                                value: "02",
                                detail: "Insights & overview",
                                icon: FiBarChart2,
                            },
                            {
                                label: "Configuration",
                                value: "02",
                                detail: "Settings & access control",
                                icon: FiSettings,
                            },
                        ].map((stat) => {
                            const Icon = stat.icon;

                            return (
                                <div
                                    key={stat.label}
                                    className="group border border-black/[0.07] bg-white p-5 transition hover:border-black/20 sm:p-6"
                                >
                                    <div className="flex items-center justify-between">
                                        <p className="text-[9px] font-bold uppercase tracking-[1.7px] text-gray-400">
                                            {stat.label}
                                        </p>
                                        <Icon
                                            size={16}
                                            className="text-gray-400 transition group-hover:text-black"
                                        />
                                    </div>
                                    <div className="mt-5 flex items-end justify-between">
                                        <span className="text-4xl font-semibold tracking-[-2px]">
                                            {stat.value}
                                        </span>
                                        <span className="pb-1 text-[10px] text-gray-400">
                                            {stat.detail}
                                        </span>
                                    </div>
                                </div>
                            );
                        })}
                    </section>

                    <section>
                        <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
                            <div>
                                <p className="text-[9px] font-bold uppercase tracking-[2px] text-gray-400">
                                    Your workspace
                                </p>
                                <h2 className="mt-2 text-2xl font-semibold tracking-[-1px] sm:text-3xl">
                                    Manage your store
                                </h2>
                                <p className="mt-2 text-xs text-gray-500">
                                    Choose a section to get started.
                                </p>
                            </div>

                            <span className="text-[10px] font-medium uppercase tracking-[1px] text-gray-400">
                                07 available destinations
                            </span>
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                            {quickActions.map((action) => {
                                const Icon = action.icon;

                                return (
                                    <Link
                                        key={action.title}
                                        to={action.path}
                                        className="group relative flex min-h-[210px] flex-col justify-between overflow-hidden border border-black/[0.07] bg-white p-6 transition-all duration-300 hover:-translate-y-1 hover:border-black/30 hover:shadow-[0_18px_45px_rgba(0,0,0,0.07)] sm:p-7"
                                    >
                                        <div className="flex items-start justify-between">
                                            <div className="flex h-12 w-12 items-center justify-center bg-[#f3f3ef] transition duration-300 group-hover:bg-[#171714] group-hover:text-white">
                                                <Icon size={20} />
                                            </div>

                                            <span className="text-[10px] font-semibold tracking-[1px] text-gray-300">
                                                {action.number}
                                            </span>
                                        </div>

                                        <div className="mt-10">
                                            <div className="mb-2 flex items-center justify-between gap-2">
                                                <p className="text-[9px] font-bold tracking-[1.5px] text-gray-400">
                                                    {action.label}
                                                </p>
                                                <FiArrowUpRight
                                                    size={17}
                                                    className="text-gray-400 transition duration-300 group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:text-black"
                                                />
                                            </div>

                                            <h3 className="text-lg font-semibold tracking-[-0.5px]">
                                                {action.title}
                                            </h3>

                                            <p className="mt-2 max-w-[280px] text-[11px] leading-5 text-gray-500">
                                                {action.description}
                                            </p>
                                        </div>
                                    </Link>
                                );
                            })}
                        </div>
                    </section>

                    <footer className="mt-14 flex flex-col justify-between gap-3 border-t border-black/10 pt-6 text-[9px] font-semibold uppercase tracking-[1.7px] text-gray-400 sm:flex-row">
                        <span>A7 FASHION · ADMIN WORKSPACE</span>
                        <span>Built for better management.</span>
                    </footer>
                </div>
            </main>
        </div>
    );
}