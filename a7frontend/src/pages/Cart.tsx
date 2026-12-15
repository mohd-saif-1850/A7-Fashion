import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import {
    FiArrowLeft,
    FiArrowRight,
    FiMinus,
    FiPlus,
    FiTrash2,
    FiShoppingBag,
    FiX,
    FiRefreshCw,
    FiShield,
    FiTruck,
} from "react-icons/fi";
import LoginModal from "../components/LoginModal";

const API_URL = import.meta.env.VITE_PUBLIC_BACKEND?.replace(/\/+$/, "");

interface ICartImage {
    url: string;
    publicId?: string;
    resourceType?: string;
    format?: string;
}

interface ICartItem {
    productId: string;
    name: string;
    slug: string;
    images: ICartImage[];
    price: number;
    originalPrice: number;
    size: string;
    quantity: number;
    stock: number;
    itemTotal: number;
}

interface ICart {
    items: ICartItem[];
    totalItems: number;
    subtotal: number;
}

const emptyCart: ICart = {
    items: [],
    totalItems: 0,
    subtotal: 0,
};

const formatPrice = (price: number) =>
    new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0,
    }).format(price);

export default function Cart() {
    const [cart, setCart] = useState<ICart>(emptyCart);
    const [loading, setLoading] = useState(true);
    const [updating, setUpdating] = useState<string | null>(null);
    const [removing, setRemoving] = useState<string | null>(null);
    const [clearing, setClearing] = useState(false);
    const [error, setError] = useState("");
    const [loginOpen, setLoginOpen] = useState(false);

    const getCart = useCallback(async () => {
        try {
            setError("");

            const response = await axios.get(`${API_URL}/cart/get-cart`, {
                withCredentials: true,
            });

            const data = response.data.data;

            setCart({
                items: data.items || [],
                totalItems: data.totalItems || 0,
                subtotal: data.subtotal || 0,
            });

            window.dispatchEvent(new Event("cart-updated"));
        } catch (err) {
            if (axios.isAxiosError(err) && err.response?.status === 401) {
                setLoginOpen(true);
                setCart(emptyCart);
                return;
            }

            setError(
                axios.isAxiosError(err)
                    ? err.response?.data?.message || "Unable to load your cart."
                    : "Something went wrong."
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        getCart();
    }, [getCart]);

    const updateQuantity = async (
        item: ICartItem,
        quantity: number
    ) => {
        if (quantity < 1 || quantity > item.stock) return;

        const key = `${item.productId}:${item.size}`;

        try {
            setUpdating(key);
            setError("");

            await axios.patch(
                `${API_URL}/cart/update-cart`,
                {
                    productId: item.productId,
                    size: item.size,
                    quantity,
                },
                { withCredentials: true }
            );

            await getCart();
        } catch (err) {
            if (axios.isAxiosError(err) && err.response?.status === 401) {
                setLoginOpen(true);
            } else {
                setError(
                    axios.isAxiosError(err)
                        ? err.response?.data?.message || "Unable to update quantity."
                        : "Something went wrong."
                );
            }
        } finally {
            setUpdating(null);
        }
    };

    const removeItem = async (item: ICartItem) => {
        const key = `${item.productId}:${item.size}`;

        try {
            setRemoving(key);
            setError("");

            await axios.patch(
                `${API_URL}/cart/remove-from-cart`,
                {
                    productId: item.productId,
                    size: item.size,
                },
                { withCredentials: true }
            );

            await getCart();
        } catch (err) {
            if (axios.isAxiosError(err) && err.response?.status === 401) {
                setLoginOpen(true);
            } else {
                setError(
                    axios.isAxiosError(err)
                        ? err.response?.data?.message || "Unable to remove this item."
                        : "Something went wrong."
                );
            }
        } finally {
            setRemoving(null);
        }
    };

    const clearCart = async () => {
        try {
            setClearing(true);
            setError("");

            await axios.delete(`${API_URL}/cart/clear-cart`, {
                withCredentials: true,
            });

            setCart(emptyCart);
            window.dispatchEvent(new Event("cart-updated"));
        } catch (err) {
            if (axios.isAxiosError(err) && err.response?.status === 401) {
                setLoginOpen(true);
            } else {
                setError(
                    axios.isAxiosError(err)
                        ? err.response?.data?.message || "Unable to clear your cart."
                        : "Something went wrong."
                );
            }
        } finally {
            setClearing(false);
        }
    };

    const handleLoginSuccess = async () => {
        setLoginOpen(false);
        setLoading(true);
        await getCart();
    };

    const totalSavings = cart.items.reduce(
        (total, item) =>
            total +
            Math.max(0, item.originalPrice - item.price) * item.quantity,
        0
    );

    if (loading) {
        return (
            <main className="min-h-screen bg-[#fafaf8] px-5 py-16 sm:px-10">
                <div className="mx-auto max-w-7xl">
                    <div className="mb-12 h-10 w-52 animate-pulse bg-gray-200" />
                    <div className="grid gap-10 lg:grid-cols-[1fr_380px]">
                        <div className="space-y-5">
                            {[1, 2, 3].map((item) => (
                                <div
                                    key={item}
                                    className="flex gap-5 border-b border-gray-200 pb-6"
                                >
                                    <div className="h-36 w-28 animate-pulse bg-gray-200 sm:h-44 sm:w-36" />
                                    <div className="flex-1 space-y-4 pt-3">
                                        <div className="h-4 w-1/2 animate-pulse bg-gray-200" />
                                        <div className="h-3 w-1/4 animate-pulse bg-gray-200" />
                                        <div className="h-4 w-1/3 animate-pulse bg-gray-200" />
                                    </div>
                                </div>
                            ))}
                        </div>
                        <div className="h-72 animate-pulse bg-gray-200" />
                    </div>
                </div>
            </main>
        );
    }

    return (
        <main className="min-h-screen bg-[#fafaf8] text-[#171714]">
            <div className="mx-auto max-w-7xl px-5 pb-20 pt-10 sm:px-8 sm:pt-14 lg:px-12">
                <div className="mb-10 flex flex-col justify-between gap-5 border-b border-black/10 pb-8 sm:flex-row sm:items-end">
                    <div>
                        <p className="mb-3 text-[10px] font-semibold uppercase tracking-[2.5px] text-gray-400">
                            A7 FASHION / YOUR SELECTION
                        </p>

                        <h1 className="text-4xl font-semibold tracking-[-2px] sm:text-5xl">
                            Your bag<span className="text-gray-300">.</span>
                        </h1>

                        <p className="mt-3 text-sm text-gray-500">
                            {cart.totalItems} {cart.totalItems === 1 ? "item" : "items"} in your shopping bag
                        </p>
                    </div>

                    <Link
                        to="/shop"
                        className="inline-flex w-fit items-center gap-2 text-xs font-semibold transition hover:text-gray-500"
                    >
                        <FiArrowLeft size={15} />
                        Continue shopping
                    </Link>
                </div>

                {error && (
                    <div className="mb-7 flex items-center justify-between gap-4 border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
                        <span>{error}</span>
                        <button
                            onClick={() => setError("")}
                            aria-label="Dismiss error"
                        >
                            <FiX size={16} />
                        </button>
                    </div>
                )}

                {cart.items.length === 0 ? (
                    <div className="flex min-h-[430px] flex-col items-center justify-center py-16 text-center">
                        <div className="mb-7 flex h-20 w-20 items-center justify-center rounded-full bg-[#f0f0ec]">
                            <FiShoppingBag size={29} strokeWidth={1.3} />
                        </div>

                        <p className="mb-3 text-[10px] font-semibold uppercase tracking-[2px] text-gray-400">
                            Nothing here yet
                        </p>

                        <h2 className="text-3xl font-semibold tracking-[-1px]">
                            Your bag is empty.
                        </h2>

                        <p className="mt-3 max-w-sm text-sm leading-6 text-gray-500">
                            Looks like you haven't found your next favourite piece yet.
                            Explore our latest collection.
                        </p>

                        <Link
                            to="/shop"
                            className="mt-8 inline-flex items-center gap-3 bg-[#171714] px-7 py-4 text-xs font-semibold text-white transition hover:bg-gray-700"
                        >
                            Explore collection
                            <FiArrowRight size={16} />
                        </Link>
                    </div>
                ) : (
                    <div className="grid items-start gap-12 lg:grid-cols-[1fr_370px] xl:gap-16">
                        <section>
                            <div className="mb-5 flex items-center justify-between">
                                <p className="text-[10px] font-bold uppercase tracking-[1.8px] text-gray-400">
                                    Shopping bag ({cart.totalItems})
                                </p>

                                <button
                                    onClick={clearCart}
                                    disabled={clearing}
                                    className="flex items-center gap-2 text-[10px] font-semibold text-gray-400 transition hover:text-red-600 disabled:opacity-50"
                                >
                                    <FiTrash2 size={13} />
                                    {clearing ? "Clearing..." : "Clear bag"}
                                </button>
                            </div>

                            <div className="border-t border-black/10">
                                {cart.items.map((item) => {
                                    const key = `${item.productId}:${item.size}`;
                                    const isUpdating = updating === key;
                                    const isRemoving = removing === key;
                                    const image = item.images?.[0]?.url;

                                    return (
                                        <article
                                            key={key}
                                            className="relative flex gap-4 border-b border-black/10 py-6 sm:gap-7 sm:py-8"
                                        >
                                            <Link
                                                to={`/product/${item.slug}`}
                                                className="block h-36 w-28 shrink-0 overflow-hidden bg-[#efefeb] sm:h-48 sm:w-40"
                                            >
                                                {image ? (
                                                    <img
                                                        src={image}
                                                        alt={item.name}
                                                        className="h-full w-full object-cover transition duration-500 hover:scale-105"
                                                    />
                                                ) : (
                                                    <div className="flex h-full items-center justify-center text-gray-400">
                                                        <FiShoppingBag size={25} />
                                                    </div>
                                                )}
                                            </Link>

                                            <div className="flex min-w-0 flex-1 flex-col justify-between">
                                                <div>
                                                    <div className="flex items-start justify-between gap-3">
                                                        <div className="min-w-0">
                                                            <Link
                                                                to={`/product/${item.slug}`}
                                                                className="text-sm font-semibold leading-5 transition hover:text-gray-500 sm:text-base"
                                                            >
                                                                {item.name}
                                                            </Link>

                                                            <p className="mt-2 text-[10px] text-gray-400">
                                                                A7 FASHION
                                                            </p>
                                                        </div>

                                                        <button
                                                            onClick={() => removeItem(item)}
                                                            disabled={isRemoving || isUpdating}
                                                            aria-label={`Remove ${item.name}`}
                                                            className="shrink-0 p-1 text-gray-400 transition hover:text-red-600 disabled:opacity-40"
                                                        >
                                                            <FiTrash2 size={16} />
                                                        </button>
                                                    </div>

                                                    <div className="mt-3 flex flex-wrap gap-2 text-[10px] text-gray-500">
                                                        <span className="border border-black/10 px-2.5 py-1.5">
                                                            Size: {item.size}
                                                        </span>
                                                        <span className="border border-black/10 px-2.5 py-1.5">
                                                            {item.stock > 0
                                                                ? `${item.stock} in stock`
                                                                : "Out of stock"}
                                                        </span>
                                                    </div>
                                                </div>

                                                <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
                                                    <div className="flex items-center border border-black/10">
                                                        <button
                                                            onClick={() =>
                                                                updateQuantity(item, item.quantity - 1)
                                                            }
                                                            disabled={item.quantity <= 1 || isUpdating || isRemoving}
                                                            aria-label="Decrease quantity"
                                                            className="flex h-9 w-9 items-center justify-center transition hover:bg-gray-100 disabled:opacity-30"
                                                        >
                                                            <FiMinus size={13} />
                                                        </button>

                                                        <span className="w-9 text-center text-xs font-semibold tabular-nums">
                                                            {isUpdating ? "..." : item.quantity}
                                                        </span>

                                                        <button
                                                            onClick={() =>
                                                                updateQuantity(item, item.quantity + 1)
                                                            }
                                                            disabled={item.quantity >= item.stock || isUpdating || isRemoving}
                                                            aria-label="Increase quantity"
                                                            className="flex h-9 w-9 items-center justify-center transition hover:bg-gray-100 disabled:opacity-30"
                                                        >
                                                            <FiPlus size={13} />
                                                        </button>
                                                    </div>

                                                    <div className="text-right">
                                                        <p className="text-sm font-semibold tabular-nums">
                                                            {formatPrice(item.itemTotal)}
                                                        </p>

                                                        {item.originalPrice > item.price && (
                                                            <p className="mt-1 text-[10px] text-gray-400 line-through">
                                                                {formatPrice(item.originalPrice * item.quantity)}
                                                            </p>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>

                                            {isRemoving && (
                                                <div className="absolute inset-0 flex items-center justify-center bg-white/70 backdrop-blur-[2px]">
                                                    <span className="text-xs font-semibold">
                                                        Removing item...
                                                    </span>
                                                </div>
                                            )}
                                        </article>
                                    );
                                })}
                            </div>

                            <div className="mt-7 flex items-center gap-3 text-[10px] text-gray-400">
                                <FiRefreshCw size={14} />
                                Your cart is saved to your account.
                            </div>
                        </section>

                        <aside className="border border-black/10 bg-white p-6 sm:p-8 lg:sticky lg:top-28">
                            <p className="text-[10px] font-bold uppercase tracking-[2px] text-gray-400">
                                Order summary
                            </p>

                            <h2 className="mt-2 text-xl font-semibold tracking-[-0.5px]">
                                Almost yours.
                            </h2>

                            <div className="mt-8 space-y-5 border-b border-black/10 pb-7">
                                <div className="flex justify-between text-xs">
                                    <span className="text-gray-500">Subtotal</span>
                                    <span className="font-semibold tabular-nums">
                                        {formatPrice(cart.subtotal)}
                                    </span>
                                </div>

                                <div className="flex justify-between text-xs">
                                    <span className="text-gray-500">Shipping</span>
                                    <span className="font-medium text-gray-400">
                                        Calculated at checkout
                                    </span>
                                </div>

                                {totalSavings > 0 && (
                                    <div className="flex justify-between text-xs">
                                        <span className="text-gray-500">Product savings</span>
                                        <span className="font-semibold text-emerald-700">
                                            -{formatPrice(totalSavings)}
                                        </span>
                                    </div>
                                )}
                            </div>

                            <div className="flex items-center justify-between py-6">
                                <span className="text-sm font-semibold">
                                    Subtotal
                                </span>
                                <span className="text-xl font-bold tracking-[-0.5px] tabular-nums">
                                    {formatPrice(cart.subtotal)}
                                </span>
                            </div>

                            <Link
                                to="/checkout"
                                className="flex w-full items-center justify-center gap-3 bg-[#171714] px-5 py-4 text-xs font-bold text-white transition hover:bg-gray-700"
                            >
                                Proceed to checkout
                                <FiArrowRight size={16} />
                            </Link>

                            <p className="mt-4 text-center text-[10px] leading-5 text-gray-400">
                                Shipping and applicable discounts will be calculated at checkout.
                            </p>

                            <div className="mt-8 space-y-4 border-t border-black/10 pt-6">
                                <div className="flex items-center gap-3 text-[10px] text-gray-500">
                                    <FiShield size={16} />
                                    Secure checkout
                                </div>

                                <div className="flex items-center gap-3 text-[10px] text-gray-500">
                                    <FiTruck size={16} />
                                    Delivery details at checkout
                                </div>
                            </div>
                        </aside>
                    </div>
                )}
            </div>

            <LoginModal
                open={loginOpen}
                onClose={() => setLoginOpen(false)}
                onSuccess={handleLoginSuccess}
            />
        </main>
    );
}