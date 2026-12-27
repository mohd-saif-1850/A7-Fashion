import { useCallback, useEffect, useMemo, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    SafeAreaView,
    Text,
    TextInput,
    View
} from "react-native";
import { useRouter } from "expo-router";
import RazorpayCheckout from "react-native-razorpay";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";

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

type AddressField = keyof IAddress;

const emptyCart: ICart = {
    items: [],
    totalItems: 0,
    subtotal: 0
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
    country: "India"
};

const formatPrice = (price: number) =>
    new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0
    }).format(price);

const addressFields: {
    field: AddressField;
    label: string;
    placeholder: string;
    numeric?: boolean;
}[] = [
    {
        field: "fullName",
        label: "Full name",
        placeholder: "Enter your full name"
    },
    {
        field: "phoneNumber",
        label: "Phone number",
        placeholder: "10-digit phone number",
        numeric: true
    },
    {
        field: "postalCode",
        label: "PIN code",
        placeholder: "6-digit PIN code",
        numeric: true
    },
    {
        field: "address",
        label: "Street address",
        placeholder: "House number, street, area"
    },
    {
        field: "addressLine2",
        label: "Apartment / Building",
        placeholder: "Apartment, floor, building"
    },
    {
        field: "landmark",
        label: "Landmark",
        placeholder: "Nearby landmark"
    },
    {
        field: "city",
        label: "City",
        placeholder: "Enter city"
    },
    {
        field: "state",
        label: "State",
        placeholder: "Enter state"
    },
    {
        field: "country",
        label: "Country",
        placeholder: "Enter country"
    }
];

