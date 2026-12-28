import { useCallback, useEffect, useMemo, useState } from "react";
import type { ElementType } from "react";
import axios from "axios";
import {
    FiActivity,
    FiArrowDownRight,
    FiCalendar,
    FiCheckCircle,
    FiDollarSign,
    FiDownload,
    FiPackage,
    FiRefreshCw,
    FiShoppingBag,
    FiShoppingCart,
    FiTruck,
    FiTrendingUp,
    FiXCircle,
} from "react-icons/fi";
import {
    Area,
    AreaChart,
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    Legend,
    Pie,
    PieChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";

const API_URL = import.meta.env.VITE_PUBLIC_BACKEND?.replace(/\/+$/, "");

type SalesSummary = {
    totalRevenue: number;
    totalOrders: number;
    totalItemsSold: number;
    totalDiscount: number;
    totalShippingFee: number;
    averageOrderValue: number;
    totalOrdersPlaced: number;
};

type DailySale = {
    date: string;
    revenue: number;
    orders: number;
    itemsSold: number;
};

type TopProduct = {
    productId: string;
    name: string;
    image?: string;
    quantitySold: number;
    revenue: number;
};

type StatusItem = {
    status: string;
    count: number;
};

type PaymentItem = {
    method: string;
    count: number;
    revenue: number;
};

type AnalyticsData = {
    period: { startDate: string; endDate: string };
    summary: SalesSummary;
    dailySales: DailySale[];
    topProducts: TopProduct[];
    orderStatusBreakdown: StatusItem[];
    paymentMethodBreakdown: PaymentItem[];
};

const EMPTY_SUMMARY: SalesSummary = {
    totalRevenue: 0,
    totalOrders: 0,
    totalItemsSold: 0,
    totalDiscount: 0,
    totalShippingFee: 0,
    averageOrderValue: 0,
    totalOrdersPlaced: 0,
};

const STATUS_COLORS: Record<string, string> = {
    PENDING: "#D6A84F",
    CONFIRMED: "#8C9CEB",
    PROCESSING: "#9B83D5",
    SHIPPED: "#5D9BD6",
    DELIVERED: "#4FAD83",
    COMPLETED: "#327C61",
    CANCELLED: "#D66D6D",
    RETURNED: "#B978A8",
};

const PAYMENT_COLORS = ["#24241F", "#B69A62", "#7E9C8A", "#9A8BC0"];

const formatCurrency = (value: number) =>
    new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0,
    }).format(Number(value) || 0);

const formatNumber = (value: number) =>
    new Intl.NumberFormat("en-IN").format(Number(value) || 0);

const dateInput = (date: Date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
};

const formatDate = (value: string) =>
    new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
    });

const getErrorMessage = (error: unknown) => {
    if (axios.isAxiosError(error)) {
        return error.response?.data?.message || error.message;
    }
    return "Unable to load sales analytics.";
};

function MetricCard({
    title,
    value,
    detail,
    icon: Icon,
    accent,
    loading,
}: {
    title: string;
    value: string;
    detail: string;
    icon: ElementType;
    accent: string;
    loading: boolean;
}) {
    return (
        <div className="group relative overflow-hidden rounded-[22px] border border-[#e9e7e0] bg-white p-5 shadow-[0_8px_30px_rgba(30,30,20,0.035)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_18px_40px_rgba(30,30,20,0.08)] sm:p-6">
            <div
                className="absolute -right-8 -top-8 h-28 w-28 rounded-full opacity-[0.08] transition duration-500 group-hover:scale-125"
                style={{ background: accent }}
            />
            <div className="relative flex items-start justify-between gap-3">
                <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#929087]">
                        {title}
                    </p>
                    {loading ? (
                        <div className="mt-4 h-8 w-28 animate-pulse rounded-lg bg-[#eeede8]" />
                    ) : (
                        <p className="mt-3 text-[clamp(1.45rem,3vw,2rem)] font-semibold tracking-[-0.055em] text-[#20201c]">
                            {value}
                        </p>
                    )}
                    <p className="mt-2 text-xs text-[#929087]">{detail}</p>
                </div>
                <div
                    className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl"
                    style={{ background: `${accent}18`, color: accent }}
                >
                    <Icon size={19} />
                </div>
            </div>
        </div>
    );
}

