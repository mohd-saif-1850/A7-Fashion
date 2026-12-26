
import {
    FiArrowLeft,
    FiCreditCard,
    FiFileText,
    FiLock,
    FiPackage,
    FiRefreshCw,
    FiShield,
    FiShoppingBag,
    FiTruck,
    FiUser,
    FiXCircle,
} from "react-icons/fi";
import { Link } from "react-router-dom";

const sections = [
    {
        title: "1. Acceptance of Terms",
        icon: FiFileText,
        content: [
            "By accessing or using the A7 FASHION website, you agree to comply with these Terms and Conditions.",
            "If you do not agree with any part of these terms, please discontinue using our website.",
            "We may update these terms from time to time. Updated terms will be published on this page.",
        ],
    },
    {
        title: "2. Eligibility and User Accounts",
        icon: FiUser,
        content: [
            "You must provide accurate and complete information when creating an account or placing an order.",
            "You are responsible for maintaining the confidentiality of your login credentials.",
            "You must notify us if you suspect unauthorized access to your account.",
            "We reserve the right to restrict or suspend accounts involved in fraudulent, abusive, or unlawful activity.",
        ],
    },
    {
        title: "3. Products and Availability",
        icon: FiShoppingBag,
        content: [
            "We make reasonable efforts to display product descriptions, images, colours, and sizes accurately.",
            "Actual product colours may vary slightly due to screen settings, lighting, and device displays.",
            "Product availability may change without prior notice.",
            "We reserve the right to limit quantities or discontinue products at our discretion.",
        ],
    },
    {
        title: "4. Pricing and Payments",
        icon: FiCreditCard,
        content: [
            "All prices displayed on the website are in Indian Rupees (INR), unless stated otherwise.",
            "Applicable taxes and delivery charges will be displayed during checkout where applicable.",
            "We support the payment methods displayed on the checkout page, which may include online payments and Cash on Delivery.",
            "Online payments are processed through third-party payment providers. A7 FASHION does not store your complete card details.",
            "If a payment fails or is not confirmed, the order may remain unpaid or be cancelled.",
            "If a clear pricing or listing error occurs, we will contact you and provide an appropriate resolution in accordance with applicable law.",
        ],
    },
    {
        title: "5. Orders and Order Confirmation",
        icon: FiPackage,
        content: [
            "Placing an order represents your request to purchase the selected products.",
            "An order confirmation does not guarantee acceptance if payment, stock, or verification issues arise.",
            "We may contact you to verify order details, delivery information, or payment status.",
            "We reserve the right to cancel suspicious, fraudulent, or incorrectly priced orders, subject to applicable law and refund obligations.",
        ],
    },
    {
        title: "6. Shipping and Delivery",
        icon: FiTruck,
        content: [
            "Orders are shipped to the delivery address provided during checkout.",
            "Estimated delivery dates are indicative and may vary due to courier delays, weather, operational issues, or other circumstances.",
            "Customers should provide a complete and accurate delivery address and contact number.",
            "Delivery may require confirmation through an OTP or other verification method where applicable.",
            "A7 FASHION is not responsible for delays caused by incorrect address details or circumstances beyond reasonable control, without affecting statutory customer rights.",
        ],
    },
    {
        title: "7. Returns, Exchanges and Refunds",
        icon: FiRefreshCw,
        content: [
            "Eligible products may be returned within 3 days (72 hours) from the date of delivery, subject to our Return and Refund Policy.",
            "Products must generally be unused, unworn, unwashed, and returned with original tags and packaging.",
            "Damaged, defective, or incorrect products should be reported within 48 hours of delivery, with supporting photographs or videos.",
            "All returns are subject to verification and inspection.",
            "Approved refunds are initiated after inspection. The time taken for the amount to reach your account depends on the payment provider or bank.",
            "Please read our Return and Refund Policy for complete eligibility conditions and procedures.",
        ],
    },
    {
        title: "8. Cancellations",
        icon: FiXCircle,
        content: [
            "Customers may request cancellation before an order is dispatched.",
            "Once an order has been dispatched, cancellation may no longer be available through the website.",
            "If an order cannot be fulfilled, we will communicate the cancellation and process any applicable refund.",
            "Refunds for prepaid cancelled orders will be initiated to the original payment method wherever possible.",
        ],
    },
    {
        title: "9. Offers, Discounts and Rewards",
        icon: FiShield,
        content: [
            "Promotional offers, discount codes, referral rewards, and wallet benefits are subject to their individual terms.",
            "Offers may have eligibility conditions, expiry dates, minimum order values, or usage limits.",
            "Promotional benefits cannot be exchanged for cash unless explicitly stated.",
            "We reserve the right to investigate misuse or fraudulent activity involving promotional benefits.",
            "Any change or withdrawal of an offer will be handled in accordance with applicable law and the terms communicated for that offer.",
        ],
    },
    {
        title: "10. Website Usage and Prohibited Activities",
        icon: FiLock,
        content: [
            "You agree not to misuse the website, attempt unauthorized access, or interfere with its operation.",
            "You must not use the website for fraudulent, unlawful, or misleading activities.",
            "You must not upload malicious code, spam, or harmful content.",
            "You must not attempt to copy, scrape, exploit, or disrupt website systems without authorization.",
        ],
    },
    {
        title: "11. Intellectual Property",
        icon: FiFileText,
        content: [
            "Website content, branding, logos, graphics, text, design elements, and other materials are owned by or licensed to A7 FASHION.",
            "You may not reproduce, distribute, modify, or commercially use our content without prior written permission.",
        ],
    },
    {
        title: "12. Limitation of Liability",
        icon: FiShield,
        content: [
            "We make reasonable efforts to keep our website available and information accurate.",
            "We are not liable for temporary website interruptions caused by maintenance, technical failures, or third-party services, to the extent permitted by law.",
            "Nothing in these terms excludes or limits liability that cannot legally be excluded or limited under applicable Indian law.",
        ],
    },
    {
        title: "13. Privacy and Personal Information",
        icon: FiLock,
        content: [
            "Personal information collected through the website is handled in accordance with our Privacy Policy and applicable Indian data protection laws.",
            "We may use necessary information to process orders, provide customer support, arrange deliveries, and prevent fraud.",
            "Third-party payment and delivery providers may process information necessary to provide their services.",
        ],
    },
    {
        title: "14. Governing Law and Disputes",
        icon: FiFileText,
        content: [
            "These Terms and Conditions are governed by the laws of India.",
            "Any disputes will be handled by the competent courts and authorities in accordance with applicable law.",
            "Nothing in these terms limits your right to seek remedies available under Indian consumer protection laws.",
        ],
    },
    {
        title: "15. Contact Information",
        icon: FiUser,
        content: [
            "For questions, complaints, or assistance regarding these terms, contact our support team.",
            "Phone: +91 9259692472",
            "Address: Kamaliya Chauraha, Pilibhit, Uttar Pradesh, India - 262001",
        ],
    },
];

