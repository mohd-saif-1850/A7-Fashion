import {
    FiArrowLeft,
    FiCheckCircle,
    FiClock,
    FiPackage,
    FiRefreshCw,
    FiShield,
    FiXCircle,
} from "react-icons/fi";
import { Link } from "react-router-dom";

const sections = [
    {
        title: "1. Return Window",
        icon: FiClock,
        content: [
            "Customers can request a return within 3 days (72 hours) from the date the order is marked as delivered.",
            "Return requests submitted after this period may not be accepted, except where required by applicable law.",
        ],
    },
    {
        title: "2. Return Eligibility",
        icon: FiCheckCircle,
        content: [
            "The product must be unused, unworn, unwashed, and in its original condition.",
            "All original tags, labels, packaging, accessories, and invoices must be included.",
            "The product must not show signs of damage caused by the customer, misuse, alteration, or improper handling.",
            "Customers may request a return for eligible size or fit issues, subject to the product's return eligibility.",
        ],
    },
    {
        title: "3. Damaged, Defective or Incorrect Products",
        icon: FiShield,
        content: [
            "If you receive a damaged, defective, incomplete, or incorrect product, contact us within 48 hours of delivery.",
            "Please provide clear photographs or videos showing the issue, along with your order details.",
            "After verification, we will arrange an eligible replacement, exchange, or refund.",
        ],
    },
    {
        title: "4. Non-Returnable Products",
        icon: FiXCircle,
        content: [
            "Products explicitly marked as non-returnable on their product page.",
            "Innerwear, socks, and other hygiene-sensitive products, where applicable.",
            "Products that have been washed, worn, used, altered, or damaged after delivery.",
            "Products returned without original tags, labels, or required packaging.",
            "Products damaged due to improper use or customer negligence.",
        ],
    },
    {
        title: "5. Return and Refund Process",
        icon: FiRefreshCw,
        content: [
            "Contact our support team with your order ID and reason for return.",
            "Our team will review your request and confirm whether the product is eligible.",
            "If approved, we will share the return instructions and pickup or shipping details.",
            "The returned product will be inspected after it reaches us.",
            "Once the return is approved, the refund will be initiated to the original payment method wherever possible.",
        ],
    },
    {
        title: "6. Refund Timeline",
        icon: FiPackage,
        content: [
            "Refunds are initiated after the returned product passes inspection.",
            "After initiation, the time taken for the amount to appear in your account depends on your bank, payment provider, or payment method.",
            "For Cash on Delivery orders, our team may request valid bank account or UPI details to process the refund.",
            "Any applicable refund deductions or non-refundable charges will be communicated before processing.",
        ],
    },
];