function ChartTooltip({
    active,
    payload,
    label,
    currency = false,
}: {
    active?: boolean;
    payload?: Array<{ value: number; name: string; color: string }>;
    label?: string;
    currency?: boolean;
}) {
    if (!active || !payload?.length) return null;

    return (
        <div className="rounded-xl border border-[#e8e5dc] bg-white px-4 py-3 shadow-xl">
            <p className="mb-2 text-xs font-semibold text-[#77766e]">{label}</p>
            {payload.map((item, index) => (
                <p key={`${item.name}-${index}`} className="text-sm font-semibold text-[#24241f]">
                    <span className="mr-2 inline-block h-2 w-2 rounded-full" style={{ background: item.color }} />
                    {item.name}: {currency ? formatCurrency(item.value) : formatNumber(item.value)}
                </p>
            ))}
        </div>
    );
}

export default function Analytics() {
    const today = useMemo(() => new Date(), []);
    const initialStart = useMemo(() => {
        const date = new Date();
        date.setDate(date.getDate() - 29);
        return dateInput(date);
    }, []);

    const [startDate, setStartDate] = useState(initialStart);
    const [endDate, setEndDate] = useState(dateInput(today));
    const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");

    const fetchAnalytics = useCallback(async (refresh = false) => {
        if (!API_URL) {
            setError("Backend URL is missing. Configure VITE_PUBLIC_BACKEND.");
            setLoading(false);
            return;
        }

        try {
            if (refresh) setRefreshing(true);
            else setLoading(true);
            setError("");

            const response = await axios.get(`${API_URL}/admin/analytics/sales`, {
                params: { startDate, endDate },
                withCredentials: true,
            });

            const payload = response.data?.data;
            if (!payload?.summary) {
                throw new Error("The analytics API returned an unexpected response.");
            }

            setAnalytics({
                ...payload,
                summary: { ...EMPTY_SUMMARY, ...payload.summary },
                dailySales: payload.dailySales || [],
                topProducts: payload.topProducts || [],
                orderStatusBreakdown: payload.orderStatusBreakdown || [],
                paymentMethodBreakdown: payload.paymentMethodBreakdown || [],
            });
        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [startDate, endDate]);

    useEffect(() => {
        fetchAnalytics();
    }, [fetchAnalytics]);

    const summary = analytics?.summary || EMPTY_SUMMARY;
    const dailySales = analytics?.dailySales || [];

    const chartData = useMemo(
        () =>
            dailySales.map((item) => ({
                ...item,
                label: formatDate(item.date),
            })),
        [dailySales]
    );

    const statusData = useMemo(
        () =>
            (analytics?.orderStatusBreakdown || []).map((item) => ({
                name: item.status,
                value: item.count,
                color: STATUS_COLORS[item.status] || "#AAA79C",
            })),
        [analytics]
    );

    const paymentData = useMemo(
        () =>
            (analytics?.paymentMethodBreakdown || []).map((item) => ({
                name: item.method,
                value: item.count,
                revenue: item.revenue,
            })),
        [analytics]
    );

    const totalStatusOrders = statusData.reduce((sum, item) => sum + item.value, 0);

    const exportCSV = () => {
        if (!analytics) return;

        const rows = [
            ["Date", "Revenue (INR)", "Orders", "Items sold"],
            ...dailySales.map((item) => [item.date, item.revenue, item.orders, item.itemsSold]),
        ];
        const csv = rows
            .map((row) => row.map((cell) => `"${String(cell ?? "").replace(/"/g, '""')}"`).join(","))
            .join("\n");
        const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const anchor = document.createElement("a");
        anchor.href = url;
        anchor.download = `a7-fashion-sales-${startDate}-to-${endDate}.csv`;
        anchor.click();
        URL.revokeObjectURL(url);
    };

    const setPreset = (days: number) => {
        const end = new Date();
        const start = new Date();
        start.setDate(start.getDate() - (days - 1));
        setStartDate(dateInput(start));
        setEndDate(dateInput(end));
    };

    return (
        <div className="min-h-screen bg-[#f5f4f0] px-4 py-6 text-[#24241f] sm:px-6 lg:px-9 lg:py-9">
            <div className="mx-auto max-w-[1500px]">
                <div className="mb-8 flex flex-col justify-between gap-5 xl:flex-row xl:items-end">
                    <div>
                        <div className="mb-3 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.22em] text-[#a18a59]">
                            <span className="h-px w-7 bg-[#a18a59]" />
                            A7 FASHION / BUSINESS INTELLIGENCE
                        </div>
                        <h1 className="text-3xl font-semibold tracking-[-0.06em] sm:text-4xl">
                            Sales analytics<span className="text-[#b69a62]">.</span>
                        </h1>
                        <p className="mt-2 max-w-xl text-sm leading-6 text-[#85847c]">
                            Track revenue, orders, products and payment performance across your store.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            onClick={exportCSV}
                            disabled={!analytics || loading}
                            className="inline-flex h-11 items-center gap-2 rounded-xl border border-[#dfddd5] bg-white px-4 text-xs font-semibold text-[#4d4c45] transition hover:border-[#b69a62] disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            <FiDownload size={15} />
                            Export CSV
                        </button>
                        <button
                            onClick={() => fetchAnalytics(true)}
                            disabled={refreshing || loading}
                            className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#22221e] px-4 text-xs font-semibold text-white transition hover:bg-[#a18a59] disabled:opacity-60"
                        >
                            <FiRefreshCw className={refreshing ? "animate-spin" : ""} size={15} />
                            {refreshing ? "Refreshing" : "Refresh data"}
                        </button>
                    </div>
                </div>

                <section className="mb-6 rounded-[22px] border border-[#e9e7e0] bg-white p-4 shadow-[0_8px_30px_rgba(30,30,20,0.025)] sm:p-5">
                    <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
                        <div className="flex items-center gap-2">
                            <div className="grid h-9 w-9 place-items-center rounded-xl bg-[#f4f1e9] text-[#a18a59]">
                                <FiCalendar size={16} />
                            </div>
                            <div>
                                <p className="text-xs font-semibold">Reporting period</p>
                                <p className="text-[11px] text-[#99978e]">Choose a date range to update every chart</p>
                            </div>
                        </div>
                        <div className="flex flex-wrap items-end gap-2">
                            <div className="flex gap-1 rounded-xl bg-[#f5f4f0] p-1">
                                {[7, 30, 90].map((days) => (
                                    <button
                                        key={days}
                                        onClick={() => setPreset(days)}
                                        className="rounded-lg px-3 py-2 text-[11px] font-semibold text-[#77766e] transition hover:bg-white hover:text-[#24241f]"
                                    >
                                        {days} days
                                    </button>
                                ))}
                            </div>
                            <label className="flex flex-col gap-1 text-[10px] font-semibold uppercase tracking-wider text-[#99978e]">
                                From
                                <input
                                    type="date"
                                    value={startDate}
                                    max={endDate}
                                    onChange={(event) => setStartDate(event.target.value)}
                                    className="h-10 rounded-xl border border-[#e6e3da] bg-white px-3 text-xs font-medium text-[#33332e] outline-none focus:border-[#b69a62]"
                                />
                            </label>
                            <label className="flex flex-col gap-1 text-[10px] font-semibold uppercase tracking-wider text-[#99978e]">
                                To
                                <input
                                    type="date"
                                    value={endDate}
                                    min={startDate}
                                    max={dateInput(new Date())}
                                    onChange={(event) => setEndDate(event.target.value)}
                                    className="h-10 rounded-xl border border-[#e6e3da] bg-white px-3 text-xs font-medium text-[#33332e] outline-none focus:border-[#b69a62]"
                                />
                            </label>
                        </div>
                    </div>
                </section>

                {error && (
                    <div className="mb-6 flex flex-col justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 sm:flex-row sm:items-center">
                        <div className="flex items-center gap-3 text-sm text-red-700">
                            <FiXCircle size={18} />
                            {error}
                        </div>
                        <button onClick={() => fetchAnalytics()} className="text-xs font-bold text-red-700 underline underline-offset-4">
                            Try again
                        </button>
                    </div>
                )}

                <section className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                    <MetricCard
                        title="Sales revenue"
                        value={formatCurrency(summary.totalRevenue)}
                        detail="Delivered and completed orders"
                        icon={FiDollarSign}
                        accent="#A88B51"
                        loading={loading}
                    />
                    <MetricCard
                        title="Successful orders"
                        value={formatNumber(summary.totalOrders)}
                        detail={`${formatNumber(summary.totalOrdersPlaced)} orders placed in period`}
                        icon={FiShoppingCart}
                        accent="#5D9277"
                        loading={loading}
                    />
                    <MetricCard
                        title="Items sold"
                        value={formatNumber(summary.totalItemsSold)}
                        detail="Units in successful orders"
                        icon={FiPackage}
                        accent="#7187B6"
                        loading={loading}
                    />
                    <MetricCard
                        title="Average order value"
                        value={formatCurrency(summary.averageOrderValue)}
                        detail="Revenue per successful order"
                        icon={FiTrendingUp}
                        accent="#9A7CB4"
                        loading={loading}
                    />
                </section>

                <section className="mb-6 grid gap-4 xl:grid-cols-[1.65fr_1fr]">
                    <div className="rounded-[22px] border border-[#e9e7e0] bg-white p-5 shadow-[0_8px_30px_rgba(30,30,20,0.025)] sm:p-6">
                        <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
                            <div>
                                <p className="text-sm font-semibold">Revenue overview</p>
                                <p className="mt-1 text-xs text-[#99978e]">Daily revenue from delivered and completed orders</p>
                            </div>
                            <div className="rounded-lg bg-[#f4f1e9] px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-[#9b8150]">
                                INR · Daily
                            </div>
                        </div>
                        <div className="h-[290px] w-full">
                            {loading ? (
                                <div className="h-full animate-pulse rounded-xl bg-[#f5f4f0]" />
                            ) : chartData.length ? (
                                <ResponsiveContainer width="100%" height="100%">
                                    <AreaChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                                        <defs>
                                            <linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="0%" stopColor="#B69A62" stopOpacity={0.3} />
                                                <stop offset="95%" stopColor="#B69A62" stopOpacity={0.015} />
                                            </linearGradient>
                                        </defs>
                                        <CartesianGrid stroke="#eeece6" strokeDasharray="3 5" vertical={false} />
                                        <XAxis dataKey="label" tick={{ fill: "#99978e", fontSize: 10 }} axisLine={false} tickLine={false} minTickGap={24} />
                                        <YAxis tickFormatter={(value) => `₹${value >= 1000 ? `${(value / 1000).toFixed(0)}k` : value}`} tick={{ fill: "#99978e", fontSize: 10 }} axisLine={false} tickLine={false} width={48} />
                                        <Tooltip content={<ChartTooltip currency />} />
                                        <Area
                                            type="monotone"
                                            dataKey="revenue"
                                            name="Revenue"
                                            stroke="#A88B51"
                                            strokeWidth={2.5}
                                            fill="url(#revenueFill)"
                                            activeDot={{ r: 5, strokeWidth: 0, fill: "#A88B51" }}
                                            isAnimationActive
                                            animationDuration={1100}
                                        />
                                    </AreaChart>
                                </ResponsiveContainer>
                            ) : (
                                <div className="grid h-full place-items-center text-center text-sm text-[#99978e]">
                                    <div>
                                        <FiActivity className="mx-auto mb-2" size={25} />
                                        No sales recorded for this period.
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="rounded-[22px] border border-[#e9e7e0] bg-white p-5 shadow-[0_8px_30px_rgba(30,30,20,0.025)] sm:p-6">
                        <div className="mb-5">
                            <p className="text-sm font-semibold">Order activity</p>
                            <p className="mt-1 text-xs text-[#99978e]">Successful orders and units sold by day</p>
                        </div>
                        <div className="h-[290px]">
                            {loading ? (
                                <div className="h-full animate-pulse rounded-xl bg-[#f5f4f0]" />
                            ) : chartData.length ? (
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={chartData} margin={{ top: 8, right: 0, left: -18, bottom: 0 }}>
                                        <CartesianGrid stroke="#eeece6" strokeDasharray="3 5" vertical={false} />
                                        <XAxis dataKey="label" tick={{ fill: "#99978e", fontSize: 10 }} axisLine={false} tickLine={false} minTickGap={24} />
                                        <YAxis tick={{ fill: "#99978e", fontSize: 10 }} axisLine={false} tickLine={false} />
                                        <Tooltip content={<ChartTooltip />} />
                                        <Legend iconType="circle" wrapperStyle={{ fontSize: 11, color: "#77766e" }} />
                                        <Bar dataKey="orders" name="Orders" fill="#24241F" radius={[5, 5, 0, 0]} maxBarSize={18} isAnimationActive animationDuration={900} />
                                        <Bar dataKey="itemsSold" name="Items" fill="#B69A62" radius={[5, 5, 0, 0]} maxBarSize={18} isAnimationActive animationDuration={1100} />
                                    </BarChart>
                                </ResponsiveContainer>
                            ) : (
                                <div className="grid h-full place-items-center text-sm text-[#99978e]">No order activity available.</div>
                            )}
                        </div>
                    </div>
                </section>

                <section className="mb-6 grid gap-4 lg:grid-cols-2">
                    <div className="rounded-[22px] border border-[#e9e7e0] bg-white p-5 shadow-[0_8px_30px_rgba(30,30,20,0.025)] sm:p-6">
                        <div className="mb-4">
                            <p className="text-sm font-semibold">Order status breakdown</p>
                            <p className="mt-1 text-xs text-[#99978e]">All orders placed within the selected period</p>
                        </div>
                        {loading ? (
                            <div className="h-[230px] animate-pulse rounded-xl bg-[#f5f4f0]" />
                        ) : statusData.length ? (
                            <div className="grid items-center gap-3 sm:grid-cols-[minmax(0,1fr)_1fr]">
                                <div className="relative h-[230px]">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <PieChart>
                                            <Pie data={statusData} dataKey="value" nameKey="name" innerRadius={62} outerRadius={91} paddingAngle={3} stroke="none" isAnimationActive animationDuration={1000}>
                                                {statusData.map((item) => <Cell key={item.name} fill={item.color} />)}
                                            </Pie>
                                            <Tooltip content={<ChartTooltip />} />
                                        </PieChart>
                                    </ResponsiveContainer>
                                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                                        <span className="text-2xl font-semibold tracking-tight">{formatNumber(totalStatusOrders)}</span>
                                        <span className="text-[10px] uppercase tracking-wider text-[#99978e]">Total orders</span>
                                    </div>
                                </div>
                                <div className="space-y-3">
                                    {statusData.map((item) => (
                                        <div key={item.name} className="flex items-center justify-between gap-3 text-xs">
                                            <span className="flex min-w-0 items-center gap-2 text-[#77766e]">
                                                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: item.color }} />
                                                <span className="truncate">{item.name}</span>
                                            </span>
                                            <span className="font-semibold text-[#292923]">{formatNumber(item.value)}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ) : (
                            <div className="grid h-[230px] place-items-center text-sm text-[#99978e]">No order statuses available.</div>
                        )}
                    </div>

                    <div className="rounded-[22px] border border-[#e9e7e0] bg-white p-5 shadow-[0_8px_30px_rgba(30,30,20,0.025)] sm:p-6">
                        <div className="mb-4">
                            <p className="text-sm font-semibold">Payment methods</p>
                            <p className="mt-1 text-xs text-[#99978e]">Successful orders by payment method</p>
                        </div>
                        {loading ? (
                            <div className="h-[230px] animate-pulse rounded-xl bg-[#f5f4f0]" />
                        ) : paymentData.length ? (
                            <div className="grid items-center gap-3 sm:grid-cols-[minmax(0,1fr)_1fr]">
                                <div className="h-[230px]">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <PieChart>
                                            <Pie data={paymentData} dataKey="value" nameKey="name" innerRadius={62} outerRadius={91} paddingAngle={4} stroke="none" isAnimationActive animationDuration={1000}>
                                                {paymentData.map((item, index) => <Cell key={item.name} fill={PAYMENT_COLORS[index % PAYMENT_COLORS.length]} />)}
                                            </Pie>
                                            <Tooltip content={<ChartTooltip />} />
                                        </PieChart>
                                    </ResponsiveContainer>
                                </div>
                                <div className="space-y-4">
                                    {paymentData.map((item, index) => (
                                        <div key={item.name}>
                                            <div className="mb-1 flex items-center justify-between gap-2 text-xs">
                                                <span className="flex items-center gap-2 text-[#77766e]">
                                                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: PAYMENT_COLORS[index % PAYMENT_COLORS.length] }} />
                                                    {item.name}
                                                </span>
                                                <span className="font-semibold">{formatNumber(item.value)}</span>
                                            </div>
                                            <p className="pl-4 text-[11px] text-[#99978e]">{formatCurrency(item.revenue)}</p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ) : (
                            <div className="grid h-[230px] place-items-center text-sm text-[#99978e]">No payment data available.</div>
                        )}
                    </div>
                </section>

                <section className="mb-6 grid gap-4 xl:grid-cols-[1.4fr_1fr]">
                    <div className="overflow-hidden rounded-[22px] border border-[#e9e7e0] bg-white shadow-[0_8px_30px_rgba(30,30,20,0.025)]">
                        <div className="flex items-center justify-between gap-3 border-b border-[#efede7] px-5 py-5 sm:px-6">
                            <div>
                                <p className="text-sm font-semibold">Top-selling products</p>
                                <p className="mt-1 text-xs text-[#99978e]">Ranked by units sold in this period</p>
                            </div>
                            <span className="rounded-lg bg-[#f4f1e9] px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-[#9b8150]">Top 10</span>
                        </div>
                        <div className="divide-y divide-[#f0eee9]">
                            {loading ? (
                                <div className="space-y-4 p-6">
                                    {[1, 2, 3, 4].map((item) => <div key={item} className="h-12 animate-pulse rounded-lg bg-[#f5f4f0]" />)}
                                </div>
                            ) : analytics?.topProducts.length ? (
                                analytics.topProducts.map((product, index) => {
                                    const maxQuantity = analytics.topProducts[0]?.quantitySold || 1;
                                    const width = Math.max(5, (product.quantitySold / maxQuantity) * 100);
                                    return (
                                        <div key={product.productId || product.name} className="flex items-center gap-3 px-5 py-4 sm:px-6">
                                            <span className="w-5 text-xs font-semibold text-[#aaa79d]">{String(index + 1).padStart(2, "0")}</span>
                                            <div className="h-11 w-11 shrink-0 overflow-hidden rounded-xl bg-[#f2f1ec]">
                                                {product.image ? (
                                                    <img src={product.image} alt={product.name} className="h-full w-full object-cover" />
                                                ) : (
                                                    <div className="grid h-full place-items-center text-[#aaa79d]"><FiShoppingBag size={17} /></div>
                                                )}
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <p className="truncate text-xs font-semibold text-[#33332e]">{product.name}</p>
                                                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#f0eee9]">
                                                    <div className="h-full rounded-full bg-[#b69a62] transition-all duration-1000" style={{ width: `${width}%` }} />
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                <p className="text-xs font-semibold">{formatNumber(product.quantitySold)} sold</p>
                                                <p className="mt-1 text-[10px] text-[#99978e]">{formatCurrency(product.revenue)}</p>
                                            </div>
                                        </div>
                                    );
                                })
                            ) : (
                                <div className="grid min-h-48 place-items-center text-sm text-[#99978e]">No product sales in this period.</div>
                            )}
                        </div>
                    </div>

                    <div className="rounded-[22px] border border-[#e9e7e0] bg-[#22221e] p-5 text-white shadow-[0_8px_30px_rgba(30,30,20,0.08)] sm:p-6">
                        <div className="flex items-center justify-between">
                            <div className="grid h-10 w-10 place-items-center rounded-xl bg-white/10 text-[#d2b779]">
                                <FiActivity size={18} />
                            </div>
                            <span className="rounded-full border border-white/10 px-3 py-1.5 text-[9px] font-bold uppercase tracking-[0.16em] text-[#c5b88f]">Period summary</span>
                        </div>
                        <h2 className="mt-7 text-xl font-semibold tracking-tight">Store performance</h2>
                        <p className="mt-2 text-xs leading-5 text-white/45">A quick view of discounts, shipping and order completion during the selected period.</p>

                        <div className="mt-7 space-y-5">
                            <div className="flex items-center justify-between border-b border-white/10 pb-4">
                                <span className="flex items-center gap-2 text-xs text-white/55"><FiArrowDownRight className="text-[#d2b779]" /> Discounts given</span>
                                <span className="text-sm font-semibold">{formatCurrency(summary.totalDiscount)}</span>
                            </div>
                            <div className="flex items-center justify-between border-b border-white/10 pb-4">
                                <span className="flex items-center gap-2 text-xs text-white/55"><FiTruck className="text-[#d2b779]" /> Shipping fees</span>
                                <span className="text-sm font-semibold">{formatCurrency(summary.totalShippingFee)}</span>
                            </div>
                            <div className="flex items-center justify-between border-b border-white/10 pb-4">
                                <span className="flex items-center gap-2 text-xs text-white/55"><FiShoppingCart className="text-[#d2b779]" /> Orders placed</span>
                                <span className="text-sm font-semibold">{formatNumber(summary.totalOrdersPlaced)}</span>
                            </div>
                            <div className="flex items-center justify-between">
                                <span className="flex items-center gap-2 text-xs text-white/55"><FiCheckCircle className="text-[#78b694]" /> Successful orders</span>
                                <span className="text-sm font-semibold">{formatNumber(summary.totalOrders)}</span>
                            </div>
                        </div>
                        <div className="mt-8 rounded-xl border border-white/10 bg-white/[0.045] p-4">
                            <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-white/40">Average order value</p>
                            <p className="mt-2 text-2xl font-semibold tracking-tight text-[#d2b779]">{formatCurrency(summary.averageOrderValue)}</p>
                        </div>
                    </div>
                </section>

                <section className="overflow-hidden rounded-[22px] border border-[#e9e7e0] bg-white shadow-[0_8px_30px_rgba(30,30,20,0.025)]">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#efede7] px-5 py-5 sm:px-6">
                        <div>
                            <p className="text-sm font-semibold">Daily sales report</p>
                            <p className="mt-1 text-xs text-[#99978e]">Revenue and order volume by date</p>
                        </div>
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-[#99978e]">{dailySales.length} data points</span>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[620px] text-left">
                            <thead className="bg-[#faf9f6] text-[10px] uppercase tracking-[0.13em] text-[#99978e]">
                                <tr>
                                    <th className="px-6 py-3 font-semibold">Date</th>
                                    <th className="px-6 py-3 font-semibold">Revenue</th>
                                    <th className="px-6 py-3 font-semibold">Orders</th>
                                    <th className="px-6 py-3 font-semibold">Items sold</th>
                                    <th className="px-6 py-3 font-semibold">Average / order</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#f0eee9] text-xs">
                                {loading ? (
                                    <tr><td colSpan={5} className="px-6 py-10 text-center text-[#99978e]">Loading daily sales…</td></tr>
                                ) : dailySales.length ? (
                                    [...dailySales].reverse().map((item) => (
                                        <tr key={item.date} className="transition hover:bg-[#fbfaf7]">
                                            <td className="px-6 py-4 font-semibold">{new Date(`${item.date}T00:00:00`).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}</td>
                                            <td className="px-6 py-4 font-semibold">{formatCurrency(item.revenue)}</td>
                                            <td className="px-6 py-4 text-[#77766e]">{formatNumber(item.orders)}</td>
                                            <td className="px-6 py-4 text-[#77766e]">{formatNumber(item.itemsSold)}</td>
                                            <td className="px-6 py-4 text-[#77766e]">{formatCurrency(item.orders ? item.revenue / item.orders : 0)}</td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr><td colSpan={5} className="px-6 py-10 text-center text-[#99978e]">No daily sales data for this period.</td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-2 px-1 text-[10px] text-[#a09e95]">
                    <span>A7 FASHION · SALES INTELLIGENCE</span>
                    <span>Revenue is based on delivered and completed orders.</span>
                </div>
            </div>
        </div>
    );
}