import { useCallback, useEffect, useMemo, useState } from "react";
import {
    ActivityIndicator,
    Image,
    Linking,
    Modal,
    Pressable,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";
import axios from "axios";

type OrderStatus =
    | "PENDING"
    | "CONFIRMED"
    | "PROCESSING"
    | "SHIPPED"
    | "DELIVERED"
    | "COMPLETED"
    | "CANCELLED"
    | "RETURNED";

type PaymentStatus =
    | "PENDING"
    | "PARTIALLY_PAID"
    | "PAID"
    | "FAILED"
    | "REFUNDED";

interface OrderItem {
    productId: string;
    name: string;
    slug: string;
    image: string;
    price: number;
    originalPrice: number;
    size: string;
    quantity: number;
}

interface ShippingAddress {
    fullName: string;
    phoneNumber: string;
    address: string;
    addressLine2?: string;
    landmark?: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
}

interface OrderStatusHistory {
    status: OrderStatus;
    note: string;
    changedAt: string;
}

interface Order {
    _id: string;
    items: OrderItem[];
    shippingAddress: ShippingAddress;
    subtotal: number;
    discount: number;
    shippingFee: number;
    totalAmount: number;
    couponCode?: string | null;
    walletMoneyUsed?: number;
    paymentMethod: "COD" | "ONLINE" | "WALLET";
    paymentStatus: PaymentStatus;
    orderStatus: OrderStatus;
    codAdvanceAmount?: number;
    codRemainingAmount?: number;
    onlinePaidAmount?: number;
    createdAt: string;
    expectedDeliveryDate?: string | null;
    shippedAt?: string | null;
    deliveredAt?: string | null;
    courierName?: string | null;
    trackingNumber?: string | null;
    trackingUrl?: string | null;
    statusHistory?: OrderStatusHistory[];
}

type PopupType = "success" | "error" | "info";

interface PopupMessage {
    type: PopupType;
    title: string;
    message: string;
}

interface Pagination {
    totalOrders: number;
    currentPage: number;
    totalPages: number;
    limit: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
}

const STATUSES = [
    "ALL",
    "PENDING",
    "CONFIRMED",
    "PROCESSING",
    "SHIPPED",
    "DELIVERED",
    "COMPLETED",
    "CANCELLED",
    "RETURNED"
];

const DELIVERY_STEPS: {
    status: OrderStatus;
    label: string;
    description: string;
}[] = [
    {
        status: "PENDING",
        label: "Order placed",
        description: "Your order has been received."
    },
    {
        status: "CONFIRMED",
        label: "Order confirmed",
        description: "Your order has been confirmed."
    },
    {
        status: "PROCESSING",
        label: "Processing",
        description: "Your items are being prepared."
    },
    {
        status: "SHIPPED",
        label: "Shipped",
        description: "Your order is on its way."
    },
    {
        status: "DELIVERED",
        label: "Delivered",
        description: "Your order has reached you."
    },
    {
        status: "COMPLETED",
        label: "Completed",
        description: "Your order is complete."
    }
];

const INITIAL_PAGINATION: Pagination = {
    totalOrders: 0,
    currentPage: 1,
    totalPages: 0,
    limit: 10,
    hasNextPage: false,
    hasPrevPage: false
};

const formatPrice = (amount: number) =>
    new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0
    }).format(Number(amount || 0));

const formatDate = (date?: string | Date | null) => {
    if (!date) return "Not available";

    const parsed = new Date(date);

    if (Number.isNaN(parsed.getTime())) return "Not available";

    return parsed.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
};

const formatDateTime = (date?: string | null) => {
    if (!date) return "";

    const parsed = new Date(date);

    if (Number.isNaN(parsed.getTime())) return "";

    return parsed.toLocaleString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit"
    });
};

const getExpectedDeliveryDate = (createdAt: string) => {
    const date = new Date(createdAt);
    date.setDate(date.getDate() + 7);
    return date;
};

const getPayableAmount = (order: Order) =>
    Math.max(
        0,
        Number(order.totalAmount || 0) -
            Number(order.walletMoneyUsed || 0)
    );

const getStatusColor = (status: string) => {
    const colors: Record<string, { background: string; text: string }> = {
        PENDING: { background: "#FFF4D9", text: "#A66B00" },
        CONFIRMED: { background: "#E8F1FF", text: "#2458A6" },
        PROCESSING: { background: "#F1EAFE", text: "#7145B5" },
        SHIPPED: { background: "#E9EDFF", text: "#4656B5" },
        DELIVERED: { background: "#E5F7ED", text: "#16834A" },
        COMPLETED: { background: "#E5F7ED", text: "#16834A" },
        CANCELLED: { background: "#FDE8E8", text: "#C13939" },
        RETURNED: { background: "#FFF0E5", text: "#B45C20" },
        PAID: { background: "#E5F7ED", text: "#16834A" },
        PARTIALLY_PAID: { background: "#FFF4D9", text: "#A66B00" },
        FAILED: { background: "#FDE8E8", text: "#C13939" },
        REFUNDED: { background: "#FFF0E5", text: "#B45C20" }
    };

    return colors[status] || {
        background: "#F1F1EF",
        text: "#666666"
    };
};

const getStatusIcon = (status: OrderStatus) => {
    switch (status) {
        case "SHIPPED":
            return "car-outline";
        case "DELIVERED":
        case "COMPLETED":
            return "checkmark-circle-outline";
        case "CANCELLED":
        case "RETURNED":
            return "close-circle-outline";
        case "CONFIRMED":
            return "checkmark-done-outline";
        case "PROCESSING":
            return "time-outline";
        default:
            return "cube-outline";
    }
};

const canCancel = (status: OrderStatus) =>
    ["PENDING", "CONFIRMED", "PROCESSING"].includes(status);

