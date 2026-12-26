
import {
    FiArrowUpRight,
    FiFileText,
    FiMapPin,
    FiMessageCircle,
    FiPhone,
} from "react-icons/fi";
import { Link } from "react-router-dom";

const phoneNumber = "9259692472";
const whatsappNumber = "919259692472";

function ContactUs() {
    return (
        <main className="min-h-screen bg-white text-[#171717]">
            <section className="relative overflow-hidden bg-[#171717] px-5 py-20 text-white sm:px-10 sm:py-28">
                <div className="absolute -right-20 -top-24 h-80 w-80 rounded-full border border-white/10" />
                <div className="absolute -right-10 -top-14 h-60 w-60 rounded-full border border-white/10" />

                <div className="relative mx-auto max-w-[1400px]">
                    <p className="text-[9px] font-semibold tracking-[0.4em] text-[#C5A878]">
                        A7 / WE'RE HERE TO HELP
                    </p>

                    <h1 className="mt-6 max-w-2xl font-serif text-5xl leading-tight sm:text-7xl">
                        Let's Talk.
                    </h1>

                    <p className="mt-6 max-w-lg text-xs leading-7 text-neutral-400 sm:text-sm">
                        Have a question about our collection, your order, or
                        anything else? We'd love to hear from you.
                    </p>
                </div>
            </section>

            <section className="mx-auto max-w-[1400px] px-5 py-16 sm:px-10 lg:py-24">
                <div className="grid gap-14 lg:grid-cols-[1fr_1.1fr] lg:gap-24">
                    <div>
                        <p className="text-[9px] font-semibold tracking-[0.3em] text-neutral-400">
                            GET IN TOUCH
                        </p>

                        <h2 className="mt-4 font-serif text-3xl sm:text-4xl">
                            We'd love to hear from you.
                        </h2>

                        <p className="mt-5 max-w-md text-xs leading-7 text-neutral-500 sm:text-sm">
                            Whether you need help choosing a product or have
                            a question about an order, get in touch with
                            A7 FASHION.
                        </p>

                        <div className="mt-10 space-y-8">
                            <div className="flex gap-5">
                                <div className="flex h-11 w-11 shrink-0 items-center justify-center bg-[#F4F2ED]">
                                    <FiPhone size={18} />
                                </div>

                                <div>
                                    <p className="text-[9px] font-semibold tracking-[0.2em] text-neutral-400">
                                        CALL US
                                    </p>
                                    <a
                                        href={`tel:+91${phoneNumber}`}
                                        className="mt-2 block text-sm font-medium hover:text-neutral-500"
                                    >
                                        +91 {phoneNumber}
                                    </a>
                                    <p className="mt-1 text-xs text-neutral-400">
                                        Contact us for assistance.
                                    </p>
                                </div>
                            </div>

                            <div className="flex gap-5">
                                <div className="flex h-11 w-11 shrink-0 items-center justify-center bg-[#F4F2ED]">
                                    <FiMapPin size={18} />
                                </div>

                                <div>
                                    <p className="text-[9px] font-semibold tracking-[0.2em] text-neutral-400">
                                        OUR LOCATION
                                    </p>
                                    <p className="mt-2 max-w-xs text-sm font-medium leading-6">
                                        Kamaliya Chauraha, Pilibhit,
                                        Uttar Pradesh, India - 262001
                                    </p>

                                    <a
                                        href="https://www.google.com/maps/search/?api=1&query=Kamaliya+Chauraha%2C+Pilibhit%2C+Uttar+Pradesh+262001"
                                        target="_blank"
                                        rel="noreferrer"
                                        className="mt-3 inline-flex items-center gap-2 text-[9px] font-semibold tracking-widest underline underline-offset-4"
                                    >
                                        GET DIRECTIONS
                                        <FiArrowUpRight size={13} />
                                    </a>
                                </div>
                            </div>

                            <div className="flex gap-5">
                                <div className="flex h-11 w-11 shrink-0 items-center justify-center bg-[#F4F2ED]">
                                    <FiMessageCircle size={18} />
                                </div>

                                <div>
                                    <p className="text-[9px] font-semibold tracking-[0.2em] text-neutral-400">
                                        WHATSAPP
                                    </p>
                                    <p className="mt-2 text-sm font-medium">
                                        Chat with A7 FASHION
                                    </p>

                                    <a
                                        href={`https://wa.me/${whatsappNumber}`}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="mt-3 inline-flex items-center gap-2 text-[9px] font-semibold tracking-widest underline underline-offset-4"
                                    >
                                        START A CONVERSATION
                                        <FiArrowUpRight size={13} />
                                    </a>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="bg-[#F7F6F3] p-7 sm:p-10">
                        <p className="text-[9px] font-semibold tracking-[0.3em] text-neutral-400">
                            CUSTOMER SUPPORT
                        </p>

                        <h2 className="mt-5 font-serif text-3xl">
                            How can we help?
                        </h2>

                        <p className="mt-4 text-xs leading-7 text-neutral-500">
                            For questions about products, orders, returns,
                            or general assistance, contact us directly.
                        </p>

                        <a
                            href={`https://wa.me/${whatsappNumber}?text=${encodeURIComponent("Hello A7 FASHION, I need some assistance.")}`}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-8 flex h-14 w-full items-center justify-center gap-3 bg-[#171717] text-[10px] font-semibold tracking-[0.2em] text-white transition hover:bg-neutral-700"
                        >
                            <FiMessageCircle size={17} />
                            CONTACT US ON WHATSAPP
                            <FiArrowUpRight size={15} />
                        </a>

                        <div className="my-9 border-t border-neutral-200" />

                        <p className="text-[9px] font-semibold tracking-[0.3em] text-neutral-400">
                            CUSTOMER INFORMATION
                        </p>

                        <div className="mt-6 space-y-5">
                            <Link
                                to="/return-policy"
                                className="group flex items-center justify-between gap-4"
                            >
                                <div className="flex items-center gap-4">
                                    <FiFileText
                                        size={18}
                                        className="text-neutral-500"
                                    />
                                    <div>
                                        <p className="text-xs font-medium">
                                            Return & Refund Policy
                                        </p>
                                        <p className="mt-1 text-[10px] text-neutral-400">
                                            Read our return information
                                        </p>
                                    </div>
                                </div>

                                <FiArrowUpRight className="transition-transform group-hover:-translate-y-1 group-hover:translate-x-1" />
                            </Link>

                            <div className="border-t border-neutral-200" />

                            <Link
                                to="/terms-and-conditions"
                                className="group flex items-center justify-between gap-4"
                            >
                                <div className="flex items-center gap-4">
                                    <FiFileText
                                        size={18}
                                        className="text-neutral-500"
                                    />
                                    <div>
                                        <p className="text-xs font-medium">
                                            Terms & Conditions
                                        </p>
                                        <p className="mt-1 text-[10px] text-neutral-400">
                                            Understand our terms of service
                                        </p>
                                    </div>
                                </div>

                                <FiArrowUpRight className="transition-transform group-hover:-translate-y-1 group-hover:translate-x-1" />
                            </Link>
                        </div>

                        <div className="mt-9 border-t border-neutral-200 pt-6">
                            <p className="text-[10px] tracking-wider text-neutral-500">
                                A7 FASHION CUSTOMER SUPPORT
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            <section className="border-t border-neutral-200 bg-[#F7F6F3] px-5 py-14 text-center">
                <p className="text-[9px] font-semibold tracking-[0.35em] text-neutral-400">
                    A7 FASHION
                </p>

                <h2 className="mt-4 font-serif text-3xl sm:text-4xl">
                    Redefine Your Style.
                </h2>

                <a
                    href="https://a7fashion.in"
                    target="_blank"
                    rel="noreferrer"
                    className="mt-6 inline-flex items-center gap-2 text-[9px] font-semibold tracking-[0.2em]"
                >
                    EXPLORE OUR WEBSITE
                    <FiArrowUpRight size={14} />
                </a>
            </section>
        </main>
    );
}

export default ContactUs;