function ReturnPolicy() {
    return (
        <div className="min-h-screen bg-[#faf9f6] text-[#20201e]">
            <section className="bg-[#171715] px-5 py-16 text-white md:py-24">
                <div className="mx-auto max-w-5xl">
                    <Link
                        to="/"
                        className="mb-10 inline-flex items-center gap-2 text-sm text-white/60 transition hover:text-[#c5a878]"
                    >
                        <FiArrowLeft />
                        Back to Home
                    </Link>

                    <p className="mb-4 text-xs font-semibold uppercase tracking-[0.3em] text-[#c5a878]">
                        A7 FASHION · CUSTOMER CARE
                    </p>

                    <h1 className="font-serif text-4xl leading-tight md:text-6xl">
                        Return & Refund
                        <span className="block text-[#c5a878]">Policy</span>
                    </h1>

                    <p className="mt-6 max-w-2xl text-sm leading-7 text-white/65 md:text-base">
                        We want you to feel confident about every purchase.
                        If something isn't right, our return policy explains
                        how we can help.
                    </p>

                    <div className="mt-10 inline-flex items-center gap-3 border border-[#c5a878]/40 px-5 py-4">
                        <FiClock className="text-xl text-[#c5a878]" />
                        <div>
                            <p className="text-xs uppercase tracking-widest text-white/50">
                                Return window
                            </p>
                            <p className="mt-1 text-lg font-semibold">
                                3 Days from Delivery
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            <main className="mx-auto max-w-5xl px-5 py-14 md:py-20">
                <div className="mb-12 border-b border-[#e8e4dc] pb-8">
                    <p className="text-sm leading-7 text-[#77736b]">
                        Please read this policy carefully before placing an
                        order. By purchasing from A7 FASHION, you acknowledge
                        these return and refund conditions, subject to your
                        rights under applicable consumer protection laws.
                    </p>
                </div>

                <div className="mb-12 grid gap-4 md:grid-cols-3">
                    {[
                        {
                            icon: FiClock,
                            title: "3-Day Window",
                            description: "Request a return within 72 hours of delivery.",
                        },
                        {
                            icon: FiPackage,
                            title: "Original Condition",
                            description: "Keep products unused with their original tags.",
                        },
                        {
                            icon: FiRefreshCw,
                            title: "Verified Refunds",
                            description: "Refunds are initiated after return inspection.",
                        },
                    ].map((item) => (
                        <div
                            key={item.title}
                            className="border border-[#e8e4dc] bg-white p-6"
                        >
                            <item.icon className="mb-5 text-2xl text-[#b39662]" />
                            <h3 className="font-serif text-xl">{item.title}</h3>
                            <p className="mt-2 text-sm leading-6 text-[#77736b]">
                                {item.description}
                            </p>
                        </div>
                    ))}
                </div>

                <div className="space-y-10">
                    {sections.map((section) => (
                        <section
                            key={section.title}
                            className="border-b border-[#e8e4dc] pb-9"
                        >
                            <div className="mb-5 flex items-center gap-3">
                                <section.icon className="text-xl text-[#b39662]" />
                                <h2 className="font-serif text-2xl">
                                    {section.title}
                                </h2>
                            </div>

                            <ul className="space-y-3 pl-2">
                                {section.content.map((item) => (
                                    <li
                                        key={item}
                                        className="flex gap-3 text-sm leading-7 text-[#77736b]"
                                    >
                                        <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#c5a878]" />
                                        {item}
                                    </li>
                                ))}
                            </ul>
                        </section>
                    ))}
                </div>

                <section className="mt-14 bg-[#171715] p-7 text-white md:p-10">
                    <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#c5a878]">
                        Need assistance?
                    </p>
                    <h2 className="mt-4 font-serif text-3xl">
                        We're here to help.
                    </h2>
                    <p className="mt-4 max-w-xl text-sm leading-7 text-white/60">
                        For return requests, refund questions, or help with
                        your order, contact our customer support team.
                    </p>

                    <div className="mt-7 flex flex-wrap gap-4">
                        <a
                            href="https://wa.me/919259692472"
                            target="_blank"
                            rel="noreferrer"
                            className="bg-[#c5a878] px-6 py-3 text-sm font-semibold text-black transition hover:bg-[#d5bb8d]"
                        >
                            Contact on WhatsApp
                        </a>

                        <a
                            href="tel:+919259692472"
                            className="border border-white/30 px-6 py-3 text-sm font-semibold transition hover:border-[#c5a878] hover:text-[#c5a878]"
                        >
                            Call Customer Support
                        </a>
                    </div>

                    <p className="mt-7 text-xs text-white/45">
                        A7 FASHION · Kamaliya Chauraha, Pilibhit, Uttar Pradesh
                        - 262001
                    </p>
                </section>

                <p className="mt-10 text-center text-xs leading-6 text-[#99948a]">
                    A7 FASHION reserves the right to verify return requests
                    and inspect returned products. This policy does not limit
                    any rights available to customers under applicable law.
                </p>

                <div className="mt-8 text-center">
                    <Link
                        to="/contact"
                        className="text-sm font-semibold text-[#9b7d4d] underline underline-offset-4"
                    >
                        Visit Contact Us
                    </Link>
                </div>
            </main>
        </div>
    );
}

export default ReturnPolicy;