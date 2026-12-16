import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import {
    FiArrowLeft,
    FiArrowRight,
    FiCheck,
    FiCheckCircle,
    FiLock,
    FiMapPin,
    FiPackage,
    FiShield,
    FiTag,
    FiTruck,
} from "react-icons/fi";

const API_URL = (
    import.meta.env.VITE_PUBLIC_BACKEND ?? ""
).replace(/\/+$/, "");

const formatPrice = (price: number) =>
    new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0,
    }).format(price);

interface ICartItem {
    productId: string;
    name: string;
    slug: string;
    images: { url: string }[];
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

interface IAddress {
    fullName: string;
    phoneNumber: string;
    address: string;
    addressLine2: string;
    landmark: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
}

interface IOffer {
    _id: string;
    code: string;
    title: string;
    description: string;
    discountType: "percentage" | "fixed" | "free_shipping";
    discountValue: number;
    minimumOrderAmount: number;
    maxDiscount: number | null;
}

interface IAppliedOffer {
    code: string;
    title: string;
    description: string;
    discountType: string;
    discount: number;
    subtotal: number;
    shippingFee: number;
    totalAmount: number;
}

const emptyCart: ICart = {
    items: [],
    totalItems: 0,
    subtotal: 0,
};

const emptyAddress: IAddress = {
    fullName: "",
    phoneNumber: "",
    address: "",
    addressLine2: "",
    landmark: "",
    city: "",
    state: "",
    postalCode: "",
    country: "India",
};

const inputClass =
    "w-full border border-black/10 bg-white px-4 py-3.5 text-sm text-[#171714] outline-none transition placeholder:text-gray-400 focus:border-[#171714]";

export default function Checkout() {
    const navigate = useNavigate();

    const [cart, setCart] = useState<ICart>(emptyCart);
    const [address, setAddress] = useState<IAddress>(emptyAddress);
    const [offers, setOffers] = useState<IOffer[]>([]);
    const [couponCode, setCouponCode] = useState("");
    const [appliedOffer, setAppliedOffer] =
        useState<IAppliedOffer | null>(null);

    const [loading, setLoading] = useState(true);
    const [applyingCoupon, setApplyingCoupon] = useState(false);
    const [placingOrder, setPlacingOrder] = useState(false);
    const [error, setError] = useState("");
    const [couponMessage, setCouponMessage] = useState("");
    const [couponError, setCouponError] = useState("");
    const [successOrderId, setSuccessOrderId] = useState("");

    const subtotal = cart.subtotal;
    const shippingFee = 0;
    const discount = appliedOffer?.discount ?? 0;
    const totalAmount = Math.max(
        0,
        subtotal + shippingFee - discount
    );

    const fetchCheckoutData = useCallback(async () => {
        try {
            setError("");

            const [cartResponse, userResponse, offersResponse] =
                await Promise.all([
                    axios.get(`${API_URL}/cart/get-cart`, {
                        withCredentials: true,
                    }),
                    axios.get(`${API_URL}/users/me`, {
                        withCredentials: true,
                    }),
                    axios.get(`${API_URL}/orders/offers/available`, {
                        withCredentials: true,
                    }),
                ]);

            const cartData = cartResponse.data?.data;
            const userData = userResponse.data?.data?.user;

            setCart({
                items: cartData?.items ?? [],
                totalItems: cartData?.totalItems ?? 0,
                subtotal: cartData?.subtotal ?? 0,
            });

            if (userData) {
                setAddress((previous) => ({
                    ...previous,
                    fullName: userData.name ?? "",
                    phoneNumber: userData.phoneNumber ?? "",
                }));
            }

            setOffers(offersResponse.data?.data ?? []);
        } catch (err) {
            if (
                axios.isAxiosError(err) &&
                err.response?.status === 401
            ) {
                navigate("/login", { replace: true });
                return;
            }

            setError(
                axios.isAxiosError(err)
                    ? err.response?.data?.message ??
                          "Unable to load checkout details."
                    : "Something went wrong."
            );
        } finally {
            setLoading(false);
        }
    }, [navigate]);

    useEffect(() => {
        void fetchCheckoutData();
    }, [fetchCheckoutData]);

    const updateAddress = (
        field: keyof IAddress,
        value: string
    ) => {
        setAddress((previous) => ({
            ...previous,
            [field]: value,
        }));
    };

    const applyCoupon = async (code?: string) => {
        const selectedCode = (code ?? couponCode)
            .trim()
            .toUpperCase();

        if (!selectedCode) {
            setCouponError("Please enter an offer code.");
            return;
        }

        try {
            setApplyingCoupon(true);
            setCouponError("");
            setCouponMessage("");

            const response = await axios.post(
                `${API_URL}/orders/offers/validate`,
                { couponCode: selectedCode },
                { withCredentials: true }
            );

            const offer = response.data?.data as IAppliedOffer;

            setAppliedOffer(offer);
            setCouponCode(offer.code);
            setCouponMessage("Offer applied successfully.");
        } catch (err) {
            setAppliedOffer(null);

            setCouponError(
                axios.isAxiosError(err)
                    ? err.response?.data?.message ??
                          "Unable to apply this offer."
                    : "Something went wrong."
            );
        } finally {
            setApplyingCoupon(false);
        }
    };

    const removeCoupon = () => {
        setAppliedOffer(null);
        setCouponCode("");
        setCouponError("");
        setCouponMessage("");
    };

    const handlePlaceOrder = async () => {
        setError("");

        const requiredFields: (keyof IAddress)[] = [
            "fullName",
            "phoneNumber",
            "address",
            "city",
            "state",
            "postalCode",
            "country",
        ];

        const missingField = requiredFields.some(
            (field) => !address[field].trim()
        );

        if (missingField) {
            setError("Please complete all required delivery details.");
            return;
        }

        if (!/^[0-9]{6}$/.test(address.postalCode.trim())) {
            setError("Please enter a valid 6-digit postal code.");
            return;
        }

        if (cart.items.length === 0) {
            setError("Your cart is empty.");
            return;
        }

        try {
            setPlacingOrder(true);

            await axios.post(
                `${API_URL}/users/add-address`,
                address,
                { withCredentials: true }
            );

            const response = await axios.post(
                `${API_URL}/orders/place`,
                {
                    couponCode: appliedOffer?.code ?? "",
                },
                { withCredentials: true }
            );

            const order = response.data?.data;

            if (!order?._id) {
                throw new Error(
                    "Order was placed, but its details could not be retrieved."
                );
            }

            setSuccessOrderId(order._id);

            setCart(emptyCart);
            setAppliedOffer(null);

            window.dispatchEvent(new Event("cart-updated"));
        } catch (err) {
            if (
                axios.isAxiosError(err) &&
                err.response?.status === 401
            ) {
                navigate("/login", { replace: true });
                return;
            }

            setError(
                axios.isAxiosError(err)
                    ? err.response?.data?.message ??
                          "Unable to place your order."
                    : err instanceof Error
                      ? err.message
                      : "Something went wrong."
            );
        } finally {
            setPlacingOrder(false);
        }
    };

    const totalSavings = useMemo(
        () =>
            cart.items.reduce(
                (total, item) =>
                    total +
                    Math.max(
                        0,
                        item.originalPrice - item.price
                    ) *
                        item.quantity,
                0
            ),
        [cart.items]
    );

    if (loading) {
        return (
            <main className="min-h-screen bg-[#fafaf8] px-5 py-16">
                <div className="mx-auto max-w-7xl animate-pulse">
                    <div className="mb-10 h-10 w-64 bg-gray-200" />
                    <div className="grid gap-10 lg:grid-cols-[1fr_390px]">
                        <div className="h-[650px] bg-gray-200" />
                        <div className="h-[450px] bg-gray-200" />
                    </div>
                </div>
            </main>
        );
    }

    if (successOrderId) {
        return (
            <main className="flex min-h-screen items-center justify-center bg-[#fafaf8] px-5 py-16 text-[#171714]">
                <div className="w-full max-w-xl border border-black/10 bg-white px-6 py-14 text-center sm:px-12">
                    <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[#f0f0ec]">
                        <FiCheckCircle
                            size={38}
                            strokeWidth={1.3}
                        />
                    </div>

                    <p className="mt-8 text-[10px] font-bold uppercase tracking-[3px] text-gray-400">
                        A7 FASHION / ORDER PLACED
                    </p>

                    <h1 className="mt-4 text-4xl font-semibold tracking-[-2px]">
                        It's yours.
                    </h1>

                    <p className="mx-auto mt-4 max-w-sm text-sm leading-7 text-gray-500">
                        Your order has been placed successfully.
                        Our team will review it and contact you for
                        confirmation.
                    </p>

                    <div className="mt-9 border border-black/10 bg-[#fafaf8] p-5">
                        <p className="text-[10px] font-bold uppercase tracking-[1.5px] text-gray-400">
                            Order ID
                        </p>

                        <p className="mt-2 break-all text-sm font-semibold">
                            {successOrderId}
                        </p>
                    </div>

                    <div className="mt-5 flex items-center justify-center gap-2 text-xs text-gray-500">
                        <FiPackage size={15} />
                        Payment method: Cash on Delivery
                    </div>

                    <Link
                        to="/orders"
                        className="mt-9 flex w-full items-center justify-center gap-3 bg-[#171714] px-6 py-4 text-xs font-bold text-white transition hover:bg-gray-700"
                    >
                        View my orders
                        <FiArrowRight size={16} />
                    </Link>

                    <Link
                        to="/shop"
                        className="mt-5 inline-block text-xs font-semibold text-gray-500 transition hover:text-black"
                    >
                        Continue shopping
                    </Link>
                </div>
            </main>
        );
    }

    if (cart.items.length === 0) {
        return (
            <main className="flex min-h-[70vh] flex-col items-center justify-center bg-[#fafaf8] px-5 text-center">
                <FiPackage size={42} strokeWidth={1.2} />

                <h1 className="mt-6 text-3xl font-semibold tracking-[-1px]">
                    Nothing to checkout.
                </h1>

                <p className="mt-3 text-sm text-gray-500">
                    Add some products to your bag before continuing.
                </p>

                <Link
                    to="/shop"
                    className="mt-8 bg-[#171714] px-7 py-4 text-xs font-bold text-white"
                >
                    Explore collection
                </Link>
            </main>
        );
    }

    return (
        <main className="min-h-screen bg-[#fafaf8] text-[#171714]">
            <div className="mx-auto max-w-7xl px-5 pb-20 pt-10 sm:px-8 sm:pt-14 lg:px-12">
                <div className="mb-10 border-b border-black/10 pb-8">
                    <Link
                        to="/cart"
                        className="mb-7 inline-flex items-center gap-2 text-xs font-semibold text-gray-500 transition hover:text-black"
                    >
                        <FiArrowLeft size={15} />
                        Back to bag
                    </Link>

                    <p className="mb-3 text-[10px] font-semibold uppercase tracking-[2.5px] text-gray-400">
                        A7 FASHION / SECURE CHECKOUT
                    </p>

                    <h1 className="text-4xl font-semibold tracking-[-2px] sm:text-5xl">
                        Checkout<span className="text-gray-300">.</span>
                    </h1>

                    <p className="mt-3 text-sm text-gray-500">
                        Complete your details to place your order.
                    </p>
                </div>

                {error && (
                    <div className="mb-7 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                        {error}
                    </div>
                )}

                <div className="grid items-start gap-12 lg:grid-cols-[1fr_390px] xl:gap-16">
                    <div className="space-y-10">
                        <section>
                            <div className="mb-6 flex items-center gap-3">
                                <div className="flex h-9 w-9 items-center justify-center bg-[#171714] text-white">
                                    <FiMapPin size={16} />
                                </div>

                                <div>
                                    <h2 className="text-lg font-semibold">
                                        Delivery information
                                    </h2>
                                    <p className="mt-1 text-xs text-gray-400">
                                        Where should we deliver your order?
                                    </p>
                                </div>
                            </div>

                            <div className="grid gap-5 sm:grid-cols-2">
                                <label className="sm:col-span-2">
                                    <span className="mb-2 block text-xs font-semibold">
                                        Full name *
                                    </span>

                                    <input
                                        className={inputClass}
                                        placeholder="Enter your full name"
                                        value={address.fullName}
                                        onChange={(event) =>
                                            updateAddress(
                                                "fullName",
                                                event.target.value
                                            )
                                        }
                                    />
                                </label>

                                <label>
                                    <span className="mb-2 block text-xs font-semibold">
                                        Phone number *
                                    </span>

                                    <input
                                        className={inputClass}
                                        type="tel"
                                        placeholder="Enter phone number"
                                        value={address.phoneNumber}
                                        onChange={(event) =>
                                            updateAddress(
                                                "phoneNumber",
                                                event.target.value
                                            )
                                        }
                                    />
                                </label>

                                <label>
                                    <span className="mb-2 block text-xs font-semibold">
                                        Postal code *
                                    </span>

                                    <input
                                        className={inputClass}
                                        inputMode="numeric"
                                        maxLength={6}
                                        placeholder="6-digit PIN code"
                                        value={address.postalCode}
                                        onChange={(event) =>
                                            updateAddress(
                                                "postalCode",
                                                event.target.value.replace(
                                                    /\D/g,
                                                    ""
                                                )
                                            )
                                        }
                                    />
                                </label>

                                <label className="sm:col-span-2">
                                    <span className="mb-2 block text-xs font-semibold">
                                        Street address *
                                    </span>

                                    <input
                                        className={inputClass}
                                        placeholder="House number, street, area"
                                        value={address.address}
                                        onChange={(event) =>
                                            updateAddress(
                                                "address",
                                                event.target.value
                                            )
                                        }
                                    />
                                </label>

                                <label className="sm:col-span-2">
                                    <span className="mb-2 block text-xs font-semibold">
                                        Apartment, suite, etc.
                                    </span>

                                    <input
                                        className={inputClass}
                                        placeholder="Apartment, floor, building (optional)"
                                        value={address.addressLine2}
                                        onChange={(event) =>
                                            updateAddress(
                                                "addressLine2",
                                                event.target.value
                                            )
                                        }
                                    />
                                </label>

                                <label className="sm:col-span-2">
                                    <span className="mb-2 block text-xs font-semibold">
                                        Landmark
                                    </span>

                                    <input
                                        className={inputClass}
                                        placeholder="Nearby landmark (optional)"
                                        value={address.landmark}
                                        onChange={(event) =>
                                            updateAddress(
                                                "landmark",
                                                event.target.value
                                            )
                                        }
                                    />
                                </label>

                                <label>
                                    <span className="mb-2 block text-xs font-semibold">
                                        City *
                                    </span>

                                    <input
                                        className={inputClass}
                                        placeholder="City"
                                        value={address.city}
                                        onChange={(event) =>
                                            updateAddress(
                                                "city",
                                                event.target.value
                                            )
                                        }
                                    />
                                </label>

                                <label>
                                    <span className="mb-2 block text-xs font-semibold">
                                        State *
                                    </span>

                                    <input
                                        className={inputClass}
                                        placeholder="State"
                                        value={address.state}
                                        onChange={(event) =>
                                            updateAddress(
                                                "state",
                                                event.target.value
                                            )
                                        }
                                    />
                                </label>

                                <label className="sm:col-span-2">
                                    <span className="mb-2 block text-xs font-semibold">
                                        Country *
                                    </span>

                                    <input
                                        className={inputClass}
                                        value={address.country}
                                        onChange={(event) =>
                                            updateAddress(
                                                "country",
                                                event.target.value
                                            )
                                        }
                                    />
                                </label>
                            </div>
                        </section>

                        <section className="border-t border-black/10 pt-9">
                            <div className="mb-6 flex items-center gap-3">
                                <div className="flex h-9 w-9 items-center justify-center bg-[#171714] text-white">
                                    <FiTag size={16} />
                                </div>

                                <div>
                                    <h2 className="text-lg font-semibold">
                                        Offers and discounts
                                    </h2>
                                    <p className="mt-1 text-xs text-gray-400">
                                        Have a code? Apply it here.
                                    </p>
                                </div>
                            </div>

                            <div className="flex flex-col gap-3 sm:flex-row">
                                <input
                                    className={`${inputClass} uppercase`}
                                    placeholder="Enter offer code"
                                    value={couponCode}
                                    disabled={!!appliedOffer}
                                    onChange={(event) => {
                                        setCouponCode(
                                            event.target.value.toUpperCase()
                                        );
                                        setCouponError("");
                                        setCouponMessage("");
                                    }}
                                />

                                {appliedOffer ? (
                                    <button
                                        onClick={removeCoupon}
                                        className="border border-black/10 px-7 py-3 text-xs font-bold transition hover:bg-gray-100"
                                    >
                                        Remove
                                    </button>
                                ) : (
                                    <button
                                        onClick={() => void applyCoupon()}
                                        disabled={applyingCoupon}
                                        className="bg-[#171714] px-8 py-3 text-xs font-bold text-white transition hover:bg-gray-700 disabled:opacity-50"
                                    >
                                        {applyingCoupon
                                            ? "Applying..."
                                            : "Apply"}
                                    </button>
                                )}
                            </div>

                            {couponError && (
                                <p className="mt-3 text-xs text-red-600">
                                    {couponError}
                                </p>
                            )}

                            {couponMessage && (
                                <p className="mt-3 flex items-center gap-2 text-xs text-emerald-700">
                                    <FiCheck size={14} />
                                    {couponMessage}
                                </p>
                            )}

                            {appliedOffer && (
                                <div className="mt-4 flex items-center justify-between border border-emerald-200 bg-emerald-50 p-4">
                                    <div>
                                        <p className="text-xs font-bold text-emerald-800">
                                            {appliedOffer.code} applied
                                        </p>
                                        <p className="mt-1 text-[11px] text-emerald-700">
                                            {appliedOffer.title}
                                        </p>
                                    </div>

                                    <p className="text-sm font-bold text-emerald-800">
                                        -{formatPrice(discount)}
                                    </p>
                                </div>
                            )}

                            {offers.length > 0 && (
                                <div className="mt-7">
                                    <p className="mb-3 text-[10px] font-bold uppercase tracking-[1.5px] text-gray-400">
                                        Available offers
                                    </p>

                                    <div className="space-y-3">
                                        {offers.map((offer) => (
                                            <button
                                                key={offer._id}
                                                onClick={() => {
                                                    setCouponCode(offer.code);
                                                    void applyCoupon(offer.code);
                                                }}
                                                disabled={
                                                    applyingCoupon ||
                                                    !!appliedOffer
                                                }
                                                className="flex w-full items-center justify-between gap-4 border border-black/10 bg-white p-4 text-left transition hover:border-black/40 disabled:opacity-50"
                                            >
                                                <div>
                                                    <p className="text-xs font-bold">
                                                        {offer.title}
                                                    </p>

                                                    <p className="mt-1 text-[11px] text-gray-500">
                                                        {offer.description}
                                                    </p>

                                                    <p className="mt-2 text-[10px] font-bold uppercase tracking-wider text-gray-400">
                                                        Code: {offer.code}
                                                    </p>
                                                </div>

                                                <FiArrowRight
                                                    size={16}
                                                    className="shrink-0"
                                                />
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </section>

                        <section className="border-t border-black/10 pt-9">
                            <div className="mb-6 flex items-center gap-3">
                                <div className="flex h-9 w-9 items-center justify-center bg-[#171714] text-white">
                                    <FiPackage size={16} />
                                </div>

                                <div>
                                    <h2 className="text-lg font-semibold">
                                        Payment method
                                    </h2>
                                    <p className="mt-1 text-xs text-gray-400">
                                        Select how you want to pay.
                                    </p>
                                </div>
                            </div>

                            <div className="border border-black bg-white p-5">
                                <div className="flex items-start gap-4">
                                    <div className="mt-1 flex h-4 w-4 items-center justify-center rounded-full border border-black">
                                        <div className="h-2 w-2 rounded-full bg-black" />
                                    </div>

                                    <div className="flex-1">
                                        <div className="flex flex-wrap items-center justify-between gap-3">
                                            <p className="text-sm font-bold">
                                                Cash on Delivery
                                            </p>

                                            <span className="bg-[#f0f0ec] px-2 py-1 text-[9px] font-bold uppercase tracking-wider">
                                                Available
                                            </span>
                                        </div>

                                        <p className="mt-2 text-xs leading-5 text-gray-500">
                                            Pay for your order when it
                                            arrives at your doorstep.
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <p className="mt-4 flex items-center gap-2 text-[10px] text-gray-400">
                                <FiShield size={14} />
                                Your order is protected by secure checkout.
                            </p>
                        </section>
                    </div>

                    <aside className="border border-black/10 bg-white p-6 sm:p-8 lg:sticky lg:top-28">
                        <p className="text-[10px] font-bold uppercase tracking-[2px] text-gray-400">
                            Your order
                        </p>

                        <h2 className="mt-2 text-xl font-semibold tracking-[-0.5px]">
                            Order summary.
                        </h2>

                        <div className="mt-7 space-y-5 border-b border-black/10 pb-7">
                            {cart.items.map((item) => (
                                <div
                                    key={`${item.productId}:${item.size}`}
                                    className="flex gap-4"
                                >
                                    <div className="relative h-20 w-16 shrink-0 bg-[#f0f0ec]">
                                        {item.images?.[0]?.url && (
                                            <img
                                                src={item.images[0].url}
                                                alt={item.name}
                                                className="h-full w-full object-cover"
                                            />
                                        )}

                                        <span className="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#171714] px-1 text-[9px] font-bold text-white">
                                            {item.quantity}
                                        </span>
                                    </div>

                                    <div className="min-w-0 flex-1">
                                        <p className="text-xs font-semibold leading-5">
                                            {item.name}
                                        </p>

                                        <p className="mt-1 text-[10px] text-gray-400">
                                            Size: {item.size}
                                        </p>

                                        <p className="mt-2 text-xs font-bold">
                                            {formatPrice(item.itemTotal)}
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div className="space-y-4 border-b border-black/10 py-6">
                            <div className="flex justify-between text-xs">
                                <span className="text-gray-500">
                                    Subtotal ({cart.totalItems} items)
                                </span>

                                <span className="font-semibold">
                                    {formatPrice(subtotal)}
                                </span>
                            </div>

                            <div className="flex justify-between text-xs">
                                <span className="text-gray-500">
                                    Shipping
                                </span>

                                <span className="font-semibold text-emerald-700">
                                    {shippingFee === 0
                                        ? "FREE"
                                        : formatPrice(shippingFee)}
                                </span>
                            </div>

                            {totalSavings > 0 && (
                                <div className="flex justify-between text-xs">
                                    <span className="text-gray-500">
                                        Product savings
                                    </span>

                                    <span className="font-semibold text-emerald-700">
                                        -{formatPrice(totalSavings)}
                                    </span>
                                </div>
                            )}

                            {discount > 0 && (
                                <div className="flex justify-between text-xs">
                                    <span className="text-gray-500">
                                        Coupon discount
                                    </span>

                                    <span className="font-semibold text-emerald-700">
                                        -{formatPrice(discount)}
                                    </span>
                                </div>
                            )}
                        </div>

                        <div className="flex items-center justify-between py-6">
                            <span className="text-sm font-semibold">
                                Total
                            </span>

                            <span className="text-2xl font-bold tracking-[-1px]">
                                {formatPrice(totalAmount)}
                            </span>
                        </div>

                        <button
                            onClick={() => void handlePlaceOrder()}
                            disabled={placingOrder || cart.items.length === 0}
                            className="flex w-full items-center justify-center gap-3 bg-[#171714] px-5 py-4 text-xs font-bold text-white transition hover:bg-gray-700 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {placingOrder
                                ? "Placing your order..."
                                : "Place order"}

                            {!placingOrder && <FiArrowRight size={16} />}
                        </button>

                        <p className="mt-4 text-center text-[10px] leading-5 text-gray-400">
                            By placing your order, you agree to our
                            terms and conditions.
                        </p>

                        <div className="mt-8 space-y-4 border-t border-black/10 pt-6">
                            <div className="flex items-center gap-3 text-[10px] text-gray-500">
                                <FiLock size={15} />
                                Secure checkout
                            </div>

                            <div className="flex items-center gap-3 text-[10px] text-gray-500">
                                <FiTruck size={15} />
                                Reliable delivery
                            </div>

                            <div className="flex items-center gap-3 text-[10px] text-gray-500">
                                <FiShield size={15} />
                                Customer protection
                            </div>
                        </div>
                    </aside>
                </div>
            </div>
        </main>
    );
}