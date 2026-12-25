import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import {
    FiArrowLeft,
    FiArrowRight,
    FiCheck,
    FiCheckCircle,
    FiCreditCard,
    FiLock,
    FiMapPin,
    FiPackage,
    FiShield,
    FiTag,
    FiTruck,
} from "react-icons/fi";

const API_URL = (import.meta.env.VITE_PUBLIC_BACKEND ?? "").replace(/\/+$/, "");

type PaymentMethod = "COD" | "ONLINE";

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

interface IOrder {
    _id: string;
    paymentMethod: PaymentMethod | "WALLET";
    paymentStatus: string;
    totalAmount: number;
    codAdvanceAmount: number;
    codRemainingAmount: number;
    walletMoneyUsed: number;
    orderStatus: string;
}

interface IPaymentDetails {
    key: string;
    razorpayOrderId: string;
    amount: number;
    currency: string;
}

interface IRazorpayResponse {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
}

interface IRazorpayOptions {
    key: string;
    amount: number;
    currency: string;
    name: string;
    description: string;
    order_id: string;
    prefill: { name: string; contact: string };
    theme: { color: string };
    modal: { ondismiss: () => void };
    handler: (response: IRazorpayResponse) => void;
}

interface IRazorpayInstance {
    open: () => void;
    on: (
        event: string,
        callback: (response: {
            error?: { description?: string; reason?: string };
        }) => void
    ) => void;
}

declare global {
    interface Window {
        Razorpay?: new (options: IRazorpayOptions) => IRazorpayInstance;
    }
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

const formatPrice = (price: number) =>
    new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0,
    }).format(price);

const loadRazorpayScript = (): Promise<boolean> =>
    new Promise((resolve) => {
        if (window.Razorpay) {
            resolve(true);
            return;
        }

        const existing = document.querySelector<HTMLScriptElement>(
            'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
        );

        if (existing) {
            existing.addEventListener(
                "load",
                () => resolve(!!window.Razorpay),
                { once: true }
            );

            existing.addEventListener(
                "error",
                () => resolve(false),
                { once: true }
            );

            return;
        }

        const script = document.createElement("script");
        script.src = "https://checkout.razorpay.com/v1/checkout.js";
        script.async = true;
        script.onload = () => resolve(!!window.Razorpay);
        script.onerror = () => resolve(false);

        document.body.appendChild(script);
    });

