import { Link } from "react-router-dom";
import {
    FiArrowRight,
    FiArrowUpRight,
    FiCompass,
    FiHeart,
    FiLayers,
    FiMapPin,
} from "react-icons/fi";

const AboutUs = () => {
    return (
        <main className="min-h-screen overflow-hidden bg-white text-[#171717]">
            <section className="relative flex min-h-[540px] items-center overflow-hidden bg-[#171717] px-5 py-24 text-white sm:min-h-[650px] sm:px-10 lg:px-16">
                <div className="absolute -right-32 top-1/2 h-[500px] w-[500px] -translate-y-1/2 rounded-full border border-white/10" />
                <div className="absolute -right-20 top-1/2 h-[380px] w-[380px] -translate-y-1/2 rounded-full border border-white/10" />
                <div className="absolute -right-8 top-1/2 h-[250px] w-[250px] -translate-y-1/2 rounded-full border border-white/10" />

                <div className="relative mx-auto w-full max-w-[1400px]">
                    <p className="text-[9px] font-semibold tracking-[0.4em] text-[#C5A878]">
                        THE STORY BEHIND THE BRAND
                    </p>

                    <h1 className="mt-7 max-w-3xl font-serif text-5xl leading-[1.15] sm:text-7xl lg:text-8xl">
                        More Than
                        <br />
                        Just Clothing.
                    </h1>

                    <p className="mt-7 max-w-lg text-xs leading-7 text-neutral-400 sm:text-sm">
                        A7 FASHION brings together style, comfort and
                        everyday wear. A brand built around the way
                        people dress and express themselves.
                    </p>

                    <Link
                        to="/shop"
                        className="mt-9 inline-flex h-12 items-center gap-4 bg-white px-6 text-[9px] font-semibold tracking-[0.2em] text-black transition hover:bg-[#C5A878]"
                    >
                        EXPLORE COLLECTION
                        <FiArrowUpRight size={15} />
                    </Link>
                </div>
            </section>

            <section className="mx-auto max-w-[1400px] px-5 py-20 sm:px-10 lg:py-28">
                <div className="grid gap-12 lg:grid-cols-2 lg:items-center lg:gap-24">
                    <div>
                        <p className="text-[9px] font-semibold tracking-[0.35em] text-[#A78C61]">
                            01 / WHO WE ARE
                        </p>

                        <h2 className="mt-5 max-w-xl font-serif text-4xl leading-tight sm:text-5xl">
                            Introducing
                            <br />
                            A7 FASHION.
                        </h2>

                        <p className="mt-7 text-sm leading-8 text-neutral-500">
                            A7 FASHION is a clothing brand focused on
                            bringing together style, comfort and everyday
                            wear.
                        </p>

                        <p className="mt-4 text-sm leading-8 text-neutral-500">
                            Our collection features jackets, sportswear
                            and other clothing designed for people who
                            want to express their style through what they
                            wear.
                        </p>
                    </div>

                    <div className="relative bg-[#F3F1EC] px-8 py-16 sm:px-14 sm:py-20">
                        <div className="absolute left-0 top-0 h-1 w-20 bg-[#C5A878]" />

                        <p className="font-serif text-3xl leading-relaxed text-[#292929] sm:text-4xl">
                            "Style is a way to express who you are."
                        </p>

                        <div className="mt-10 flex items-center gap-3">
                            <span className="h-px w-10 bg-[#C5A878]" />
                            <span className="text-[9px] font-semibold tracking-[0.3em] text-neutral-500">
                                A7 FASHION
                            </span>
                        </div>
                    </div>
                </div>
            </section>

            <section className="bg-[#F7F6F3] px-5 py-20 sm:px-10 lg:py-28">
                <div className="mx-auto max-w-[1400px]">
                    <div className="max-w-xl">
                        <p className="text-[9px] font-semibold tracking-[0.35em] text-[#A78C61]">
                            02 / WHAT WE OFFER
                        </p>

                        <h2 className="mt-5 font-serif text-4xl sm:text-5xl">
                            Our Collection.
                        </h2>

                        <p className="mt-5 text-xs leading-7 text-neutral-500 sm:text-sm">
                            Explore clothing that brings together
                            different styles, colours and everyday
                            essentials.
                        </p>
                    </div>

                    <div className="mt-14 grid gap-px bg-neutral-200 sm:grid-cols-2 lg:grid-cols-3">
                        <div className="bg-[#F7F6F3] p-8 sm:p-10">
                            <FiLayers size={23} className="text-[#A78C61]" />
                            <h3 className="mt-8 font-serif text-2xl">
                                Jackets
                            </h3>
                            <p className="mt-4 text-xs leading-7 text-neutral-500">
                                Discover jackets in different colours
                                and styles to complement your wardrobe.
                            </p>
                        </div>

                        <div className="bg-[#F7F6F3] p-8 sm:p-10">
                            <FiCompass size={23} className="text-[#A78C61]" />
                            <h3 className="mt-8 font-serif text-2xl">
                                Sportswear
                            </h3>
                            <p className="mt-4 text-xs leading-7 text-neutral-500">
                                Explore men's sportswear designed for
                                everyday style and comfort.
                            </p>
                        </div>

                        <div className="bg-[#F7F6F3] p-8 sm:p-10 sm:col-span-2 lg:col-span-1">
                            <FiHeart size={23} className="text-[#A78C61]" />
                            <h3 className="mt-8 font-serif text-2xl">
                                Everyday Wear
                            </h3>
                            <p className="mt-4 text-xs leading-7 text-neutral-500">
                                Find clothing that fits your personal
                                style and everyday preferences.
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            <section className="mx-auto max-w-[1400px] px-5 py-20 sm:px-10 lg:py-28">
                <div className="grid gap-14 lg:grid-cols-2 lg:gap-24">
                    <div>
                        <p className="text-[9px] font-semibold tracking-[0.35em] text-[#A78C61]">
                            03 / THE EXPERIENCE
                        </p>

                        <h2 className="mt-5 font-serif text-4xl leading-tight sm:text-5xl">
                            Shopping Made
                            <br />
                            Simple.
                        </h2>
                    </div>

                    <div className="space-y-6">
                        <p className="text-sm leading-8 text-neutral-500">
                            A7 FASHION is being built to make discovering
                            and purchasing clothing simple.
                        </p>

                        <p className="text-sm leading-8 text-neutral-500">
                            Customers can explore collections, view
                            product details, choose their preferred
                            options and place orders through a smooth
                            shopping experience.
                        </p>

                        <Link
                            to="/shop"
                            className="inline-flex items-center gap-3 border-b border-black pb-2 text-[10px] font-semibold tracking-[0.2em]"
                        >
                            START EXPLORING
                            <FiArrowRight size={14} />
                        </Link>
                    </div>
                </div>
            </section>

            <section className="bg-[#171717] px-5 py-24 text-white sm:px-10 lg:py-32">
                <div className="mx-auto max-w-[1000px] text-center">
                    <p className="text-[9px] font-semibold tracking-[0.4em] text-[#C5A878]">
                        04 / OUR VISION
                    </p>

                    <h2 className="mt-7 font-serif text-4xl leading-tight sm:text-6xl">
                        Building a Brand.
                        <br />
                        Defining a Style.
                    </h2>

                    <p className="mx-auto mt-8 max-w-2xl text-xs leading-8 text-neutral-400 sm:text-sm">
                        To build A7 FASHION into a trusted clothing
                        brand where quality, style and customer
                        experience come together.
                    </p>

                    <p className="mx-auto mt-5 max-w-2xl text-xs leading-8 text-neutral-400 sm:text-sm">
                        A7 FASHION is more than a place to shop.
                        It is a brand built around the way people
                        dress and express themselves.
                    </p>

                    <div className="mt-12">
                        <Link
                            to="/shop"
                            className="inline-flex h-12 items-center gap-4 bg-white px-7 text-[9px] font-semibold tracking-[0.2em] text-black transition hover:bg-[#C5A878]"
                        >
                            SHOP A7 FASHION
                            <FiArrowUpRight size={15} />
                        </Link>
                    </div>
                </div>
            </section>

            <footer className="bg-[#F7F6F3] px-5 py-12 text-center sm:px-10">
                <p className="text-[9px] font-semibold tracking-[0.4em] text-neutral-400">
                    A7 FASHION
                </p>

                <h2 className="mt-5 font-serif text-3xl sm:text-4xl">
                    Redefine Your Style.
                </h2>

                <div className="mt-8 flex flex-wrap justify-center gap-6 text-[9px] font-semibold tracking-[0.15em] text-neutral-500">
                    <Link to="/shop" className="hover:text-black">
                        SHOP
                    </Link>
                    <Link to="/new-arrivals" className="hover:text-black">
                        NEW ARRIVALS
                    </Link>
                    <Link to="/contact-us" className="hover:text-black">
                        CONTACT
                    </Link>
                </div>

                <a
                    href="https://a7fashion.in"
                    className="mt-8 inline-flex items-center gap-2 text-[10px] text-neutral-400 hover:text-black"
                >
                    a7fashion.in
                    <FiMapPin size={12} />
                </a>
            </footer>
        </main>
    );
};

export default AboutUs;