const CheckoutScreen = () => {
    const router = useRouter();
    const { accessToken, isAuthenticated, isLoading: authLoading } = useAuth();

    const [cart, setCart] = useState<ICart>(emptyCart);
    const [address, setAddress] = useState<IAddress>(emptyAddress);
    const [offers, setOffers] = useState<IOffer[]>([]);
    const [couponCode, setCouponCode] = useState("");
    const [appliedOffer, setAppliedOffer] = useState<IAppliedOffer | null>(null);

    const [walletBalance, setWalletBalance] = useState(0);
    const [useWallet, setUseWallet] = useState(false);
    const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("ONLINE");

    const [loading, setLoading] = useState(true);
    const [applyingCoupon, setApplyingCoupon] = useState(false);
    const [placingOrder, setPlacingOrder] = useState(false);

    const [error, setError] = useState("");
    const [couponMessage, setCouponMessage] = useState("");
    const [couponError, setCouponError] = useState("");

    const [fieldErrors, setFieldErrors] = useState<
        Partial<Record<AddressField, string>>
    >({});

    const [successOrder, setSuccessOrder] = useState<IOrder | null>(null);

    const authConfig = useMemo(
        () => ({
            headers: {
                Authorization: `Bearer ${accessToken}`
            }
        }),
        [accessToken]
    );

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
            ? Math.min(70, totalPayable)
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
        if (!accessToken) return;

        try {
            setError("");

            const [cartResponse, userResponse, offersResponse] =
                await Promise.all([
                    api.get("/cart/get-cart", authConfig),
                    api.get("/users/me", authConfig),
                    api.get("/orders/offers/available", authConfig)
                ]);

            const cartData =
                cartResponse.data?.data?.cart ??
                cartResponse.data?.data;

            const userData =
                userResponse.data?.data?.user ??
                userResponse.data?.data;

            const offersData =
                offersResponse.data?.data?.offers ??
                offersResponse.data?.data;

            setCart({
                items: cartData?.items ?? [],
                totalItems: cartData?.totalItems ?? 0,
                subtotal: cartData?.subtotal ?? 0
            });

            if (userData) {
                setAddress(previous => ({
                    ...previous,
                    fullName: userData.name ?? "",
                    phoneNumber: userData.phoneNumber ?? ""
                }));

                setWalletBalance(
                    Number(userData.walletBalance ?? 0)
                );
            }

            setOffers(Array.isArray(offersData) ? offersData : []);
        } catch (err: any) {
            if (err?.response?.status === 401) {
                router.replace("/login" as never);
                return;
            }

            setError(
                err?.response?.data?.message ??
                "Unable to load checkout details."
            );
        } finally {
            setLoading(false);
        }
    }, [accessToken, authConfig, router]);

    useEffect(() => {
        if (authLoading) return;

        if (!isAuthenticated || !accessToken) {
            router.replace("/login" as never);
            return;
        }

        void fetchCheckoutData();
    }, [
        authLoading,
        isAuthenticated,
        accessToken,
        fetchCheckoutData,
        router
    ]);

    const updateAddress = (field: AddressField, value: string) => {
        setAddress(previous => ({
            ...previous,
            [field]: value
        }));

        setFieldErrors(previous => ({
            ...previous,
            [field]: undefined
        }));
    };

    const validateAddress = () => {
        const required: AddressField[] = [
            "fullName",
            "phoneNumber",
            "address",
            "city",
            "state",
            "postalCode",
            "country"
        ];

        const nextErrors: Partial<Record<AddressField, string>> = {};

        required.forEach(field => {
            if (!address[field].trim()) {
                nextErrors[field] = "This field is required.";
            }
        });

        if (
            address.postalCode.trim() &&
            !/^[0-9]{6}$/.test(address.postalCode.trim())
        ) {
            nextErrors.postalCode = "Enter a valid 6-digit PIN code.";
        }

        if (
            address.phoneNumber.trim() &&
            !/^[6-9]\d{9}$/.test(
                address.phoneNumber.replace(/\D/g, "").slice(-10)
            )
        ) {
            nextErrors.phoneNumber = "Enter a valid 10-digit phone number.";
        }

        setFieldErrors(nextErrors);

        return Object.keys(nextErrors).length === 0;
    };

    const applyCoupon = async (code?: string) => {
        const selectedCode = (code ?? couponCode).trim().toUpperCase();

        if (!selectedCode) {
            setCouponError("Please enter an offer code.");
            return;
        }

        try {
            setApplyingCoupon(true);
            setCouponError("");
            setCouponMessage("");

            const response = await api.post(
                "/orders/offers/validate",
                { couponCode: selectedCode },
                authConfig
            );

            const offer = response.data?.data as IAppliedOffer;

            if (!offer?.code) {
                throw new Error("Invalid offer response from server.");
            }

            setAppliedOffer(offer);
            setCouponCode(offer.code);
            setCouponMessage("Offer applied successfully.");
        } catch (err: any) {
            setAppliedOffer(null);

            setCouponError(
                err?.response?.data?.message ??
                err?.message ??
                "Unable to apply this offer."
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

        setWalletBalance(previous =>
            Math.max(
                0,
                previous - Number(order.walletMoneyUsed ?? 0)
            )
        );
    };

    const verifyPayment = async (
        razorpayResponse: IRazorpayResponse
    ) => {
        try {
            const response = await api.post(
                "/orders/verify-payment",
                razorpayResponse,
                authConfig
            );

            const order = response.data?.data?.order ??
                response.data?.data;

            if (!order?._id) {
                throw new Error(
                    "Payment was received, but order verification failed."
                );
            }

            finishOrder(order);
        } catch (err: any) {
            setError(
                err?.response?.data?.message ??
                err?.message ??
                "Payment verification failed. If money was deducted, contact support."
            );

            Alert.alert(
                "Payment verification failed",
                "If money was deducted, do not retry immediately. Check your order status or contact support."
            );
        } finally {
            setPlacingOrder(false);
        }
    };

    const openRazorpay = async (payment: IPaymentDetails) => {
        if (
            !payment?.key ||
            !payment?.razorpayOrderId ||
            !Number.isFinite(Number(payment.amount)) ||
            Number(payment.amount) <= 0
        ) {
            throw new Error(
                "The server did not return valid Razorpay payment details."
            );
        }

        const options = {
            description:
                paymentMethod === "COD"
                    ? "COD advance payment"
                    : "A7 Fashion order payment",
            image: "",
            currency: payment.currency || "INR",
            key: payment.key,
            amount: String(Math.round(payment.amount * 100)),
            name: "A7 FASHION",
            order_id: payment.razorpayOrderId,
            prefill: {
                name: address.fullName,
                contact: address.phoneNumber
            },
            theme: {
                color: "#171714"
            }
        };

        const result = await RazorpayCheckout.open(options);

        await verifyPayment({
            razorpay_order_id: result.razorpay_order_id,
            razorpay_payment_id: result.razorpay_payment_id,
            razorpay_signature: result.razorpay_signature
        });
    };

    const handlePlaceOrder = async () => {
        setError("");

        if (!validateAddress()) {
            setError("Please complete the highlighted delivery fields.");
            return;
        }

        if (cart.items.length === 0) {
            setError("Your cart is empty.");
            return;
        }

        if (useWallet && walletMoneyUsed <= 0) {
            setError("There is no wallet amount available to apply.");
            return;
        }

        try {
            setPlacingOrder(true);

            await api.post(
                "/users/add-address",
                address,
                authConfig
            );

            const response = await api.post(
                "/orders/place",
                {
                    couponCode: appliedOffer?.code ?? "",
                    paymentMethod,
                    useWallet
                },
                authConfig
            );

            const data = response.data?.data;
            const order = data?.order as IOrder | undefined;
            const payment = data?.payment as IPaymentDetails | undefined;

            const paymentRequired = data?.paymentRequired !== false;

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

            if (!payment) {
                throw new Error(
                    "The server did not return payment details."
                );
            }

            await openRazorpay(payment);
        } catch (err: any) {
            if (err?.response?.status === 401) {
                router.replace("/login" as never);
                return;
            }

            const message =
                err?.description ??
                err?.response?.data?.message ??
                err?.message ??
                "Unable to place your order.";

            setError(message);

            if (
                err?.code === "PAYMENT_CANCELLED" ||
                err?.description?.toLowerCase?.().includes("cancel")
            ) {
                Alert.alert(
                    "Payment cancelled",
                    "Your payment was cancelled. Check your order status before trying again."
                );
            }

            setPlacingOrder(false);
        }
    };

    const renderSectionTitle = (
        number: string,
        title: string,
        subtitle: string
    ) => (
        <View style={styles.sectionTitleContainer}>
            <View style={styles.sectionNumber}>
                <Text style={styles.sectionNumberText}>{number}</Text>
            </View>

            <View style={styles.sectionTitleContent}>
                <Text style={styles.sectionTitle}>{title}</Text>
                <Text style={styles.sectionSubtitle}>{subtitle}</Text>
            </View>
        </View>
    );

    const renderSummary = () => (
        <View style={styles.summaryCard}>
            <Text style={styles.eyebrow}>YOUR ORDER</Text>
            <Text style={styles.summaryTitle}>Order summary.</Text>

            <View style={styles.summaryItems}>
                {cart.items.map(item => (
                    <View
                        key={`${item.productId}:${item.size}`}
                        style={styles.summaryItem}
                    >
                        <View style={styles.summaryImage}>
                            <Text style={styles.summaryImageText}>
                                A7
                            </Text>
                            <View style={styles.quantityBadge}>
                                <Text style={styles.quantityText}>
                                    {item.quantity}
                                </Text>
                            </View>
                        </View>

                        <View style={styles.summaryItemDetails}>
                            <Text style={styles.summaryItemName}>
                                {item.name}
                            </Text>
                            <Text style={styles.summaryItemMeta}>
                                Size: {item.size}
                            </Text>
                            <Text style={styles.summaryItemPrice}>
                                {formatPrice(item.itemTotal)}
                            </Text>
                        </View>
                    </View>
                ))}
            </View>

            {totalSavings > 0 && (
                <View style={styles.savingsBox}>
                    <Text style={styles.savingsText}>
                        Product savings
                    </Text>
                    <Text style={styles.savingsAmount}>
                        {formatPrice(totalSavings)}
                    </Text>
                </View>
            )}

            <View style={styles.summaryBreakdown}>
                <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>
                        Subtotal ({cart.totalItems} items)
                    </Text>
                    <Text style={styles.summaryValue}>
                        {formatPrice(subtotal)}
                    </Text>
                </View>

                <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>Shipping</Text>
                    <Text style={styles.freeText}>
                        {shippingFee === 0
                            ? "FREE"
                            : formatPrice(shippingFee)}
                    </Text>
                </View>

                {discount > 0 && (
                    <View style={styles.summaryRow}>
                        <Text style={styles.summaryLabel}>
                            Coupon discount
                        </Text>
                        <Text style={styles.savingsAmount}>
                            -{formatPrice(discount)}
                        </Text>
                    </View>
                )}

                {walletMoneyUsed > 0 && (
                    <View style={styles.summaryRow}>
                        <Text style={styles.summaryLabel}>
                            Wallet applied
                        </Text>
                        <Text style={styles.savingsAmount}>
                            -{formatPrice(walletMoneyUsed)}
                        </Text>
                    </View>
                )}
            </View>

            <View style={styles.totalContainer}>
                <Text style={styles.eyebrow}>TOTAL PAYABLE</Text>
                <Text style={styles.totalAmount}>
                    {formatPrice(totalPayable)}
                </Text>
                <Text style={styles.totalHint}>
                    After discounts and wallet
                </Text>
            </View>

            {paymentMethod === "COD" ? (
                <View style={styles.codBox}>
                    <Text style={styles.codTitle}>
                        CASH ON DELIVERY
                    </Text>

                    <View style={styles.summaryRow}>
                        <Text style={styles.codLabel}>Pay now</Text>
                        <Text style={styles.codAmount}>
                            {formatPrice(amountPayableNow)}
                        </Text>
                    </View>

                    <View style={styles.summaryRow}>
                        <Text style={styles.codLabel}>
                            Pay on delivery
                        </Text>
                        <Text style={styles.codAmount}>
                            {formatPrice(codRemainingAmount)}
                        </Text>
                    </View>
                </View>
            ) : (
                <View style={styles.onlineBox}>
                    <Text style={styles.summaryLabel}>
                        Pay securely online
                    </Text>
                    <Text style={styles.onlineAmount}>
                        {formatPrice(totalPayable)}
                    </Text>
                    <Text style={styles.summaryItemMeta}>
                        Powered by Razorpay
                    </Text>
                </View>
            )}
        </View>
    );

    if (authLoading || loading) {
        return (
            <View style={styles.centered}>
                <ActivityIndicator size="large" color="#171714" />
                <Text style={styles.loadingText}>
                    Preparing your checkout...
                </Text>
            </View>
        );
    }

    if (successOrder) {
        const isCOD = successOrder.paymentMethod === "COD";

        return (
            <ScrollView
                style={styles.screen}
                contentContainerStyle={styles.successContainer}
            >
                <View style={styles.successIcon}>
                    <Text style={styles.successCheck}>✓</Text>
                </View>

                <Text style={styles.eyebrow}>
                    A7 FASHION / ORDER PLACED
                </Text>

                <Text style={styles.successTitle}>
                    It's yours.
                </Text>

                <Text style={styles.successDescription}>
                    Your order has been placed successfully.
                </Text>

                <View style={styles.orderIdBox}>
                    <Text style={styles.eyebrow}>ORDER ID</Text>
                    <Text style={styles.orderId}>
                        {successOrder._id}
                    </Text>
                </View>

                <View style={styles.successDetails}>
                    <Text style={styles.successDetail}>
                        Payment method:{" "}
                        <Text style={styles.successDetailBold}>
                            {isCOD
                                ? "Cash on Delivery"
                                : successOrder.paymentMethod}
                        </Text>
                    </Text>

                    <Text style={styles.successDetail}>
                        Payment status:{" "}
                        <Text style={styles.successDetailBold}>
                            {successOrder.paymentStatus}
                        </Text>
                    </Text>

                    <Text style={styles.successDetail}>
                        Wallet used:{" "}
                        <Text style={styles.successDetailBold}>
                            {formatPrice(successOrder.walletMoneyUsed ?? 0)}
                        </Text>
                    </Text>

                    {isCOD && (
                        <>
                            <Text style={styles.successDetail}>
                                Advance paid:{" "}
                                <Text style={styles.successDetailBold}>
                                    {formatPrice(
                                        successOrder.codAdvanceAmount ?? 0
                                    )}
                                </Text>
                            </Text>

                            <Text style={styles.successDetail}>
                                Remaining on delivery:{" "}
                                <Text style={styles.successDetailBold}>
                                    {formatPrice(
                                        successOrder.codRemainingAmount ?? 0
                                    )}
                                </Text>
                            </Text>
                        </>
                    )}
                </View>

                <Pressable
                    style={styles.primaryButton}
                    onPress={() => router.replace("/orders" as never)}
                >
                    <Text style={styles.primaryButtonText}>
                        VIEW MY ORDERS
                    </Text>
                </Pressable>

                <Pressable
                    style={styles.secondaryButton}
                    onPress={() => router.replace("/shop" as never)}
                >
                    <Text style={styles.secondaryButtonText}>
                        CONTINUE SHOPPING
                    </Text>
                </Pressable>
            </ScrollView>
        );
    }

    if (cart.items.length === 0) {
        return (
            <View style={styles.centered}>
                <Text style={styles.emptyIcon}>□</Text>
                <Text style={styles.emptyTitle}>
                    Nothing to checkout.
                </Text>
                <Text style={styles.emptyDescription}>
                    Add some products to your bag before continuing.
                </Text>

                <Pressable
                    style={styles.primaryButton}
                    onPress={() => router.replace("/shop" as never)}
                >
                    <Text style={styles.primaryButtonText}>
                        EXPLORE COLLECTION
                    </Text>
                </Pressable>
            </View>
        );
    }

    return (
        <SafeAreaView style={styles.safeArea}>
            <KeyboardAvoidingView
                style={styles.flex}
                behavior={Platform.OS === "ios" ? "padding" : undefined}
            >
                <ScrollView
                    style={styles.screen}
                    contentContainerStyle={styles.content}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                >
                    <Pressable
                        style={styles.backButton}
                        onPress={() => router.back()}
                    >
                        <Text style={styles.backButtonText}>
                            ← BACK TO BAG
                        </Text>
                    </Pressable>

                    <View style={styles.header}>
                        <Text style={styles.eyebrow}>
                            A7 FASHION / SECURE CHECKOUT
                        </Text>
                        <Text style={styles.headerTitle}>
                            Checkout<Text style={styles.headerDot}>.</Text>
                        </Text>
                        <Text style={styles.headerDescription}>
                            Complete your details to place your order.
                        </Text>
                    </View>

                    {!!error && (
                        <View style={styles.errorBox}>
                            <Text style={styles.errorText}>{error}</Text>
                        </View>
                    )}

                    <View style={styles.section}>
                        {renderSectionTitle(
                            "01",
                            "Delivery information",
                            "Where should we deliver your order?"
                        )}

                        {addressFields.map(field => (
                            <View key={field.field} style={styles.inputGroup}>
                                <Text style={styles.inputLabel}>
                                    {field.label}
                                    {field.field !== "addressLine2" &&
                                    field.field !== "landmark"
                                        ? " *"
                                        : ""}
                                </Text>

                                <TextInput
                                    value={address[field.field]}
                                    onChangeText={value => {
                                        const cleaned =
                                            field.field === "postalCode"
                                                ? value.replace(/\D/g, "").slice(0, 6)
                                                : field.field === "phoneNumber"
                                                  ? value.replace(/\D/g, "").slice(0, 10)
                                                  : value;

                                        updateAddress(field.field, cleaned);
                                    }}
                                    placeholder={field.placeholder}
                                    placeholderTextColor="#A3A3A3"
                                    keyboardType={
                                        field.numeric ? "number-pad" : "default"
                                    }
                                    autoCapitalize={
                                        field.field === "country" ||
                                        field.field === "state" ||
                                        field.field === "city"
                                            ? "words"
                                            : "sentences"
                                    }
                                    style={[
                                        styles.input,
                                        fieldErrors[field.field] &&
                                            styles.inputError
                                    ]}
                                />

                                {!!fieldErrors[field.field] && (
                                    <Text style={styles.fieldError}>
                                        {fieldErrors[field.field]}
                                    </Text>
                                )}
                            </View>
                        ))}
                    </View>

                    <View style={styles.section}>
                        {renderSectionTitle(
                            "02",
                            "Offers and discounts",
                            "Have a code? Apply it here."
                        )}

                        <View style={styles.couponRow}>
                            <TextInput
                                value={couponCode}
                                onChangeText={value => {
                                    setCouponCode(value.toUpperCase());
                                    setCouponError("");
                                    setCouponMessage("");
                                }}
                                editable={!appliedOffer && !applyingCoupon}
                                placeholder="ENTER OFFER CODE"
                                placeholderTextColor="#A3A3A3"
                                autoCapitalize="characters"
                                style={[styles.input, styles.couponInput]}
                            />

                            <Pressable
                                disabled={applyingCoupon}
                                onPress={() =>
                                    appliedOffer
                                        ? removeCoupon()
                                        : void applyCoupon()
                                }
                                style={styles.couponButton}
                            >
                                <Text style={styles.couponButtonText}>
                                    {applyingCoupon
                                        ? "..."
                                        : appliedOffer
                                          ? "REMOVE"
                                          : "APPLY"}
                                </Text>
                            </Pressable>
                        </View>

                        {!!couponError && (
                            <Text style={styles.fieldError}>
                                {couponError}
                            </Text>
                        )}

                        {!!couponMessage && (
                            <Text style={styles.successMessage}>
                                ✓ {couponMessage}
                            </Text>
                        )}

                        {appliedOffer && (
                            <View style={styles.appliedOffer}>
                                <View style={styles.flex}>
                                    <Text style={styles.appliedOfferCode}>
                                        {appliedOffer.code} APPLIED
                                    </Text>
                                    <Text style={styles.appliedOfferTitle}>
                                        {appliedOffer.title}
                                    </Text>
                                </View>

                                <Text style={styles.savingsAmount}>
                                    -{formatPrice(discount)}
                                </Text>
                            </View>
                        )}

                        {offers.length > 0 && (
                            <View style={styles.availableOffers}>
                                <Text style={styles.eyebrow}>
                                    AVAILABLE OFFERS
                                </Text>

                                {offers.map(offer => (
                                    <Pressable
                                        key={offer._id}
                                        disabled={
                                            applyingCoupon || !!appliedOffer
                                        }
                                        onPress={() => {
                                            setCouponCode(offer.code);
                                            void applyCoupon(offer.code);
                                        }}
                                        style={styles.offerCard}
                                    >
                                        <View style={styles.flex}>
                                            <Text style={styles.offerTitle}>
                                                {offer.title}
                                            </Text>
                                            <Text style={styles.offerDescription}>
                                                {offer.description}
                                            </Text>
                                            <Text style={styles.offerCode}>
                                                CODE: {offer.code}
                                            </Text>
                                        </View>

                                        <Text style={styles.offerArrow}>→</Text>
                                    </Pressable>
                                ))}
                            </View>
                        )}
                    </View>

                    <View style={styles.section}>
                        {renderSectionTitle(
                            "03",
                            "Wallet balance",
                            "Use your available wallet money."
                        )}

                        <View style={styles.walletCard}>
                            <Text style={styles.summaryLabel}>
                                Available balance
                            </Text>

                            <Text style={styles.walletBalance}>
                                {formatPrice(walletBalance)}
                            </Text>

                            <View style={styles.walletDivider} />

                            <Pressable
                                style={styles.walletToggle}
                                disabled={walletBalance <= 0 || placingOrder}
                                onPress={() => setUseWallet(value => !value)}
                            >
                                <View
                                    style={[
                                        styles.checkbox,
                                        useWallet && styles.checkboxActive
                                    ]}
                                >
                                    {useWallet && (
                                        <Text style={styles.checkboxTick}>
                                            ✓
                                        </Text>
                                    )}
                                </View>

                                <View style={styles.flex}>
                                    <Text style={styles.walletToggleTitle}>
                                        Use wallet balance
                                    </Text>
                                    <Text style={styles.walletDescription}>
                                        {walletBalance > 0
                                            ? walletBalance < 100
                                                ? "You can use up to 100% of your wallet balance."
                                                : "You can use up to 50% of your wallet balance."
                                            : "Your wallet currently has no available balance."}
                                    </Text>
                                </View>
                            </Pressable>

                            {useWallet && walletMoneyUsed > 0 && (
                                <View style={styles.walletApplied}>
                                    <Text style={styles.summaryLabel}>
                                        Wallet amount applied
                                    </Text>
                                    <Text style={styles.savingsAmount}>
                                        -{formatPrice(walletMoneyUsed)}
                                    </Text>
                                </View>
                            )}
                        </View>
                    </View>

                    <View style={styles.section}>
                        {renderSectionTitle(
                            "04",
                            "Payment method",
                            "Select how you want to pay."
                        )}

                        <Pressable
                            style={[
                                styles.paymentOption,
                                paymentMethod === "ONLINE" &&
                                    styles.paymentOptionActive
                            ]}
                            onPress={() => setPaymentMethod("ONLINE")}
                        >
                            <View
                                style={[
                                    styles.radio,
                                    paymentMethod === "ONLINE" &&
                                        styles.radioActive
                                ]}
                            >
                                {paymentMethod === "ONLINE" && (
                                    <View style={styles.radioDot} />
                                )}
                            </View>

                            <View style={styles.flex}>
                                <View style={styles.paymentTitleRow}>
                                    <Text style={styles.paymentTitle}>
                                        Pay Online
                                    </Text>
                                    <Text style={styles.paymentTag}>
                                        FULL PAYMENT
                                    </Text>
                                </View>
                                <Text style={styles.paymentDescription}>
                                    Pay securely using Razorpay.
                                </Text>
                            </View>
                        </Pressable>

                        <Pressable
                            style={[
                                styles.paymentOption,
                                paymentMethod === "COD" &&
                                    styles.paymentOptionActive
                            ]}
                            onPress={() => setPaymentMethod("COD")}
                        >
                            <View
                                style={[
                                    styles.radio,
                                    paymentMethod === "COD" &&
                                        styles.radioActive
                                ]}
                            >
                                {paymentMethod === "COD" && (
                                    <View style={styles.radioDot} />
                                )}
                            </View>

                            <View style={styles.flex}>
                                <View style={styles.paymentTitleRow}>
                                    <Text style={styles.paymentTitle}>
                                        Cash on Delivery
                                    </Text>
                                    <Text style={styles.paymentTag}>
                                        ₹70 ADVANCE
                                    </Text>
                                </View>
                                <Text style={styles.paymentDescription}>
                                    Pay ₹70 online now to confirm your order
                                    and the remaining amount on delivery.
                                </Text>
                            </View>
                        </Pressable>

                        <Text style={styles.secureNote}>
                            Payments are processed securely by Razorpay.
                        </Text>
                    </View>

                    <View style={styles.section}>
                        {renderSectionTitle(
                            "05",
                            "Order summary",
                            `${cart.totalItems} items in your bag`
                        )}

                        {renderSummary()}
                    </View>

                    <Pressable
                        onPress={() => void handlePlaceOrder()}
                        disabled={placingOrder || cart.items.length === 0}
                        style={[
                            styles.placeOrderButton,
                            placingOrder && styles.buttonDisabled
                        ]}
                    >
                        {placingOrder ? (
                            <ActivityIndicator color="#FFFFFF" />
                        ) : (
                            <Text style={styles.placeOrderText}>
                                {paymentMethod === "COD"
                                    ? `PAY ${formatPrice(amountPayableNow)} ADVANCE & PLACE ORDER`
                                    : totalPayable === 0
                                      ? "PLACE ORDER USING WALLET"
                                      : `PAY ${formatPrice(totalPayable)} & PLACE ORDER`}
                            </Text>
                        )}
                    </Pressable>

                    <Text style={styles.termsText}>
                        By placing your order, you agree to our terms and
                        conditions.
                    </Text>

                    <View style={styles.trustRow}>
                        <Text style={styles.trustText}>
                            SECURE CHECKOUT
                        </Text>
                        <Text style={styles.trustText}>
                            RELIABLE DELIVERY
                        </Text>
                        <Text style={styles.trustText}>
                            CUSTOMER PROTECTION
                        </Text>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
};

export default CheckoutScreen;

const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
        backgroundColor: "#FAFAF8"
    },
    flex: {
        flex: 1
    },
    screen: {
        flex: 1,
        backgroundColor: "#FAFAF8"
    },
    content: {
        paddingHorizontal: 20,
        paddingTop: 18,
        paddingBottom: 55
    },
    centered: {
        flex: 1,
        backgroundColor: "#FAFAF8",
        alignItems: "center",
        justifyContent: "center",
        padding: 25
    },
    loadingText: {
        color: "#777777",
        fontSize: 12,
        marginTop: 15
    },
    backButton: {
        alignSelf: "flex-start",
        paddingVertical: 12,
        marginBottom: 25
    },
    backButtonText: {
        color: "#777777",
        fontSize: 10,
        fontWeight: "700",
        letterSpacing: 1
    },
    header: {
        borderBottomWidth: 1,
        borderBottomColor: "#E6E4DF",
        paddingBottom: 25,
        marginBottom: 25
    },
    eyebrow: {
        color: "#999999",
        fontSize: 9,
        fontWeight: "700",
        letterSpacing: 1.8
    },
    headerTitle: {
        color: "#171714",
        fontSize: 42,
        fontWeight: "700",
        letterSpacing: -2,
        marginTop: 12
    },
    headerDot: {
        color: "#C9C5BC"
    },
    headerDescription: {
        color: "#777777",
        fontSize: 12,
        marginTop: 9
    },
    errorBox: {
        backgroundColor: "#FFF0F0",
        borderWidth: 1,
        borderColor: "#F1CACA",
        padding: 14,
        marginBottom: 22
    },
    errorText: {
        color: "#B42318",
        fontSize: 12,
        lineHeight: 19
    },
    section: {
        borderBottomWidth: 1,
        borderBottomColor: "#E6E4DF",
        paddingBottom: 28,
        marginBottom: 28
    },
    sectionTitleContainer: {
        flexDirection: "row",
        alignItems: "center",
        marginBottom: 22
    },
    sectionNumber: {
        width: 37,
        height: 37,
        backgroundColor: "#171714",
        alignItems: "center",
        justifyContent: "center",
        marginRight: 12
    },
    sectionNumberText: {
        color: "#FFFFFF",
        fontSize: 11,
        fontWeight: "700"
    },
    sectionTitleContent: {
        flex: 1
    },
    sectionTitle: {
        color: "#171714",
        fontSize: 16,
        fontWeight: "700"
    },
    sectionSubtitle: {
        color: "#999999",
        fontSize: 10,
        marginTop: 4
    },
    inputGroup: {
        marginBottom: 17
    },
    inputLabel: {
        color: "#292929",
        fontSize: 11,
        fontWeight: "600",
        marginBottom: 8
    },
    input: {
        minHeight: 48,
        borderWidth: 1,
        borderColor: "#E2E0DB",
        backgroundColor: "#FFFFFF",
        paddingHorizontal: 13,
        color: "#171714",
        fontSize: 12
    },
    inputError: {
        borderColor: "#D92D20"
    },
    fieldError: {
        color: "#D92D20",
        fontSize: 10,
        marginTop: 6
    },
    couponRow: {
        flexDirection: "row",
        gap: 9
    },
    couponInput: {
        flex: 1
    },
    couponButton: {
        backgroundColor: "#171714",
        paddingHorizontal: 18,
        alignItems: "center",
        justifyContent: "center"
    },
    couponButtonText: {
        color: "#FFFFFF",
        fontSize: 10,
        fontWeight: "700",
        letterSpacing: 0.5
    },
    successMessage: {
        color: "#16804A",
        fontSize: 11,
        marginTop: 10
    },
    appliedOffer: {
        flexDirection: "row",
        alignItems: "center",
        padding: 14,
        marginTop: 15,
        borderWidth: 1,
        borderColor: "#B8DFC8",
        backgroundColor: "#F0FAF3"
    },
    appliedOfferCode: {
        color: "#16804A",
        fontSize: 11,
        fontWeight: "700"
    },
    appliedOfferTitle: {
        color: "#528568",
        fontSize: 10,
        marginTop: 5
    },
    availableOffers: {
        marginTop: 24,
        gap: 10
    },
    offerCard: {
        flexDirection: "row",
        alignItems: "center",
        borderWidth: 1,
        borderColor: "#E5E3DE",
        backgroundColor: "#FFFFFF",
        padding: 14
    },
    offerTitle: {
        color: "#171714",
        fontSize: 12,
        fontWeight: "700"
    },
    offerDescription: {
        color: "#777777",
        fontSize: 10,
        marginTop: 5,
        lineHeight: 15
    },
    offerCode: {
        color: "#999999",
        fontSize: 9,
        fontWeight: "700",
        letterSpacing: 1,
        marginTop: 8
    },
    offerArrow: {
        color: "#171714",
        fontSize: 20,
        marginLeft: 12
    },
    walletCard: {
        borderWidth: 1,
        borderColor: "#E5E3DE",
        backgroundColor: "#FFFFFF",
        padding: 17
    },
    summaryLabel: {
        color: "#777777",
        fontSize: 11
    },
    walletBalance: {
        color: "#171714",
        fontSize: 26,
        fontWeight: "700",
        marginTop: 7
    },
    walletDivider: {
        height: 1,
        backgroundColor: "#EAE8E3",
        marginVertical: 17
    },
    walletToggle: {
        flexDirection: "row",
        alignItems: "flex-start",
        gap: 12
    },
    checkbox: {
        width: 19,
        height: 19,
        borderWidth: 1,
        borderColor: "#999999",
        alignItems: "center",
        justifyContent: "center"
    },
    checkboxActive: {
        backgroundColor: "#171714",
        borderColor: "#171714"
    },
    checkboxTick: {
        color: "#FFFFFF",
        fontSize: 12,
        fontWeight: "700"
    },
    walletToggleTitle: {
        color: "#171714",
        fontSize: 12,
        fontWeight: "700"
    },
    walletDescription: {
        color: "#888888",
        fontSize: 10,
        lineHeight: 16,
        marginTop: 5
    },
    walletApplied: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        backgroundColor: "#F7F7F3",
        padding: 12,
        marginTop: 16
    },
    savingsAmount: {
        color: "#16804A",
        fontSize: 12,
        fontWeight: "700"
    },
    paymentOption: {
        flexDirection: "row",
        alignItems: "flex-start",
        gap: 13,
        borderWidth: 1,
        borderColor: "#E5E3DE",
        backgroundColor: "#FFFFFF",
        padding: 16,
        marginBottom: 10
    },
    paymentOptionActive: {
        borderColor: "#171714",
        borderWidth: 1.5
    },
    radio: {
        width: 18,
        height: 18,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: "#777777",
        alignItems: "center",
        justifyContent: "center",
        marginTop: 2
    },
    radioActive: {
        borderColor: "#171714"
    },
    radioDot: {
        width: 9,
        height: 9,
        borderRadius: 5,
        backgroundColor: "#171714"
    },
    paymentTitleRow: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        flexWrap: "wrap",
        gap: 8
    },
    paymentTitle: {
        color: "#171714",
        fontSize: 12,
        fontWeight: "700"
    },
    paymentTag: {
        color: "#777777",
        backgroundColor: "#F1F0EC",
        paddingHorizontal: 8,
        paddingVertical: 5,
        fontSize: 8,
        fontWeight: "700",
        letterSpacing: 0.5
    },
    paymentDescription: {
        color: "#888888",
        fontSize: 10,
        lineHeight: 16,
        marginTop: 8
    },
    secureNote: {
        color: "#999999",
        fontSize: 10,
        marginTop: 7
    },
    summaryCard: {
        borderWidth: 1,
        borderColor: "#E5E3DE",
        backgroundColor: "#FFFFFF",
        padding: 16
    },
    summaryTitle: {
        color: "#171714",
        fontSize: 20,
        fontWeight: "700",
        marginTop: 7
    },
    summaryItems: {
        marginTop: 22,
        gap: 17
    },
    summaryItem: {
        flexDirection: "row",
        alignItems: "center",
        gap: 13
    },
    summaryImage: {
        width: 58,
        height: 72,
        backgroundColor: "#F0EFEC",
        alignItems: "center",
        justifyContent: "center"
    },
    summaryImageText: {
        color: "#A5A39E",
        fontSize: 12,
        letterSpacing: 2
    },
    quantityBadge: {
        position: "absolute",
        top: -6,
        right: -6,
        minWidth: 19,
        height: 19,
        borderRadius: 10,
        backgroundColor: "#171714",
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: 4
    },
    quantityText: {
        color: "#FFFFFF",
        fontSize: 9,
        fontWeight: "700"
    },
    summaryItemDetails: {
        flex: 1
    },
    summaryItemName: {
        color: "#171714",
        fontSize: 11,
        fontWeight: "700"
    },
    summaryItemMeta: {
        color: "#999999",
        fontSize: 10,
        marginTop: 5
    },
    summaryItemPrice: {
        color: "#171714",
        fontSize: 11,
        fontWeight: "700",
        marginTop: 7
    },
    savingsBox: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        backgroundColor: "#F0FAF3",
        padding: 12,
        marginTop: 20
    },
    savingsText: {
        color: "#16804A",
        fontSize: 10
    },
    summaryBreakdown: {
        borderBottomWidth: 1,
        borderBottomColor: "#EAE8E3",
        borderTopWidth: 1,
        borderTopColor: "#EAE8E3",
        marginTop: 22,
        paddingVertical: 18,
        gap: 15
    },
    summaryRow: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 12
    },
    summaryValue: {
        color: "#171714",
        fontSize: 11,
        fontWeight: "700"
    },
    freeText: {
        color: "#16804A",
        fontSize: 11,
        fontWeight: "700"
    },
    totalContainer: {
        paddingVertical: 20
    },
    totalAmount: {
        color: "#171714",
        fontSize: 29,
        fontWeight: "700",
        marginTop: 7
    },
    totalHint: {
        color: "#999999",
        fontSize: 10,
        marginTop: 4
    },
    codBox: {
        backgroundColor: "#F7F6F2",
        padding: 14,
        gap: 16
    },
    codTitle: {
        color: "#999999",
        fontSize: 9,
        fontWeight: "700",
        letterSpacing: 1.2
    },
    codLabel: {
        color: "#555555",
        fontSize: 10
    },
    codAmount: {
        color: "#171714",
        fontSize: 13,
        fontWeight: "700"
    },
    onlineBox: {
        backgroundColor: "#F7F6F2",
        padding: 14
    },
    onlineAmount: {
        color: "#171714",
        fontSize: 20,
        fontWeight: "700",
        marginTop: 7
    },
    placeOrderButton: {
        minHeight: 54,
        backgroundColor: "#171714",
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: 15,
        marginTop: 3
    },
    placeOrderText: {
        color: "#FFFFFF",
        fontSize: 10,
        fontWeight: "700",
        letterSpacing: 0.7,
        textAlign: "center"
    },
    buttonDisabled: {
        opacity: 0.55
    },
    termsText: {
        color: "#999999",
        fontSize: 9,
        lineHeight: 16,
        textAlign: "center",
        marginTop: 14
    },
    trustRow: {
        borderTopWidth: 1,
        borderTopColor: "#E5E3DE",
        marginTop: 25,
        paddingTop: 18,
        gap: 12
    },
    trustText: {
        color: "#888888",
        fontSize: 9,
        letterSpacing: 1
    },
    successContainer: {
        flexGrow: 1,
        justifyContent: "center",
        alignItems: "center",
        padding: 25
    },
    successIcon: {
        width: 75,
        height: 75,
        borderRadius: 40,
        backgroundColor: "#EFEFEA",
        alignItems: "center",
        justifyContent: "center",
        marginBottom: 30
    },
    successCheck: {
        color: "#171714",
        fontSize: 37,
        fontWeight: "400"
    },
    successTitle: {
        color: "#171714",
        fontSize: 39,
        fontWeight: "700",
        letterSpacing: -2,
        marginTop: 15
    },
    successDescription: {
        color: "#777777",
        fontSize: 12,
        marginTop: 12,
        textAlign: "center"
    },
    orderIdBox: {
        width: "100%",
        backgroundColor: "#F1F0EC",
        padding: 18,
        marginTop: 30,
        alignItems: "center"
    },
    orderId: {
        color: "#171714",
        fontSize: 12,
        fontWeight: "700",
        marginTop: 10
    },
    successDetails: {
        width: "100%",
        gap: 13,
        marginTop: 25
    },
    successDetail: {
        color: "#777777",
        fontSize: 11
    },
    successDetailBold: {
        color: "#171714",
        fontWeight: "700"
    },
    primaryButton: {
        width: "100%",
        backgroundColor: "#171714",
        padding: 17,
        alignItems: "center",
        justifyContent: "center",
        marginTop: 30
    },
    primaryButtonText: {
        color: "#FFFFFF",
        fontSize: 10,
        fontWeight: "700",
        letterSpacing: 1
    },
    secondaryButton: {
        padding: 15
    },
    secondaryButtonText: {
        color: "#777777",
        fontSize: 10,
        fontWeight: "700",
        letterSpacing: 0.8
    },
    emptyIcon: {
        color: "#171714",
        fontSize: 45
    },
    emptyTitle: {
        color: "#171714",
        fontSize: 25,
        fontWeight: "700",
        marginTop: 20
    },
    emptyDescription: {
        color: "#888888",
        fontSize: 12,
        textAlign: "center",
        marginTop: 10,
        lineHeight: 19
    }
});