export default function Checkout() {
    const navigate = useNavigate();

    const [cart, setCart] = useState<ICart>(emptyCart);
    const [address, setAddress] = useState<IAddress>(emptyAddress);
    const [offers, setOffers] = useState<IOffer[]>([]);
    const [couponCode, setCouponCode] = useState("");
    const [appliedOffer, setAppliedOffer] =
        useState<IAppliedOffer | null>(null);

    const [walletBalance, setWalletBalance] = useState(0);
    const [useWallet, setUseWallet] = useState(false);
    const [paymentMethod, setPaymentMethod] =
        useState<PaymentMethod>("ONLINE");

    const [loading, setLoading] = useState(true);
    const [applyingCoupon, setApplyingCoupon] = useState(false);
    const [placingOrder, setPlacingOrder] = useState(false);

    const [error, setError] = useState("");
    const [couponMessage, setCouponMessage] = useState("");
    const [couponError, setCouponError] = useState("");

    const [fieldErrors, setFieldErrors] = useState<
        Partial<Record<keyof IAddress, string>>
    >({});

    const [successOrder, setSuccessOrder] = useState<IOrder | null>(null);

    const subtotal = cart.subtotal;

    const shippingFee = appliedOffer?.shippingFee ?? 0;
    const discount = appliedOffer?.discount ?? 0;

    const totalAmount =
        appliedOffer?.totalAmount ??
        Math.max(0, subtotal + shippingFee - discount);

    const eligibleWalletAmount =
        walletBalance < 100
            ? walletBalance
            : walletBalance * 0.5;

    const walletUsageLimit =
        paymentMethod === "COD"
            ? Math.max(0, totalAmount - Math.min(70, totalAmount))
            : totalAmount;

    const walletMoneyUsed = useWallet
        ? Math.min(eligibleWalletAmount, walletUsageLimit)
        : 0;

    const totalPayable = Math.max(
        0,
        totalAmount - walletMoneyUsed
    );

    const amountPayableNow =
        paymentMethod === "COD"
            ? Math.min(70, totalAmount)
            : totalPayable;

    const codRemainingAmount =
        paymentMethod === "COD"
            ? Math.max(0, totalPayable - amountPayableNow)
            : 0;

    const totalSavings = useMemo(
        () =>
            cart.items.reduce(
                (total, item) =>
                    total +
                    Math.max(0, item.originalPrice - item.price) *
                        item.quantity,
                0
            ),
        [cart.items]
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

                setWalletBalance(
                    Number(userData.walletBalance ?? 0)
                );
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

        setFieldErrors((previous) => ({
            ...previous,
            [field]: undefined,
        }));
    };

    const validateAddress = () => {
        const required: (keyof IAddress)[] = [
            "fullName",
            "phoneNumber",
            "address",
            "city",
            "state",
            "postalCode",
            "country",
        ];

        const nextErrors: Partial<
            Record<keyof IAddress, string>
        > = {};

        required.forEach((field) => {
            if (!address[field].trim()) {
                nextErrors[field] = "This field is required.";
            }
        });

        if (
            address.postalCode.trim() &&
            !/^[0-9]{6}$/.test(address.postalCode.trim())
        ) {
            nextErrors.postalCode =
                "Enter a valid 6-digit PIN code.";
        }

        if (
            address.phoneNumber.trim() &&
            !/^[6-9]\d{9}$/.test(
                address.phoneNumber.replace(/\D/g, "").slice(-10)
            )
        ) {
            nextErrors.phoneNumber =
                "Enter a valid 10-digit phone number.";
        }

        setFieldErrors(nextErrors);

        const firstInvalid = Object.keys(nextErrors)[0] as
            | keyof IAddress
            | undefined;

        if (firstInvalid) {
            document
                .getElementById(`checkout-${firstInvalid}`)
                ?.scrollIntoView({
                    behavior: "smooth",
                    block: "center",
                });

            document
                .getElementById(`checkout-${firstInvalid}`)
                ?.focus();

            return false;
        }

        return true;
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

    const finishOrder = (order: IOrder) => {
        setSuccessOrder(order);
        setCart(emptyCart);
        setAppliedOffer(null);

        setWalletBalance((previous) =>
            Math.max(
                0,
                previous - Number(order.walletMoneyUsed ?? 0)
            )
        );

        window.dispatchEvent(new Event("cart-updated"));
    };

    const verifyPayment = async (
        razorpayResponse: IRazorpayResponse
    ) => {
        try {
            const response = await axios.post(
                `${API_URL}/orders/verify-payment`,
                razorpayResponse,
                { withCredentials: true }
            );

            const order = response.data?.data as IOrder;

            if (!order?._id) {
                throw new Error(
                    "Payment was received, but order verification failed."
                );
            }

            finishOrder(order);
        } catch (err) {
            setError(
                axios.isAxiosError(err)
                    ? err.response?.data?.message ??
                          "Payment verification failed. If money was deducted, contact support."
                    : err instanceof Error
                      ? err.message
                      : "Payment verification failed."
            );
        } finally {
            setPlacingOrder(false);
        }
    };

    const handlePlaceOrder = async () => {
        setError("");

        if (!validateAddress()) {
            setError(
                "Please complete the highlighted delivery fields."
            );
            return;
        }

        if (cart.items.length === 0) {
            setError("Your cart is empty.");
            return;
        }

        if (useWallet && walletMoneyUsed <= 0) {
            setError(
                "There is no wallet amount available to apply."
            );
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
                    paymentMethod,
                    useWallet,
                },
                { withCredentials: true }
            );

            const data = response.data?.data;
            const order = data?.order as IOrder | undefined;
            const payment = data?.payment as
                | IPaymentDetails
                | undefined;

            const paymentRequired =
                data?.paymentRequired !== false;

            if (!order?._id) {
                throw new Error(
                    "The server did not return a valid order."
                );
            }

            if (!paymentRequired) {
                finishOrder(order);
                setPlacingOrder(false);
                return;
            }

            const scriptLoaded = await loadRazorpayScript();

            if (!scriptLoaded) {
                throw new Error(
                    "Unable to load Razorpay Checkout. Please try again."
                );
            }

            if (
                !payment?.key ||
                !payment?.razorpayOrderId ||
                !Number.isFinite(payment.amount) ||
                payment.amount <= 0
            ) {
                throw new Error(
                    "The server did not return valid Razorpay payment details."
                );
            }

            if (!window.Razorpay) {
                throw new Error(
                    "Razorpay Checkout is not available."
                );
            }

            const options: IRazorpayOptions = {
                key: payment.key,
                amount: Math.round(payment.amount * 100),
                currency: payment.currency,
                name: "A7 FASHION",
                description:
                    paymentMethod === "COD"
                        ? "COD advance payment"
                        : "Online order payment",
                order_id: payment.razorpayOrderId,
                prefill: {
                    name: address.fullName,
                    contact: address.phoneNumber,
                },
                theme: {
                    color: "#171714",
                },
                modal: {
                    ondismiss: () => {
                        setPlacingOrder(false);
                        setError(
                            "Payment window closed. Your order may remain pending until the backend checkout-expiry process handles it."
                        );
                    },
                },
                handler: (razorpayResponse) => {
                    void verifyPayment(razorpayResponse);
                },
            };

            const razorpay = new window.Razorpay(options);

            razorpay.on("payment.failed", (paymentResponse) => {
                setPlacingOrder(false);

                setError(
                    paymentResponse.error?.description ??
                        "Payment failed. Please try again."
                );
            });

            razorpay.open();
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

            setPlacingOrder(false);
        }
    };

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

    if (successOrder) {
        const isCOD = successOrder.paymentMethod === "COD";

        return (
            <main className="flex min-h-screen items-center justify-center bg-[#fafaf8] px-5 py-16 text-[#171714]">
                <div className="w-full max-w-xl border border-black/10 bg-white px-6 py-14 text-center sm:px-12">
                    <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[#f0f0ec]">
                        <FiCheckCircle size={38} strokeWidth={1.3} />
                    </div>

                    <p className="mt-8 text-[10px] font-bold uppercase tracking-[3px] text-gray-400">
                        A7 FASHION / ORDER PLACED
                    </p>

                    <h1 className="mt-4 text-4xl font-semibold tracking-[-2px]">
                        It's yours.
                    </h1>

                    <p className="mx-auto mt-4 max-w-sm text-sm leading-7 text-gray-500">
                        Your order has been placed successfully.
                    </p>

                    <div className="mt-9 border border-black/10 bg-[#fafaf8] p-5">
                        <p className="text-[10px] font-bold uppercase tracking-[1.5px] text-gray-400">
                            Order ID
                        </p>

                        <p className="mt-2 break-all text-sm font-semibold">
                            {successOrder._id}
                        </p>
                    </div>

                    <div className="mt-5 space-y-3 text-xs text-gray-500">
                        <p>
                            Payment method:{" "}
                            <strong className="text-[#171714]">
                                {isCOD
                                    ? "Cash on Delivery"
                                    : successOrder.paymentMethod}
                            </strong>
                        </p>

                        <p>
                            Payment status:{" "}
                            <strong className="text-[#171714]">
                                {successOrder.paymentStatus}
                            </strong>
                        </p>

                        <p>
                            Wallet used:{" "}
                            <strong className="text-[#171714]">
                                {formatPrice(
                                    successOrder.walletMoneyUsed ?? 0
                                )}
                            </strong>
                        </p>

                        {isCOD && (
                            <>
                                <p>
                                    Advance paid:{" "}
                                    <strong className="text-[#171714]">
                                        {formatPrice(
                                            successOrder.codAdvanceAmount
                                        )}
                                    </strong>
                                </p>

                                <p>
                                    Remaining on delivery:{" "}
                                    <strong className="text-[#171714]">
                                        {formatPrice(
                                            successOrder.codRemainingAmount
                                        )}
                                    </strong>
                                </p>
                            </>
                        )}
                    </div>

                    <Link
                        to="/orders"
                        className="mt-9 flex w-full items-center justify-center gap-3 bg-[#171714] px-6 py-4 text-xs font-bold text-white transition hover:bg-gray-700"
                    >
                        View my orders <FiArrowRight size={16} />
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

    const addressFields: {
        field: keyof IAddress;
        label: string;
        placeholder: string;
        wide?: boolean;
    }[] = [
        {
            field: "fullName",
            label: "Full name *",
            placeholder: "Enter your full name",
            wide: true,
        },
        {
            field: "phoneNumber",
            label: "Phone number *",
            placeholder: "10-digit phone number",
        },
        {
            field: "postalCode",
            label: "Postal code *",
            placeholder: "6-digit PIN code",
        },
        {
            field: "address",
            label: "Street address *",
            placeholder: "House number, street, area",
            wide: true,
        },
        {
            field: "addressLine2",
            label: "Apartment, suite, etc.",
            placeholder: "Apartment, floor, building (optional)",
            wide: true,
        },
        {
            field: "landmark",
            label: "Landmark",
            placeholder: "Nearby landmark (optional)",
            wide: true,
        },
        {
            field: "city",
            label: "City *",
            placeholder: "City",
        },
        {
            field: "state",
            label: "State *",
            placeholder: "State",
        },
        {
            field: "country",
            label: "Country *",
            placeholder: "Country",
            wide: true,
        },
    ];

    return (
        <main className="min-h-screen bg-[#fafaf8] text-[#171714]">
            <div className="mx-auto max-w-7xl px-5 pb-20 pt-10 sm:px-8 sm:pt-14">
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
                                {addressFields.map(
                                    ({ field, label, placeholder, wide }) => (
                                        <label
                                            key={field}
                                            className={
                                                wide ? "sm:col-span-2" : ""
                                            }
                                            htmlFor={`checkout-${field}`}
                                        >
                                            <span className="mb-2 block text-xs font-semibold">
                                                {label}
                                            </span>

                                            <input
                                                id={`checkout-${field}`}
                                                className={`${inputClass} ${
                                                    fieldErrors[field]
                                                        ? "border-red-500 focus:border-red-500"
                                                        : ""
                                                }`}
                                                placeholder={placeholder}
                                                value={address[field]}
                                                maxLength={
                                                    field === "postalCode"
                                                        ? 6
                                                        : undefined
                                                }
                                                inputMode={
                                                    field === "postalCode" ||
                                                    field === "phoneNumber"
                                                        ? "numeric"
                                                        : undefined
                                                }
                                                aria-invalid={
                                                    !!fieldErrors[field]
                                                }
                                                onChange={(event) =>
                                                    updateAddress(
                                                        field,
                                                        field === "postalCode"
                                                            ? event.target.value.replace(
                                                                  /\D/g,
                                                                  ""
                                                              )
                                                            : event.target.value
                                                    )
                                                }
                                            />

                                            {fieldErrors[field] && (
                                                <span className="mt-1.5 block text-xs text-red-600">
                                                    {fieldErrors[field]}
                                                </span>
                                            )}
                                        </label>
                                    )
                                )}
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
                                    <FiCreditCard size={16} />
                                </div>

                                <div>
                                    <h2 className="text-lg font-semibold">
                                        Wallet balance
                                    </h2>

                                    <p className="mt-1 text-xs text-gray-400">
                                        Use your available wallet money at checkout.
                                    </p>
                                </div>
                            </div>

                            <div className="border border-black/10 bg-white p-5">
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <div>
                                        <p className="text-xs text-gray-500">
                                            Available balance
                                        </p>

                                        <p className="mt-1 text-2xl font-bold">
                                            {formatPrice(walletBalance)}
                                        </p>
                                    </div>

                                    <span className="bg-[#f0f0ec] px-3 py-2 text-[10px] font-bold uppercase tracking-wider">
                                        A7 Wallet
                                    </span>
                                </div>

                                <label className="mt-5 flex cursor-pointer items-start gap-3 border-t border-black/10 pt-5">
                                    <input
                                        type="checkbox"
                                        checked={useWallet}
                                        disabled={
                                            walletBalance <= 0 ||
                                            placingOrder
                                        }
                                        onChange={(event) =>
                                            setUseWallet(
                                                event.target.checked
                                            )
                                        }
                                        className="mt-0.5 h-4 w-4 accent-black"
                                    />

                                    <span>
                                        <span className="block text-sm font-semibold">
                                            Use wallet balance
                                        </span>

                                        <span className="mt-1 block text-xs leading-5 text-gray-500">
                                            {walletBalance > 0
                                                ? walletBalance < 100
                                                    ? "You can use up to 100% of your wallet balance."
                                                    : "You can use up to 50% of your wallet balance."
                                                : "Your wallet currently has no available balance."}
                                        </span>
                                    </span>
                                </label>

                                {useWallet && walletMoneyUsed > 0 && (
                                    <div className="mt-4 flex items-center justify-between bg-[#fafaf8] p-4">
                                        <span className="text-xs text-gray-500">
                                            Wallet amount applied
                                        </span>

                                        <strong className="text-sm text-emerald-700">
                                            -{formatPrice(walletMoneyUsed)}
                                        </strong>
                                    </div>
                                )}
                            </div>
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

                            <div className="space-y-3">
                                {(["ONLINE", "COD"] as PaymentMethod[]).map(
                                    (method) => (
                                        <button
                                            key={method}
                                            type="button"
                                            onClick={() =>
                                                setPaymentMethod(method)
                                            }
                                            className={`w-full border bg-white p-5 text-left transition ${
                                                paymentMethod === method
                                                    ? "border-black"
                                                    : "border-black/10 hover:border-black/40"
                                            }`}
                                        >
                                            <div className="flex items-start gap-4">
                                                <div className="mt-1 flex h-4 w-4 items-center justify-center rounded-full border border-black">
                                                    {paymentMethod ===
                                                        method && (
                                                        <div className="h-2 w-2 rounded-full bg-black" />
                                                    )}
                                                </div>

                                                <div className="flex-1">
                                                    <div className="flex flex-wrap items-center justify-between gap-3">
                                                        <p className="text-sm font-bold">
                                                            {method === "COD"
                                                                ? "Cash on Delivery"
                                                                : "Pay Online"}
                                                        </p>

                                                        <span className="bg-[#f0f0ec] px-2 py-1 text-[9px] font-bold uppercase tracking-wider">
                                                            {method === "COD"
                                                                ? "₹70 advance"
                                                                : "Full payment"}
                                                        </span>
                                                    </div>

                                                    <p className="mt-2 text-xs leading-5 text-gray-500">
                                                        {method === "COD"
                                                            ? "Pay ₹70 online now to confirm your order and the remaining amount when it arrives."
                                                            : "Pay your remaining order amount securely using Razorpay."}
                                                    </p>
                                                </div>
                                            </div>
                                        </button>
                                    )
                                )}
                            </div>

                            <p className="mt-4 flex items-center gap-2 text-[10px] text-gray-400">
                                <FiShield size={14} />
                                Payments are processed securely by Razorpay.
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

                        {totalSavings > 0 && (
                            <div className="mt-5 flex items-center justify-between border border-emerald-100 bg-emerald-50/70 px-4 py-3">
                                <span className="text-xs font-medium text-emerald-800">
                                    Product savings
                                </span>

                                <span className="text-sm font-bold text-emerald-800">
                                    {formatPrice(totalSavings)}
                                </span>
                            </div>
                        )}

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

                            {walletMoneyUsed > 0 && (
                                <div className="flex justify-between text-xs">
                                    <span className="text-gray-500">
                                        Wallet applied
                                    </span>

                                    <span className="font-semibold text-emerald-700">
                                        -{formatPrice(walletMoneyUsed)}
                                    </span>
                                </div>
                            )}
                        </div>

                        <div className="py-6">
                            <p className="text-[10px] font-bold uppercase tracking-[1.5px] text-gray-400">
                                Total payable
                            </p>

                            <div className="mt-2 flex items-end justify-between gap-3">
                                <p className="text-xs text-gray-500">
                                    After discounts and wallet
                                </p>

                                <span className="text-3xl font-bold tracking-[-1.5px]">
                                    {formatPrice(totalPayable)}
                                </span>
                            </div>
                        </div>

                        {paymentMethod === "COD" ? (
                            <div className="mb-5 overflow-hidden border border-black/10 bg-[#fafaf8]">
                                <div className="border-b border-black/10 px-4 py-4">
                                    <p className="text-[10px] font-bold uppercase tracking-[1.5px] text-gray-400">
                                        Cash on delivery
                                    </p>

                                    <p className="mt-1 text-sm font-semibold">
                                        Payment breakdown
                                    </p>
                                </div>

                                <div className="space-y-5 p-4">
                                    <div className="flex items-center justify-between gap-3">
                                        <div>
                                            <p className="text-xs font-semibold">
                                                Pay now
                                            </p>

                                            <p className="mt-1 text-[10px] text-gray-500">
                                                Advance payment to confirm
                                            </p>
                                        </div>

                                        <p className="text-xl font-bold">
                                            {formatPrice(amountPayableNow)}
                                        </p>
                                    </div>

                                    <div className="h-px bg-black/10" />

                                    <div className="flex items-center justify-between gap-3">
                                        <div>
                                            <p className="text-xs font-semibold">
                                                Pay on delivery
                                            </p>

                                            <p className="mt-1 text-[10px] text-gray-500">
                                                Remaining amount when delivered
                                            </p>
                                        </div>

                                        <p className="text-lg font-bold">
                                            {formatPrice(codRemainingAmount)}
                                        </p>
                                    </div>
                                </div>

                                <div className="bg-[#171714] px-4 py-3 text-[11px] leading-5 text-white/75">
                                    Your wallet balance has already been deducted from the payable amount.
                                </div>
                            </div>
                        ) : (
                            <div className="mb-5 flex items-center justify-between border border-black/10 bg-[#fafaf8] px-4 py-5">
                                <div>
                                    <p className="text-[10px] font-bold uppercase tracking-[1.5px] text-gray-400">
                                        Pay securely online
                                    </p>

                                    <p className="mt-1 text-xs text-gray-500">
                                        Powered by Razorpay
                                    </p>
                                </div>

                                <p className="text-xl font-bold">
                                    {formatPrice(totalPayable)}
                                </p>
                            </div>
                        )}

                        <button
                            onClick={() => void handlePlaceOrder()}
                            disabled={
                                placingOrder ||
                                cart.items.length === 0
                            }
                            className="flex w-full items-center justify-center gap-3 bg-[#171714] px-5 py-4 text-xs font-bold text-white transition hover:bg-gray-700 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {placingOrder
                                ? "Processing..."
                                : paymentMethod === "COD"
                                  ? `Pay ${formatPrice(amountPayableNow)} advance & place order`
                                  : totalPayable === 0
                                    ? "Place order using wallet"
                                    : `Pay ${formatPrice(totalPayable)} & place order`}

                            {!placingOrder && (
                                <FiArrowRight size={16} />
                            )}
                        </button>

                        <p className="mt-4 text-center text-[10px] leading-5 text-gray-400">
                            By placing your order, you agree to our terms and conditions.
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