function TermsAndConditions() {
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
                        A7 FASHION · LEGAL
                    </p>

                    <h1 className="font-serif text-4xl leading-tight md:text-6xl">
                        Terms &
                        <span className="block text-[#c5a878]">
                            Conditions
                        </span>
                    </h1>

                    <p className="mt-6 max-w-2xl text-sm leading-7 text-white/65 md:text-base">
                        These terms explain the rules and conditions that
                        apply when you browse, shop, or interact with
                        A7 FASHION.
                    </p>

                    <div className="mt-9 text-xs text-white/45">
                        Please review these terms before using our website.
                    </div>
                </div>
            </section>

            <main className="mx-auto max-w-5xl px-5 py-14 md:py-20">
                <div className="mb-12 border-b border-[#e8e4dc] pb-8">
                    <h2 className="font-serif text-2xl">
                        Welcome to A7 FASHION
                    </h2>
                    <p className="mt-4 text-sm leading-7 text-[#77736b]">
                        By visiting or purchasing from a7fashion.in, you agree
                        to these Terms and Conditions. These terms apply to
                        all visitors, customers, and users of our website.
                    </p>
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

                            {section.title === "7. Returns, Exchanges and Refunds" && (
                                <Link
                                    to="/return-policy"
                                    className="mt-5 inline-flex text-sm font-semibold text-[#9b7d4d] underline underline-offset-4"
                                >
                                    Read Return & Refund Policy
                                </Link>
                            )}
                        </section>
                    ))}
                </div>

                <section className="mt-14 bg-[#171715] p-7 text-white md:p-10">
                    <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#c5a878]">
                        A7 FASHION
                    </p>
                    <h2 className="mt-4 font-serif text-3xl">
                        Need help?
                    </h2>
                    <p className="mt-4 text-sm leading-7 text-white/60">
                        If you have questions about these Terms and
                        Conditions, our team is here to assist you.
                    </p>

                    <div className="mt-7 flex flex-wrap gap-4">
                        <a
                            href="https://wa.me/919259692472"
                            target="_blank"
                            rel="noreferrer"
                            className="bg-[#c5a878] px-6 py-3 text-sm font-semibold text-black transition hover:bg-[#d5bb8d]"
                        >
                            WhatsApp Support
                        </a>

                        <a
                            href="tel:+919259692472"
                            className="border border-white/30 px-6 py-3 text-sm font-semibold transition hover:border-[#c5a878] hover:text-[#c5a878]"
                        >
                            Call Us
                        </a>
                    </div>
                </section>

                <div className="mt-10 text-center">
                    <Link
                        to="/contact"
                        className="text-sm font-semibold text-[#9b7d4d] underline underline-offset-4"
                    >
                        Contact A7 FASHION
                    </Link>
                </div>
            </main>
        </div>
    );
}

export default TermsAndConditions;