export default function MyOrdersScreen() {
    const { accessToken, isAuthenticated, isLoading: authLoading } = useAuth();

    const [orders, setOrders] = useState<Order[]>([]);
    const [pagination, setPagination] =
        useState<Pagination>(INITIAL_PAGINATION);

    const [page, setPage] = useState(1);
    const [selectedStatus, setSelectedStatus] = useState("ALL");
    const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");

    const [cancelModalVisible, setCancelModalVisible] = useState(false);
    const [cancelReason, setCancelReason] = useState("");
    const [cancelling, setCancelling] = useState(false);
    const [popup, setPopup] = useState<PopupMessage | null>(null);

    const showPopup = useCallback(
        (type: PopupType, title: string, message: string) => {
            setPopup({ type, title, message });
        },
        []
    );

    const authHeaders = useMemo(
        () => ({
            Authorization: `Bearer ${accessToken}`
        }),
        [accessToken]
    );

    const fetchOrders = useCallback(
        async (refresh = false) => {
            if (!accessToken) {
                setLoading(false);
                setOrders([]);
                return;
            }

            try {
                if (refresh) {
                    setRefreshing(true);
                } else {
                    setLoading(true);
                }

                setError("");

                const response = await api.get("/orders/my-orders", {
                    params: {
                        page,
                        limit: 10,
                        ...(selectedStatus !== "ALL" && {
                            orderStatus: selectedStatus
                        })
                    },
                    headers: authHeaders
                });

                const fetchedOrders: Order[] =
                    response.data?.data || [];

                setOrders(fetchedOrders);
                setPagination(
                    response.data?.pagination || INITIAL_PAGINATION
                );

                setSelectedOrder((previous) => {
                    if (!previous) return null;

                    return (
                        fetchedOrders.find(
                            (order) => order._id === previous._id
                        ) || previous
                    );
                });
            } catch (err) {
                const message = axios.isAxiosError(err)
                    ? err.response?.data?.message ||
                      "Unable to load your orders."
                    : "Unable to load your orders. Please try again.";

                setError(message);
                showPopup("error", "Couldn't load orders", message);
            } finally {
                setLoading(false);
                setRefreshing(false);
            }
        },
        [accessToken, authHeaders, page, selectedStatus]
    );

    useEffect(() => {
        if (!authLoading) {
            if (!isAuthenticated || !accessToken) {
                setLoading(false);
                setError("Please log in to view your orders.");
                return;
            }

            void fetchOrders();
        }
    }, [authLoading, isAuthenticated, accessToken, fetchOrders]);

    const handleStatusChange = (status: string) => {
        setSelectedStatus(status);
        setPage(1);
        setSelectedOrder(null);
    };

    const openCancelModal = () => {
        setCancelReason("");
        setCancelModalVisible(true);
    };

    const handleCancelOrder = async () => {
        if (!selectedOrder || !accessToken) return;

        if (cancelReason.trim().length < 5) {
            showPopup(
                "info",
                "Reason required",
                "Please enter a cancellation reason with at least 5 characters."
            );
            return;
        }

        try {
            setCancelling(true);

            await api.patch(
                `/orders/${selectedOrder._id}/cancel`,
                { reason: cancelReason.trim() },
                { headers: authHeaders }
            );

            setCancelModalVisible(false);
            setSelectedOrder(null);
            setCancelReason("");

            showPopup(
                "success",
                "Order cancelled",
                "Your cancellation request has been processed successfully."
            );

            await fetchOrders(true);
        } catch (err) {
            const message =
                axios.isAxiosError(err)
                    ? err.response?.data?.message ||
                      "Unable to cancel this order."
                    : "Unable to cancel this order.";

            showPopup("error", "Cancellation failed", message);
        } finally {
            setCancelling(false);
        }
    };

    const openTrackingLink = async (url: string) => {
        try {
            const supported = await Linking.canOpenURL(url);

            if (!supported) {
                showPopup("info", "Invalid tracking link", "Unable to open this tracking link.");
                return;
            }

            await Linking.openURL(url);
        } catch {
            showPopup("error", "Unable to open link", "Something went wrong while opening the tracking link.");
        }
    };

    const totalItems = (order: Order) =>
        order.items.reduce((sum, item) => sum + item.quantity, 0);

    const activeOrders = orders.filter((order) =>
        ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED"].includes(
            order.orderStatus
        )
    ).length;

    const completedOrders = orders.filter((order) =>
        ["DELIVERED", "COMPLETED"].includes(order.orderStatus)
    ).length;

    const renderStatusBadge = (status: string) => {
        const color = getStatusColor(status);

        return (
            <View
                style={[
                    styles.statusBadge,
                    { backgroundColor: color.background }
                ]}
            >
                <Text style={[styles.statusBadgeText, { color: color.text }]}>
                    {status.replace(/_/g, " ")}
                </Text>
            </View>
        );
    };

    const renderOrderCard = ({ item }: { item: Order }) => {
        const walletUsed = Number(item.walletMoneyUsed || 0);

        return (
            <View style={styles.orderCard}>
                <View style={styles.orderCardHeader}>
                    <View style={styles.orderMeta}>
                        <View>
                            <Text style={styles.metaLabel}>ORDER ID</Text>
                            <Text style={styles.metaValue}>
                                #{item._id.slice(-8).toUpperCase()}
                            </Text>
                        </View>

                        <View>
                            <Text style={styles.metaLabel}>ORDER DATE</Text>
                            <Text style={styles.metaValue}>
                                {formatDate(item.createdAt)}
                            </Text>
                        </View>

                        <View>
                            <Text style={styles.metaLabel}>ITEMS</Text>
                            <Text style={styles.metaValue}>
                                {totalItems(item)} item(s)
                            </Text>
                        </View>
                    </View>

                    {renderStatusBadge(item.orderStatus)}
                </View>

                <View style={styles.orderCardBody}>
                    <View style={styles.productImages}>
                        {item.items.slice(0, 3).map((product, index) => (
                            <Image
                                key={`${product.productId}-${index}`}
                                source={{ uri: product.image }}
                                style={[
                                    styles.orderThumbnail,
                                    index > 0 && styles.overlappingThumbnail
                                ]}
                            />
                        ))}

                        {item.items.length > 3 && (
                            <View style={styles.moreImages}>
                                <Text style={styles.moreImagesText}>
                                    +{item.items.length - 3}
                                </Text>
                            </View>
                        )}
                    </View>

                    <View style={styles.orderProductInfo}>
                        <Text style={styles.orderProductName} numberOfLines={2}>
                            {item.items[0]?.name || "Product"}
                            {item.items.length > 1
                                ? ` + ${item.items.length - 1} more`
                                : ""}
                        </Text>

                        <Text style={styles.orderPaymentText}>
                            {item.paymentMethod} ·{" "}
                            {item.paymentStatus.replace(/_/g, " ")}
                        </Text>

                        <Text style={styles.orderAmount}>
                            {formatPrice(getPayableAmount(item))}
                        </Text>

                        <Text style={styles.orderAmountCaption}>
                            Total after wallet deduction
                        </Text>
                    </View>
                </View>

                {walletUsed > 0 && (
                    <View style={styles.walletRow}>
                        <Text style={styles.walletLabel}>Wallet applied</Text>
                        <Text style={styles.walletAmount}>
                            -{formatPrice(walletUsed)}
                        </Text>
                    </View>
                )}

                <Pressable
                    style={styles.detailsButton}
                    onPress={() => setSelectedOrder(item)}
                >
                    <Text style={styles.detailsButtonText}>View details</Text>
                    <Ionicons
                        name="arrow-forward"
                        size={17}
                        color="#FFFFFF"
                    />
                </Pressable>
            </View>
        );
    };

    const renderDeliveryTimeline = (order: Order) => {
        const currentIndex = DELIVERY_STEPS.findIndex(
            (step) => step.status === order.orderStatus
        );

        const isCancelled = order.orderStatus === "CANCELLED";
        const isReturned = order.orderStatus === "RETURNED";

        if (isCancelled || isReturned) {
            const terminalEntry = order.statusHistory?.find(
                (entry) => entry.status === order.orderStatus
            );

            return (
                <View style={styles.terminalCard}>
                    <Ionicons
                        name="close-circle-outline"
                        size={34}
                        color={isCancelled ? "#C13939" : "#B45C20"}
                    />

                    <View style={styles.terminalText}>
                        <Text style={styles.sectionTitle}>
                            {isCancelled ? "Order cancelled" : "Order returned"}
                        </Text>

                        <Text style={styles.secondaryText}>
                            {terminalEntry?.note ||
                                (isCancelled
                                    ? "This order has been cancelled."
                                    : "This order has been returned.")}
                        </Text>

                        {terminalEntry?.changedAt && (
                            <Text style={styles.timelineDate}>
                                {formatDateTime(terminalEntry.changedAt)}
                            </Text>
                        )}
                    </View>
                </View>
            );
        }

        return (
            <View style={styles.timelineCard}>
                <View style={styles.timelineHeader}>
                    <View>
                        <Text style={styles.sectionEyebrow}>
                            DELIVERY PROGRESS
                        </Text>
                        <Text style={styles.timelineCurrentTitle}>
                            {DELIVERY_STEPS[currentIndex]?.label ||
                                "Order placed"}
                        </Text>
                    </View>

                    {renderStatusBadge(order.orderStatus)}
                </View>

                {DELIVERY_STEPS.map((step, index) => {
                    const historyEntry = order.statusHistory?.find(
                        (entry) => entry.status === step.status
                    );

                    const completed =
                        currentIndex >= index && currentIndex !== -1;

                    const current = currentIndex === index;

                    const eventDate =
                        historyEntry?.changedAt ||
                        (index === 0 ? order.createdAt : null);

                    return (
                        <View key={step.status} style={styles.timelineStep}>
                            <View style={styles.timelineIconColumn}>
                                <View
                                    style={[
                                        styles.timelineIcon,
                                        completed && styles.timelineIconActive
                                    ]}
                                >
                                    <Ionicons
                                        name={
                                            step.status === "SHIPPED"
                                                ? "car-outline"
                                                : step.status === "DELIVERED" ||
                                                    step.status === "COMPLETED"
                                                  ? "checkmark"
                                                  : "cube-outline"
                                        }
                                        size={16}
                                        color={completed ? "#FFFFFF" : "#B9B9B4"}
                                    />
                                </View>

                                {index !== DELIVERY_STEPS.length - 1 && (
                                    <View
                                        style={[
                                            styles.timelineLine,
                                            completed &&
                                                currentIndex > index &&
                                                styles.timelineLineActive
                                        ]}
                                    />
                                )}
                            </View>

                            <View style={styles.timelineContent}>
                                <View style={styles.timelineTitleRow}>
                                    <Text
                                        style={[
                                            styles.timelineStepTitle,
                                            !completed &&
                                                styles.timelineStepInactive
                                        ]}
                                    >
                                        {step.label}
                                    </Text>

                                    {current && (
                                        <Text style={styles.currentLabel}>
                                            CURRENT
                                        </Text>
                                    )}
                                </View>

                                {eventDate && (
                                    <Text style={styles.timelineDate}>
                                        {formatDateTime(eventDate)}
                                    </Text>
                                )}

                                <Text style={styles.timelineDescription}>
                                    {historyEntry?.note || step.description}
                                </Text>
                            </View>
                        </View>
                    );
                })}
            </View>
        );
    };

    const renderPriceRow = (label: string, value: number) => (
        <View style={styles.priceRow} key={label}>
            <Text style={styles.priceRowLabel}>{label}</Text>
            <Text
                style={[
                    styles.priceRowValue,
                    value < 0 && styles.discountText
                ]}
            >
                {value < 0 ? "-" : ""}
                {formatPrice(Math.abs(value))}
            </Text>
        </View>
    );

    const renderOrderDetails = () => {
        if (!selectedOrder) return null;

        const order = selectedOrder;
        const payable = getPayableAmount(order);

        return (
            <Modal
                visible={!!selectedOrder}
                animationType="slide"
                presentationStyle="pageSheet"
                onRequestClose={() => setSelectedOrder(null)}
            >
                <SafeAreaView style={styles.modalSafeArea}>
                    <View style={styles.modalHeader}>
                        <View style={styles.modalHeaderText}>
                            <Text style={styles.modalEyebrow}>
                                A7 FASHION / ORDER DETAILS
                            </Text>
                            <Text style={styles.modalOrderId}>
                                #{order._id.toUpperCase()}
                            </Text>
                        </View>

                        <Pressable
                            style={styles.closeButton}
                            onPress={() => setSelectedOrder(null)}
                        >
                            <Ionicons name="close" size={22} color="#171714" />
                        </Pressable>
                    </View>

                    <ScrollView
                        contentContainerStyle={styles.modalContent}
                        showsVerticalScrollIndicator={false}
                    >
                        <View style={styles.detailSection}>
                            <View style={styles.sectionHeadingRow}>
                                <Text style={styles.sectionTitle}>
                                    Ordered products
                                </Text>
                                <Text style={styles.secondaryText}>
                                    {totalItems(order)} items
                                </Text>
                            </View>

                            {order.items.map((item, index) => (
                                <View
                                    key={`${item.productId}-${index}`}
                                    style={styles.detailProduct}
                                >
                                    <Image
                                        source={{ uri: item.image }}
                                        style={styles.detailProductImage}
                                    />

                                    <View style={styles.detailProductInfo}>
                                        <Text style={styles.detailProductName}>
                                            {item.name}
                                        </Text>
                                        <Text style={styles.secondaryText}>
                                            Size: {item.size}
                                        </Text>
                                        <Text style={styles.secondaryText}>
                                            Quantity: {item.quantity}
                                        </Text>
                                        <Text style={styles.detailProductPrice}>
                                            {formatPrice(
                                                item.price * item.quantity
                                            )}
                                        </Text>
                                    </View>
                                </View>
                            ))}
                        </View>

                        <View style={styles.detailSection}>
                            <Text style={styles.sectionTitle}>
                                Delivery address
                            </Text>

                            <View style={styles.addressCard}>
                                <Text style={styles.addressName}>
                                    {order.shippingAddress.fullName}
                                </Text>
                                <Text style={styles.addressText}>
                                    {order.shippingAddress.address}
                                </Text>

                                {!!order.shippingAddress.addressLine2 && (
                                    <Text style={styles.addressText}>
                                        {order.shippingAddress.addressLine2}
                                    </Text>
                                )}

                                {!!order.shippingAddress.landmark && (
                                    <Text style={styles.addressText}>
                                        Landmark: {order.shippingAddress.landmark}
                                    </Text>
                                )}

                                <Text style={styles.addressText}>
                                    {order.shippingAddress.city},{" "}
                                    {order.shippingAddress.state} -{" "}
                                    {order.shippingAddress.postalCode}
                                </Text>
                                <Text style={styles.addressText}>
                                    {order.shippingAddress.country}
                                </Text>
                                <Text style={styles.addressText}>
                                    Phone: {order.shippingAddress.phoneNumber}
                                </Text>
                            </View>
                        </View>

                        <View style={styles.detailSection}>
                            <Text style={styles.sectionTitle}>
                                Payment breakdown
                            </Text>

                            <View style={styles.paymentCard}>
                                {renderPriceRow("Subtotal", order.subtotal)}

                                {order.discount > 0 &&
                                    renderPriceRow(
                                        "Coupon discount",
                                        -order.discount
                                    )}

                                {renderPriceRow(
                                    "Shipping fee",
                                    order.shippingFee
                                )}

                                {Number(order.walletMoneyUsed) > 0 &&
                                    renderPriceRow(
                                        "Wallet used",
                                        -Number(order.walletMoneyUsed)
                                    )}

                                <View style={styles.paymentDivider} />

                                {renderPriceRow(
                                    "Original order total",
                                    order.totalAmount
                                )}

                                <View style={styles.payableRow}>
                                    <Text style={styles.payableLabel}>
                                        Total payable after wallet
                                    </Text>
                                    <Text style={styles.payableAmount}>
                                        {formatPrice(payable)}
                                    </Text>
                                </View>

                                <View style={styles.paymentDivider} />

                                <Text style={styles.sectionEyebrow}>
                                    PAYMENT DETAILS
                                </Text>

                                <View style={styles.paymentDetailRow}>
                                    <Text style={styles.secondaryText}>
                                        Payment method
                                    </Text>
                                    <Text style={styles.paymentDetailValue}>
                                        {order.paymentMethod}
                                    </Text>
                                </View>

                                <View style={styles.paymentDetailRow}>
                                    <Text style={styles.secondaryText}>
                                        Payment status
                                    </Text>
                                    {renderStatusBadge(order.paymentStatus)}
                                </View>

                                {order.paymentMethod === "COD" && (
                                    <View style={styles.paymentExtra}>
                                        {renderPriceRow(
                                            "Advance paid online",
                                            Number(order.codAdvanceAmount || 0)
                                        )}
                                        {renderPriceRow(
                                            "Remaining on delivery",
                                            Number(order.codRemainingAmount || 0)
                                        )}
                                    </View>
                                )}

                                {order.paymentMethod === "ONLINE" && (
                                    <View style={styles.paymentExtra}>
                                        {renderPriceRow(
                                            "Paid online",
                                            Number(order.onlinePaidAmount || 0)
                                        )}
                                    </View>
                                )}

                                {!!order.couponCode && (
                                    <Text style={styles.couponText}>
                                        Coupon applied: {order.couponCode}
                                    </Text>
                                )}
                            </View>
                        </View>

                        <View style={styles.detailSection}>
                            <Text style={styles.sectionTitle}>
                                Delivery tracking
                            </Text>
                            <Text style={styles.secondaryText}>
                                Follow the progress of your order.
                            </Text>

                            {![
                                "DELIVERED",
                                "COMPLETED",
                                "CANCELLED",
                                "RETURNED"
                            ].includes(order.orderStatus) && (
                                <View style={styles.expectedDeliveryCard}>
                                    <Ionicons
                                        name="calendar-outline"
                                        size={24}
                                        color="#16834A"
                                    />
                                    <View style={styles.expectedDeliveryInfo}>
                                        <Text style={styles.expectedDeliveryLabel}>
                                            EXPECTED DELIVERY
                                        </Text>
                                        <Text style={styles.expectedDeliveryDate}>
                                            {formatDate(
                                                order.expectedDeliveryDate ||
                                                    getExpectedDeliveryDate(
                                                        order.createdAt
                                                    )
                                            )}
                                        </Text>
                                        <Text style={styles.expectedDeliveryNote}>
                                            Estimated within 7 days of placing
                                            your order.
                                        </Text>
                                    </View>
                                </View>
                            )}

                            {renderDeliveryTimeline(order)}

                            {[
                                "SHIPPED",
                                "DELIVERED",
                                "COMPLETED"
                            ].includes(order.orderStatus) && (
                                <View style={styles.shipmentCard}>
                                    <Text style={styles.sectionEyebrow}>
                                        SHIPMENT INFORMATION
                                    </Text>

                                    {!!order.courierName && (
                                        <View style={styles.shipmentRow}>
                                            <Text style={styles.secondaryText}>
                                                Courier
                                            </Text>
                                            <Text style={styles.shipmentValue}>
                                                {order.courierName}
                                            </Text>
                                        </View>
                                    )}

                                    {!!order.trackingNumber && (
                                        <View style={styles.shipmentRow}>
                                            <Text style={styles.secondaryText}>
                                                Tracking number
                                            </Text>
                                            <Text style={styles.shipmentValue}>
                                                {order.trackingNumber}
                                            </Text>
                                        </View>
                                    )}

                                    {!!order.shippedAt && (
                                        <View style={styles.shipmentRow}>
                                            <Text style={styles.secondaryText}>
                                                Shipped on
                                            </Text>
                                            <Text style={styles.shipmentValue}>
                                                {formatDate(order.shippedAt)}
                                            </Text>
                                        </View>
                                    )}

                                    {!!order.deliveredAt && (
                                        <View style={styles.shipmentRow}>
                                            <Text style={styles.secondaryText}>
                                                Delivered on
                                            </Text>
                                            <Text style={styles.shipmentValue}>
                                                {formatDate(order.deliveredAt)}
                                            </Text>
                                        </View>
                                    )}

                                    {!!order.trackingUrl ? (
                                        <Pressable
                                            style={styles.trackingButton}
                                            onPress={() =>
                                                void openTrackingLink(
                                                    order.trackingUrl!
                                                )
                                            }
                                        >
                                            <Text style={styles.trackingButtonText}>
                                                Track your package
                                            </Text>
                                            <Ionicons
                                                name="open-outline"
                                                size={17}
                                                color="#FFFFFF"
                                            />
                                        </Pressable>
                                    ) : (
                                        <Text style={styles.secondaryText}>
                                            Shipment tracking details are not
                                            available yet.
                                        </Text>
                                    )}
                                </View>
                            )}
                        </View>

                        {!!order.statusHistory?.length && (
                            <View style={styles.detailSection}>
                                <Text style={styles.sectionTitle}>
                                    Status history
                                </Text>

                                {[...order.statusHistory]
                                    .sort(
                                        (a, b) =>
                                            new Date(b.changedAt).getTime() -
                                            new Date(a.changedAt).getTime()
                                    )
                                    .map((entry, index) => (
                                        <View
                                            key={`${entry.status}-${entry.changedAt}-${index}`}
                                            style={styles.historyItem}
                                        >
                                            <View
                                                style={[
                                                    styles.historyIcon,
                                                    {
                                                        backgroundColor:
                                                            getStatusColor(
                                                                entry.status
                                                            ).background
                                                    }
                                                ]}
                                            >
                                                <Ionicons
                                                    name={getStatusIcon(
                                                        entry.status
                                                    )}
                                                    size={17}
                                                    color={
                                                        getStatusColor(
                                                            entry.status
                                                        ).text
                                                    }
                                                />
                                            </View>

                                            <View style={styles.historyContent}>
                                                <Text style={styles.historyTitle}>
                                                    {entry.status.replace(
                                                        /_/g,
                                                        " "
                                                    )}
                                                </Text>
                                                <Text style={styles.timelineDate}>
                                                    {formatDateTime(
                                                        entry.changedAt
                                                    )}
                                                </Text>
                                                {!!entry.note && (
                                                    <Text style={styles.secondaryText}>
                                                        {entry.note}
                                                    </Text>
                                                )}
                                            </View>
                                        </View>
                                    ))}
                            </View>
                        )}

                        <View style={styles.detailSection}>
                            <Text style={styles.sectionTitle}>
                                Order information
                            </Text>

                            <View style={styles.orderInformationCard}>
                                <View
                                    style={[
                                        styles.historyIcon,
                                        {
                                            backgroundColor:
                                                getStatusColor(order.orderStatus)
                                                    .background
                                        }
                                    ]}
                                >
                                    <Ionicons
                                        name={getStatusIcon(order.orderStatus)}
                                        size={20}
                                        color={
                                            getStatusColor(order.orderStatus).text
                                        }
                                    />
                                </View>

                                <View>
                                    <Text style={styles.orderInformationStatus}>
                                        {order.orderStatus}
                                    </Text>
                                    <Text style={styles.timelineDate}>
                                        Ordered on {formatDate(order.createdAt)}
                                    </Text>
                                </View>
                            </View>
                        </View>

                        {canCancel(order.orderStatus) && (
                            <View style={styles.cancelSection}>
                                <Text style={styles.cancelHeading}>
                                    Cancel order
                                </Text>
                                <Text style={styles.secondaryText}>
                                    You can request cancellation before your
                                    order is shipped.
                                </Text>

                                <Pressable
                                    style={styles.cancelButton}
                                    onPress={openCancelModal}
                                >
                                    <Text style={styles.cancelButtonText}>
                                        Cancel this order
                                    </Text>
                                </Pressable>
                            </View>
                        )}
                    </ScrollView>
                </SafeAreaView>
            </Modal>
        );
    };

    if (authLoading || loading) {
        return (
            <SafeAreaView style={styles.centerScreen}>
                <ActivityIndicator size="large" color="#171714" />
                <Text style={styles.loadingText}>Loading your orders...</Text>
            </SafeAreaView>
        );
    }

    if (!isAuthenticated) {
        return (
            <SafeAreaView style={styles.centerScreen}>
                <Ionicons
                    name="person-circle-outline"
                    size={58}
                    color="#BDBDB8"
                />
                <Text style={styles.emptyTitle}>Login required</Text>
                <Text style={styles.emptyDescription}>
                    Please log in to view and track your orders.
                </Text>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.safeArea} edges={["top"]}>
            <View style={styles.header}>
                <View>
                    <Text style={styles.headerEyebrow}>
                        A7 FASHION / ACCOUNT
                    </Text>
                    <Text style={styles.headerTitle}>
                        My Orders<Text style={styles.headerDot}>.</Text>
                    </Text>
                    <Text style={styles.headerSubtitle}>
                        Track your orders and purchases.
                    </Text>
                </View>

                <Pressable
                    style={styles.refreshButton}
                    onPress={() => void fetchOrders(true)}
                    disabled={refreshing}
                >
                    <Ionicons
                        name="refresh"
                        size={19}
                        color="#171714"
                    />
                </Pressable>
            </View>

            <ScrollView
                showsVerticalScrollIndicator={false}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={() => void fetchOrders(true)}
                        tintColor="#171714"
                    />
                }
            >
                <View style={styles.statsGrid}>
                    <View style={styles.statCard}>
                        <Ionicons
                            name="cube-outline"
                            size={22}
                            color="#8C8C85"
                        />
                        <Text style={styles.statNumber}>
                            {pagination.totalOrders}
                        </Text>
                        <Text style={styles.statLabel}>Total orders</Text>
                    </View>

                    <View style={styles.statCard}>
                        <Ionicons
                            name="time-outline"
                            size={22}
                            color="#8C8C85"
                        />
                        <Text style={styles.statNumber}>{activeOrders}</Text>
                        <Text style={styles.statLabel}>Active on this page</Text>
                    </View>

                    <View style={styles.statCard}>
                        <Ionicons
                            name="checkmark-circle-outline"
                            size={22}
                            color="#8C8C85"
                        />
                        <Text style={styles.statNumber}>
                            {completedOrders}
                        </Text>
                        <Text style={styles.statLabel}>
                            Completed on this page
                        </Text>
                    </View>
                </View>

                <View style={styles.filterSection}>
                    <Text style={styles.filterHeading}>FILTER ORDERS</Text>
                    <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={styles.filterList}
                    >
                        {STATUSES.map((status) => {
                            const active = selectedStatus === status;

                            return (
                                <Pressable
                                    key={status}
                                    onPress={() => handleStatusChange(status)}
                                    style={[
                                        styles.filterButton,
                                        active && styles.filterButtonActive
                                    ]}
                                >
                                    <Text
                                        style={[
                                            styles.filterButtonText,
                                            active &&
                                                styles.filterButtonTextActive
                                        ]}
                                    >
                                        {status === "ALL"
                                            ? "All orders"
                                            : status.replace(/_/g, " ")}
                                    </Text>
                                </Pressable>
                            );
                        })}
                    </ScrollView>
                </View>

                {!!error && (
                    <View style={styles.errorCard}>
                        <Ionicons
                            name="alert-circle-outline"
                            size={30}
                            color="#C13939"
                        />
                        <Text style={styles.errorText}>{error}</Text>
                        <Pressable
                            style={styles.retryButton}
                            onPress={() => void fetchOrders()}
                        >
                            <Text style={styles.retryButtonText}>
                                Try again
                            </Text>
                        </Pressable>
                    </View>
                )}

                {!error && orders.length === 0 && (
                    <View style={styles.emptyCard}>
                        <Ionicons
                            name="cube-outline"
                            size={48}
                            color="#D0D0CA"
                        />
                        <Text style={styles.emptyTitle}>No orders found</Text>
                        <Text style={styles.emptyDescription}>
                            Your purchases will appear here.
                        </Text>
                    </View>
                )}

                {!error && orders.length > 0 && (
                    <View style={styles.ordersList}>
                        {orders.map((order) => (
                            <View key={order._id}>
                                {renderOrderCard({ item: order })}
                            </View>
                        ))}
                    </View>
                )}

                {!error && orders.length > 0 && (
                    <View style={styles.pagination}>
                        <Text style={styles.paginationText}>
                            Page {pagination.currentPage} of{" "}
                            {Math.max(1, pagination.totalPages)}
                        </Text>

                        <View style={styles.paginationButtons}>
                            <Pressable
                                disabled={!pagination.hasPrevPage}
                                onPress={() =>
                                    setPage((previous) =>
                                        Math.max(1, previous - 1)
                                    )
                                }
                                style={[
                                    styles.pageButton,
                                    !pagination.hasPrevPage &&
                                        styles.pageButtonDisabled
                                ]}
                            >
                                <Ionicons
                                    name="chevron-back"
                                    size={19}
                                    color="#171714"
                                />
                            </Pressable>

                            <Pressable
                                disabled={!pagination.hasNextPage}
                                onPress={() =>
                                    setPage((previous) => previous + 1)
                                }
                                style={[
                                    styles.pageButton,
                                    !pagination.hasNextPage &&
                                        styles.pageButtonDisabled
                                ]}
                            >
                                <Ionicons
                                    name="chevron-forward"
                                    size={19}
                                    color="#171714"
                                />
                            </Pressable>
                        </View>
                    </View>
                )}

                <View style={styles.bottomSpacing} />
            </ScrollView>

            {renderOrderDetails()}

            <Modal
                visible={cancelModalVisible}
                transparent
                animationType="fade"
                onRequestClose={() => setCancelModalVisible(false)}
            >
                <View style={styles.cancelModalOverlay}>
                    <View style={styles.cancelModal}>
                        <View style={styles.cancelModalHeader}>
                            <Text style={styles.cancelModalTitle}>
                                Cancel order
                            </Text>

                            <Pressable
                                onPress={() =>
                                    setCancelModalVisible(false)
                                }
                            >
                                <Ionicons
                                    name="close"
                                    size={23}
                                    color="#171714"
                                />
                            </Pressable>
                        </View>

                        <Text style={styles.cancelModalDescription}>
                            Tell us why you want to cancel this order.
                        </Text>

                        <TextInput
                            value={cancelReason}
                            onChangeText={setCancelReason}
                            placeholder="Enter your reason..."
                            placeholderTextColor="#A0A09A"
                            multiline
                            textAlignVertical="top"
                            maxLength={500}
                            style={styles.cancelInput}
                        />

                        <Text style={styles.cancelCharacterCount}>
                            {cancelReason.length}/500
                        </Text>

                        <Pressable
                            disabled={
                                cancelling ||
                                cancelReason.trim().length < 5
                            }
                            onPress={() => void handleCancelOrder()}
                            style={[
                                styles.confirmCancelButton,
                                (cancelling ||
                                    cancelReason.trim().length < 5) &&
                                    styles.confirmCancelButtonDisabled
                            ]}
                        >
                            {cancelling ? (
                                <ActivityIndicator color="#FFFFFF" />
                            ) : (
                                <Text style={styles.confirmCancelText}>
                                    Confirm cancellation
                                </Text>
                            )}
                        </Pressable>

                        <Pressable
                            style={styles.keepOrderButton}
                            onPress={() => setCancelModalVisible(false)}
                        >
                            <Text style={styles.keepOrderText}>
                                Keep my order
                            </Text>
                        </Pressable>
                    </View>
                </View>
            </Modal>

            <Modal
                visible={!!popup}
                transparent
                animationType="fade"
                statusBarTranslucent
                onRequestClose={() => setPopup(null)}
            >
                <View style={styles.popupOverlay}>
                    <View style={styles.popupCard}>
                        <View
                            style={[
                                styles.popupIcon,
                                popup?.type === "success" && styles.popupIconSuccess,
                                popup?.type === "error" && styles.popupIconError,
                                popup?.type === "info" && styles.popupIconInfo
                            ]}
                        >
                            <Ionicons
                                name={
                                    popup?.type === "success"
                                        ? "checkmark-circle"
                                        : popup?.type === "error"
                                          ? "alert-circle"
                                          : "information-circle"
                                }
                                size={30}
                                color={
                                    popup?.type === "success"
                                        ? "#16834A"
                                        : popup?.type === "error"
                                          ? "#C13939"
                                          : "#A66B00"
                                }
                            />
                        </View>

                        <Text style={styles.popupTitle}>{popup?.title}</Text>
                        <Text style={styles.popupMessage}>{popup?.message}</Text>

                        <Pressable
                            style={styles.popupButton}
                            onPress={() => setPopup(null)}
                        >
                            <Text style={styles.popupButtonText}>Okay</Text>
                        </Pressable>
                    </View>
                </View>
            </Modal>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
        backgroundColor: "#FAFAF8"
    },
    centerScreen: {
        flex: 1,
        backgroundColor: "#FAFAF8",
        justifyContent: "center",
        alignItems: "center",
        padding: 28
    },
    loadingText: {
        marginTop: 14,
        color: "#777770",
        fontSize: 13
    },
    header: {
        paddingHorizontal: 20,
        paddingTop: 15,
        paddingBottom: 23,
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center"
    },
    headerEyebrow: {
        color: "#92928B",
        fontSize: 9,
        fontWeight: "800",
        letterSpacing: 2
    },
    headerTitle: {
        color: "#171714",
        fontSize: 34,
        fontWeight: "700",
        letterSpacing: -1.5,
        marginTop: 8
    },
    headerDot: {
        color: "#BDBDB6"
    },
    headerSubtitle: {
        color: "#85857E",
        fontSize: 12,
        marginTop: 6
    },
    refreshButton: {
        width: 43,
        height: 43,
        backgroundColor: "#FFFFFF",
        borderWidth: 1,
        borderColor: "#E8E8E3",
        alignItems: "center",
        justifyContent: "center"
    },
    statsGrid: {
        flexDirection: "row",
        paddingHorizontal: 16,
        gap: 9
    },
    statCard: {
        flex: 1,
        minHeight: 112,
        backgroundColor: "#FFFFFF",
        borderWidth: 1,
        borderColor: "#EAEAE5",
        padding: 12,
        justifyContent: "space-between"
    },
    statNumber: {
        color: "#171714",
        fontSize: 24,
        fontWeight: "700",
        marginTop: 8
    },
    statLabel: {
        color: "#888880",
        fontSize: 9,
        lineHeight: 13,
        marginTop: 3
    },
    filterSection: {
        marginTop: 28
    },
    filterHeading: {
        marginHorizontal: 20,
        marginBottom: 12,
        color: "#96968F",
        fontSize: 9,
        fontWeight: "800",
        letterSpacing: 1.7
    },
    filterList: {
        paddingHorizontal: 16,
        gap: 8,
        paddingBottom: 5
    },
    filterButton: {
        paddingHorizontal: 14,
        paddingVertical: 11,
        backgroundColor: "#FFFFFF",
        borderWidth: 1,
        borderColor: "#E8E8E3"
    },
    filterButtonActive: {
        backgroundColor: "#171714",
        borderColor: "#171714"
    },
    filterButtonText: {
        color: "#777770",
        fontSize: 9,
        fontWeight: "800",
        letterSpacing: 0.5
    },
    filterButtonTextActive: {
        color: "#FFFFFF"
    },
    ordersList: {
        paddingHorizontal: 16,
        paddingTop: 12,
        gap: 13
    },
    orderCard: {
        backgroundColor: "#FFFFFF",
        borderWidth: 1,
        borderColor: "#E8E8E3"
    },
    orderCardHeader: {
        padding: 15,
        borderBottomWidth: 1,
        borderBottomColor: "#EEEEEA",
        gap: 14
    },
    orderMeta: {
        flexDirection: "row",
        justifyContent: "space-between",
        gap: 8
    },
    metaLabel: {
        color: "#999991",
        fontSize: 8,
        fontWeight: "800",
        letterSpacing: 1
    },
    metaValue: {
        color: "#171714",
        fontSize: 11,
        fontWeight: "700",
        marginTop: 5
    },
    statusBadge: {
        alignSelf: "flex-start",
        paddingHorizontal: 9,
        paddingVertical: 6
    },
    statusBadgeText: {
        fontSize: 8,
        fontWeight: "800",
        letterSpacing: 0.6
    },
    orderCardBody: {
        flexDirection: "row",
        alignItems: "center",
        padding: 15,
        gap: 13
    },
    productImages: {
        flexDirection: "row",
        alignItems: "center"
    },
    orderThumbnail: {
        width: 43,
        height: 54,
        backgroundColor: "#F0F0EC",
        borderWidth: 2,
        borderColor: "#FFFFFF"
    },
    overlappingThumbnail: {
        marginLeft: -15
    },
    moreImages: {
        width: 43,
        height: 54,
        marginLeft: -15,
        borderWidth: 2,
        borderColor: "#FFFFFF",
        backgroundColor: "#EEEEEA",
        alignItems: "center",
        justifyContent: "center"
    },
    moreImagesText: {
        color: "#171714",
        fontSize: 10,
        fontWeight: "800"
    },
    orderProductInfo: {
        flex: 1,
        minWidth: 0
    },
    orderProductName: {
        color: "#171714",
        fontSize: 12,
        fontWeight: "700"
    },
    orderPaymentText: {
        color: "#96968F",
        fontSize: 9,
        marginTop: 5
    },
    orderAmount: {
        color: "#171714",
        fontSize: 18,
        fontWeight: "800",
        marginTop: 8
    },
    orderAmountCaption: {
        color: "#A0A098",
        fontSize: 8,
        marginTop: 2
    },
    walletRow: {
        borderTopWidth: 1,
        borderTopColor: "#EEEEEA",
        paddingHorizontal: 15,
        paddingVertical: 11,
        flexDirection: "row",
        justifyContent: "space-between"
    },
    walletLabel: {
        color: "#777770",
        fontSize: 10
    },
    walletAmount: {
        color: "#16834A",
        fontSize: 11,
        fontWeight: "800"
    },
    detailsButton: {
        marginHorizontal: 15,
        marginBottom: 15,
        backgroundColor: "#171714",
        minHeight: 45,
        flexDirection: "row",
        justifyContent: "center",
        alignItems: "center",
        gap: 10
    },
    detailsButtonText: {
        color: "#FFFFFF",
        fontSize: 11,
        fontWeight: "800"
    },
    pagination: {
        marginHorizontal: 16,
        marginTop: 18,
        padding: 14,
        backgroundColor: "#FFFFFF",
        borderWidth: 1,
        borderColor: "#E8E8E3",
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center"
    },
    paginationText: {
        color: "#898981",
        fontSize: 10
    },
    paginationButtons: {
        flexDirection: "row",
        gap: 8
    },
    pageButton: {
        width: 37,
        height: 37,
        borderWidth: 1,
        borderColor: "#E8E8E3",
        alignItems: "center",
        justifyContent: "center"
    },
    pageButtonDisabled: {
        opacity: 0.3
    },
    emptyCard: {
        marginHorizontal: 16,
        marginTop: 20,
        paddingVertical: 55,
        paddingHorizontal: 20,
        backgroundColor: "#FFFFFF",
        borderWidth: 1,
        borderColor: "#E8E8E3",
        alignItems: "center"
    },
    emptyTitle: {
        color: "#171714",
        fontSize: 18,
        fontWeight: "700",
        marginTop: 15
    },
    emptyDescription: {
        color: "#92928B",
        fontSize: 12,
        textAlign: "center",
        marginTop: 7,
        lineHeight: 19
    },
    errorCard: {
        marginHorizontal: 16,
        marginTop: 20,
        padding: 25,
        backgroundColor: "#FFFFFF",
        borderWidth: 1,
        borderColor: "#E8E8E3",
        alignItems: "center"
    },
    errorText: {
        color: "#55554F",
        fontSize: 12,
        textAlign: "center",
        marginTop: 12
    },
    retryButton: {
        backgroundColor: "#171714",
        paddingHorizontal: 22,
        paddingVertical: 12,
        marginTop: 18
    },
    retryButtonText: {
        color: "#FFFFFF",
        fontSize: 11,
        fontWeight: "800"
    },
    bottomSpacing: {
        height: 35
    },
    modalSafeArea: {
        flex: 1,
        backgroundColor: "#FFFFFF"
    },
    modalHeader: {
        paddingHorizontal: 20,
        paddingVertical: 15,
        borderBottomWidth: 1,
        borderBottomColor: "#EEEEEA",
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center"
    },
    modalHeaderText: {
        flex: 1
    },
    modalEyebrow: {
        color: "#96968F",
        fontSize: 8,
        fontWeight: "800",
        letterSpacing: 1.5
    },
    modalOrderId: {
        color: "#171714",
        fontSize: 11,
        fontWeight: "800",
        marginTop: 7
    },
    closeButton: {
        width: 38,
        height: 38,
        backgroundColor: "#F2F2EF",
        alignItems: "center",
        justifyContent: "center"
    },
    modalContent: {
        padding: 20,
        paddingBottom: 45
    },
    detailSection: {
        borderBottomWidth: 1,
        borderBottomColor: "#EEEEEA",
        paddingBottom: 23,
        marginBottom: 23
    },
    sectionHeadingRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: 17
    },
    sectionTitle: {
        color: "#171714",
        fontSize: 14,
        fontWeight: "800"
    },
    secondaryText: {
        color: "#898981",
        fontSize: 10,
        lineHeight: 17
    },
    detailProduct: {
        flexDirection: "row",
        gap: 14,
        marginBottom: 17
    },
    detailProductImage: {
        width: 76,
        height: 92,
        backgroundColor: "#F0F0EC"
    },
    detailProductInfo: {
        flex: 1,
        justifyContent: "center",
        gap: 5
    },
    detailProductName: {
        color: "#171714",
        fontSize: 12,
        fontWeight: "700",
        marginBottom: 3
    },
    detailProductPrice: {
        color: "#171714",
        fontSize: 13,
        fontWeight: "800",
        marginTop: 3
    },
    addressCard: {
        backgroundColor: "#FAFAF8",
        padding: 15,
        marginTop: 13
    },
    addressName: {
        color: "#171714",
        fontSize: 12,
        fontWeight: "800",
        marginBottom: 6
    },
    addressText: {
        color: "#777770",
        fontSize: 10,
        lineHeight: 19
    },
    paymentCard: {
        backgroundColor: "#FAFAF8",
        borderWidth: 1,
        borderColor: "#EEEEEA",
        padding: 15,
        marginTop: 13
    },
    priceRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        gap: 12,
        marginBottom: 13
    },
    priceRowLabel: {
        color: "#777770",
        fontSize: 10,
        flex: 1
    },
    priceRowValue: {
        color: "#171714",
        fontSize: 10,
        fontWeight: "700"
    },
    discountText: {
        color: "#16834A"
    },
    paymentDivider: {
        height: 1,
        backgroundColor: "#E7E7E1",
        marginVertical: 12
    },
    payableRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        gap: 10,
        marginTop: 3
    },
    payableLabel: {
        color: "#171714",
        fontSize: 10,
        fontWeight: "800",
        flex: 1
    },
    payableAmount: {
        color: "#171714",
        fontSize: 18,
        fontWeight: "800"
    },
    sectionEyebrow: {
        color: "#999991",
        fontSize: 8,
        fontWeight: "800",
        letterSpacing: 1.4,
        marginBottom: 12
    },
    paymentDetailRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        marginTop: 12
    },
    paymentDetailValue: {
        color: "#171714",
        fontSize: 10,
        fontWeight: "800"
    },
    paymentExtra: {
        borderTopWidth: 1,
        borderTopColor: "#E7E7E1",
        marginTop: 14,
        paddingTop: 14
    },
    couponText: {
        color: "#777770",
        fontSize: 10,
        marginTop: 12
    },
    expectedDeliveryCard: {
        flexDirection: "row",
        gap: 13,
        alignItems: "center",
        backgroundColor: "#EAF7EF",
        padding: 14,
        marginTop: 15,
        marginBottom: 15
    },
    expectedDeliveryInfo: {
        flex: 1
    },
    expectedDeliveryLabel: {
        color: "#16834A",
        fontSize: 8,
        fontWeight: "800",
        letterSpacing: 1
    },
    expectedDeliveryDate: {
        color: "#145D38",
        fontSize: 15,
        fontWeight: "800",
        marginTop: 5
    },
    expectedDeliveryNote: {
        color: "#39805A",
        fontSize: 9,
        marginTop: 4
    },
    timelineCard: {
        backgroundColor: "#FAFAF8",
        borderWidth: 1,
        borderColor: "#EEEEEA",
        padding: 15,
        marginTop: 15
    },
    timelineHeader: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "flex-start",
        gap: 8,
        marginBottom: 25
    },
    timelineCurrentTitle: {
        color: "#171714",
        fontSize: 15,
        fontWeight: "800"
    },
    timelineStep: {
        flexDirection: "row",
        minHeight: 83
    },
    timelineIconColumn: {
        width: 35,
        alignItems: "center"
    },
    timelineIcon: {
        width: 33,
        height: 33,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: "#E0E0DA",
        backgroundColor: "#FFFFFF",
        justifyContent: "center",
        alignItems: "center",
        zIndex: 1
    },
    timelineIconActive: {
        backgroundColor: "#171714",
        borderColor: "#171714"
    },
    timelineLine: {
        width: 2,
        flex: 1,
        backgroundColor: "#E5E5DF",
        marginVertical: -1
    },
    timelineLineActive: {
        backgroundColor: "#171714"
    },
    timelineContent: {
        flex: 1,
        paddingLeft: 11,
        paddingBottom: 20
    },
    timelineTitleRow: {
        flexDirection: "row",
        alignItems: "center",
        flexWrap: "wrap",
        gap: 8
    },
    timelineStepTitle: {
        color: "#171714",
        fontSize: 11,
        fontWeight: "800"
    },
    timelineStepInactive: {
        color: "#A3A39C"
    },
    currentLabel: {
        color: "#16834A",
        fontSize: 7,
        fontWeight: "800",
        letterSpacing: 0.7
    },
    timelineDate: {
        color: "#A0A098",
        fontSize: 9,
        marginTop: 5
    },
    timelineDescription: {
        color: "#8C8C85",
        fontSize: 9,
        lineHeight: 15,
        marginTop: 5
    },
    terminalCard: {
        flexDirection: "row",
        gap: 13,
        backgroundColor: "#FAFAF8",
        borderWidth: 1,
        borderColor: "#EEEEEA",
        padding: 16,
        marginTop: 15
    },
    terminalText: {
        flex: 1
    },
    shipmentCard: {
        borderWidth: 1,
        borderColor: "#E8E8E3",
        padding: 15,
        marginTop: 15
    },
    shipmentRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        gap: 10,
        marginBottom: 14
    },
    shipmentValue: {
        color: "#171714",
        fontSize: 10,
        fontWeight: "800",
        flexShrink: 1,
        textAlign: "right"
    },
    trackingButton: {
        backgroundColor: "#171714",
        minHeight: 46,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 10,
        marginTop: 7
    },
    trackingButtonText: {
        color: "#FFFFFF",
        fontSize: 11,
        fontWeight: "800"
    },
    historyItem: {
        flexDirection: "row",
        gap: 12,
        marginTop: 17
    },
    historyIcon: {
        width: 35,
        height: 35,
        justifyContent: "center",
        alignItems: "center"
    },
    historyContent: {
        flex: 1,
        gap: 4
    },
    historyTitle: {
        color: "#171714",
        fontSize: 11,
        fontWeight: "800"
    },
    orderInformationCard: {
        flexDirection: "row",
        alignItems: "center",
        gap: 13,
        backgroundColor: "#FAFAF8",
        padding: 15,
        marginTop: 13
    },
    orderInformationStatus: {
        color: "#171714",
        fontSize: 12,
        fontWeight: "800"
    },
    cancelSection: {
        paddingBottom: 25
    },
    cancelHeading: {
        color: "#C13939",
        fontSize: 14,
        fontWeight: "800",
        marginBottom: 7
    },
    cancelButton: {
        backgroundColor: "#C13939",
        minHeight: 47,
        alignItems: "center",
        justifyContent: "center",
        marginTop: 15
    },
    cancelButtonText: {
        color: "#FFFFFF",
        fontSize: 11,
        fontWeight: "800"
    },
    cancelModalOverlay: {
        flex: 1,
        backgroundColor: "rgba(0,0,0,0.55)",
        justifyContent: "center",
        padding: 20
    },
    cancelModal: {
        backgroundColor: "#FFFFFF",
        padding: 20
    },
    cancelModalHeader: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center"
    },
    cancelModalTitle: {
        color: "#171714",
        fontSize: 18,
        fontWeight: "800"
    },
    cancelModalDescription: {
        color: "#777770",
        fontSize: 11,
        lineHeight: 18,
        marginTop: 10
    },
    cancelInput: {
        minHeight: 110,
        borderWidth: 1,
        borderColor: "#E3E3DD",
        padding: 13,
        marginTop: 17,
        color: "#171714",
        fontSize: 12
    },
    cancelCharacterCount: {
        color: "#A0A098",
        fontSize: 9,
        textAlign: "right",
        marginTop: 6
    },
    confirmCancelButton: {
        minHeight: 48,
        backgroundColor: "#C13939",
        alignItems: "center",
        justifyContent: "center",
        marginTop: 18
    },
    confirmCancelButtonDisabled: {
        opacity: 0.4
    },
    confirmCancelText: {
        color: "#FFFFFF",
        fontSize: 11,
        fontWeight: "800"
    },
    keepOrderButton: {
        minHeight: 43,
        alignItems: "center",
        justifyContent: "center",
        marginTop: 7
    },
    keepOrderText: {
        color: "#777770",
        fontSize: 11,
        fontWeight: "700"
    },
    popupOverlay: {
        flex: 1,
        backgroundColor: "rgba(0,0,0,0.42)",
        justifyContent: "center",
        alignItems: "center",
        padding: 25
    },
    popupCard: {
        width: "100%",
        maxWidth: 360,
        backgroundColor: "#FFFFFF",
        paddingHorizontal: 24,
        paddingTop: 27,
        paddingBottom: 22,
        alignItems: "center",
        borderWidth: 1,
        borderColor: "#EEEEEA"
    },
    popupIcon: {
        width: 58,
        height: 58,
        borderRadius: 29,
        alignItems: "center",
        justifyContent: "center",
        marginBottom: 16
    },
    popupIconSuccess: {
        backgroundColor: "#E5F7ED"
    },
    popupIconError: {
        backgroundColor: "#FDE8E8"
    },
    popupIconInfo: {
        backgroundColor: "#FFF4D9"
    },
    popupTitle: {
        color: "#171714",
        fontSize: 17,
        fontWeight: "800",
        textAlign: "center"
    },
    popupMessage: {
        color: "#777770",
        fontSize: 12,
        lineHeight: 19,
        textAlign: "center",
        marginTop: 9
    },
    popupButton: {
        width: "100%",
        minHeight: 46,
        backgroundColor: "#171714",
        alignItems: "center",
        justifyContent: "center",
        marginTop: 22
    },
    popupButtonText: {
        color: "#FFFFFF",
        fontSize: 11,
        fontWeight: "800",
        letterSpacing: 0.5
    }
});