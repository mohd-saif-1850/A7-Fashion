import { Link } from "react-router-dom";

const collections = [
    {
        name: "Jackets",
        subtitle: "Own the season.",
        href: "/category/jackets",
        image: "https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=1000&q=85",
    },
    {
        name: "Sportswear",
        subtitle: "Move with confidence.",
        href: "/category/sportswear",
        image: "https://images.unsplash.com/photo-1551488831-00ddcb6c6bd3?auto=format&fit=crop&w=1000&q=85",
    },
];

const products = [
    {
        id: "1",
        name: "Essential Bomber Jacket",
        category: "JACKETS",
        price: 2499,
        originalPrice: 3499,
        image: "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=700&q=85",
        label: "BESTSELLER",
        slug: "essential-bomber-jacket",
    },
    {
        id: "2",
        name: "Classic Streetwear Jacket",
        category: "JACKETS",
        price: 2999,
        originalPrice: 3999,
        image: "https://images.unsplash.com/photo-1544022613-e87ca75a784a?auto=format&fit=crop&w=700&q=85",
        label: "NEW ARRIVAL",
        slug: "classic-streetwear-jacket",
    },
    {
        id: "3",
        name: "Performance Trackwear",
        category: "SPORTSWEAR",
        price: 1799,
        originalPrice: 2299,
        image: "https://images.unsplash.com/photo-1551488831-00ddcb6c6bd3?auto=format&fit=crop&w=700&q=85",
        label: "",
        slug: "performance-trackwear",
    },
    {
        id: "4",
        name: "Urban Everyday Jacket",
        category: "JACKETS",
        price: 2699,
        originalPrice: 3499,
        image: "https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=700&q=85",
        label: "TRENDING",
        slug: "urban-everyday-jacket",
    },
];

const ArrowIcon = ({ className = "" }: { className?: string }) => (
    <svg
        className={className}
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
    >
        <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
);

const Home = () => {
    return (
        <div className="overflow-hidden bg-white text-[#171717]">

            <section className="relative min-h-[620px] overflow-hidden bg-[#E9E6E0] sm:min-h-[720px] lg:min-h-[780px]">
                <img
                    src="https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=2200&q=90"
                    alt="A7 Fashion collection"
                    className="absolute inset-0 h-full w-full object-cover object-center"
                />

                <div className="absolute inset-0 bg-black/30" />

                <div className="relative mx-auto flex min-h-[620px] max-w-[1440px] items-center px-6 py-24 sm:min-h-[720px] sm:px-12 lg:min-h-[780px] lg:px-20">
                    <div className="max-w-2xl text-white">
                        <p className="mb-7 text-[10px] font-semibold tracking-[0.4em] sm:text-xs">
                            THE NEW STANDARD OF STYLE
                        </p>

                        <h1 className="text-5xl font-medium leading-[1.08] tracking-[-0.055em] sm:text-7xl lg:text-[88px]">
                            Style that
                            <br />
                            speaks for
                            <br />
                            <span className="font-serif italic font-normal">
                                itself.
                            </span>
                        </h1>

                        <p className="mt-7 max-w-md text-sm leading-7 text-white/80 sm:text-base">
                            Discover a collection designed for those
                            who move differently. Modern essentials.
                            Timeless confidence.
                        </p>

                        <div className="mt-10 flex flex-wrap items-center gap-4">
                            <Link
                                to="/shop"
                                className="group inline-flex items-center gap-5 bg-white px-7 py-4 text-[10px] font-semibold tracking-[0.18em] text-black transition hover:bg-neutral-200"
                            >
                                EXPLORE COLLECTION
                                <ArrowIcon className="transition-transform group-hover:translate-x-1" />
                            </Link>

                            <Link
                                to="/category/jackets"
                                className="border-b border-white/70 pb-2 text-[10px] font-semibold tracking-[0.18em] text-white transition hover:border-white"
                            >
                                DISCOVER JACKETS
                            </Link>
                        </div>
                    </div>
                </div>

                <div className="absolute bottom-8 right-8 hidden text-right text-white/80 sm:block">
                    <p className="text-[9px] tracking-[0.3em]">
                        A7 FASHION
                    </p>
                    <p className="mt-1 text-xs">01 / 03</p>
                </div>
            </section>

            <section className="border-b border-neutral-100 bg-[#F8F7F4] px-6 py-5">
                <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-12 gap-y-4 text-center">
                    {[
                        "DESIGNED TO STAND OUT",
                        "QUALITY IN EVERY DETAIL",
                        "MADE FOR EVERYDAY",
                    ].map((item) => (
                        <p
                            key={item}
                            className="text-[9px] font-semibold tracking-[0.2em] text-neutral-500 sm:text-[10px]"
                        >
                            {item}
                        </p>
                    ))}
                </div>
            </section>

            <section className="mx-auto max-w-[1440px] px-6 py-20 sm:px-12 sm:py-28 lg:px-20">
                <div className="mb-10 flex items-end justify-between gap-4">
                    <div>
                        <p className="text-[10px] font-semibold tracking-[0.3em] text-neutral-400">
                            FIND YOUR LOOK
                        </p>
                        <h2 className="mt-3 text-3xl font-medium tracking-tight sm:text-5xl">
                            Explore collections.
                        </h2>
                    </div>

                    <Link
                        to="/shop"
                        className="group hidden items-center gap-2 text-xs font-semibold sm:flex"
                    >
                        VIEW ALL
                        <ArrowIcon className="transition-transform group-hover:translate-x-1" />
                    </Link>
                </div>

                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                    {collections.map((collection, index) => (
                        <Link
                            key={collection.name}
                            to={collection.href}
                            className="group relative h-[430px] overflow-hidden bg-[#EAE8E2] sm:h-[560px]"
                        >
                            <img
                                src={collection.image}
                                alt={collection.name}
                                className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                            />

                            <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/10 to-transparent" />

                            <div className="absolute bottom-0 left-0 right-0 flex items-end justify-between p-7 text-white sm:p-10">
                                <div>
                                    <p className="mb-3 text-[10px] tracking-[0.25em] text-white/70">
                                        COLLECTION 0{index + 1}
                                    </p>
                                    <h3 className="text-4xl font-medium tracking-tight sm:text-5xl">
                                        {collection.name}
                                    </h3>
                                    <p className="mt-2 text-sm text-white/75">
                                        {collection.subtitle}
                                    </p>
                                </div>

                                <span className="flex h-12 w-12 items-center justify-center rounded-full border border-white/60 transition-all group-hover:bg-white group-hover:text-black">
                                    <ArrowIcon />
                                </span>
                            </div>
                        </Link>
                    ))}
                </div>
            </section>

            <section className="bg-[#F8F7F4] px-6 py-20 sm:px-12 sm:py-28 lg:px-20">
                <div className="mx-auto max-w-[1440px]">
                    <div className="mb-12 flex items-end justify-between gap-5">
                        <div>
                            <p className="text-[10px] font-semibold tracking-[0.3em] text-neutral-400">
                                CURATED FOR YOU
                            </p>
                            <h2 className="mt-3 text-3xl font-medium tracking-tight sm:text-5xl">
                                The essentials.
                            </h2>
                            <p className="mt-3 text-sm text-neutral-500">
                                Pieces worth making part of your everyday.
                            </p>
                        </div>

                        <Link
                            to="/shop"
                            className="group hidden items-center gap-2 text-xs font-semibold sm:flex"
                        >
                            SHOP ALL
                            <ArrowIcon className="transition-transform group-hover:translate-x-1" />
                        </Link>
                    </div>

                    <div className="grid grid-cols-2 gap-x-4 gap-y-9 sm:gap-x-6 lg:grid-cols-4">
                        {products.map((product) => (
                            <Link
                                to={`/product/${product.slug}`}
                                key={product.id}
                                className="group min-w-0"
                            >
                                <div className="relative aspect-[3/4] overflow-hidden bg-[#EAE8E3]">
                                    <img
                                        src={product.image}
                                        alt={product.name}
                                        loading="lazy"
                                        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                                    />

                                    {product.label && (
                                        <span className="absolute left-3 top-3 bg-white px-2.5 py-2 text-[8px] font-semibold tracking-[0.12em] sm:left-4 sm:top-4 sm:text-[9px]">
                                            {product.label}
                                        </span>
                                    )}

                                    <span className="absolute bottom-3 right-3 flex h-9 w-9 items-center justify-center rounded-full bg-white text-black opacity-0 shadow-sm transition-all group-hover:opacity-100 sm:bottom-4 sm:right-4">
                                        <ArrowIcon />
                                    </span>
                                </div>

                                <div className="mt-4">
                                    <p className="text-[9px] font-semibold tracking-[0.2em] text-neutral-400">
                                        {product.category}
                                    </p>

                                    <h3 className="mt-2 truncate text-xs font-medium sm:text-sm">
                                        {product.name}
                                    </h3>

                                    <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                                        <span className="font-semibold">
                                            ₹{product.price.toLocaleString("en-IN")}
                                        </span>
                                        <span className="text-neutral-400 line-through">
                                            ₹{product.originalPrice.toLocaleString("en-IN")}
                                        </span>
                                    </div>
                                </div>
                            </Link>
                        ))}
                    </div>

                    <div className="mt-12 text-center sm:hidden">
                        <Link
                            to="/shop"
                            className="inline-flex items-center gap-3 border-b border-black pb-2 text-[10px] font-semibold tracking-[0.2em]"
                        >
                            EXPLORE ALL PRODUCTS
                            <ArrowIcon />
                        </Link>
                    </div>
                </div>
            </section>

            <section className="relative min-h-[520px] overflow-hidden bg-[#262522] sm:min-h-[650px]">
                <img
                    src="https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=2000&q=85"
                    alt="A7 Fashion editorial campaign"
                    loading="lazy"
                    className="absolute inset-0 h-full w-full object-cover object-center opacity-70"
                />

                <div className="absolute inset-0 bg-black/35" />

                <div className="relative mx-auto flex min-h-[520px] max-w-[1440px] items-center justify-center px-6 py-20 text-center text-white sm:min-h-[650px]">
                    <div className="max-w-2xl">
                        <p className="text-[10px] font-semibold tracking-[0.4em] text-white/70">
                            MORE THAN WHAT YOU WEAR
                        </p>

                        <h2 className="mt-7 text-4xl font-medium leading-tight tracking-tight sm:text-6xl lg:text-7xl">
                            Confidence is
                            <br />
                            <span className="font-serif italic font-normal">
                                your signature.
                            </span>
                        </h2>

                        <p className="mx-auto mt-6 max-w-md text-sm leading-7 text-white/75">
                            Every detail matters. Find pieces that
                            reflect your individuality and define
                            your own way of moving.
                        </p>

                        <Link
                            to="/shop"
                            className="mt-9 inline-flex items-center gap-5 bg-white px-8 py-4 text-[10px] font-semibold tracking-[0.2em] text-black transition hover:bg-neutral-200"
                        >
                            DISCOVER A7
                            <ArrowIcon />
                        </Link>
                    </div>
                </div>
            </section>

            <section className="mx-auto max-w-[1440px] px-6 py-20 sm:px-12 sm:py-28 lg:px-20">
                <div className="mb-14 text-center">
                    <p className="text-[10px] font-semibold tracking-[0.3em] text-neutral-400">
                        THE A7 DIFFERENCE
                    </p>
                    <h2 className="mt-4 text-3xl font-medium tracking-tight sm:text-5xl">
                        Made with intention.
                    </h2>
                </div>

                <div className="grid grid-cols-1 gap-12 text-center sm:grid-cols-3 sm:gap-8">
                    {[
                        {
                            number: "01",
                            title: "Thoughtful Design",
                            description: "Modern silhouettes with attention to every detail.",
                        },
                        {
                            number: "02",
                            title: "Everyday Comfort",
                            description: "Styles made to move with you throughout the day.",
                        },
                        {
                            number: "03",
                            title: "Timeless Appeal",
                            description: "Versatile essentials that go beyond passing trends.",
                        },
                    ].map((item) => (
                        <div key={item.number}>
                            <span className="text-xs tracking-[0.2em] text-neutral-300">
                                {item.number}
                            </span>
                            <h3 className="mt-5 text-lg font-medium">
                                {item.title}
                            </h3>
                            <p className="mx-auto mt-3 max-w-xs text-sm leading-7 text-neutral-500">
                                {item.description}
                            </p>
                        </div>
                    ))}
                </div>
            </section>

            <section className="bg-[#F3F1EC] px-6 py-20 sm:px-12 sm:py-24">
                <div className="mx-auto max-w-2xl text-center">
                    <p className="text-[10px] font-semibold tracking-[0.3em] text-neutral-400">
                        STAY IN THE LOOP
                    </p>

                    <h2 className="mt-5 text-3xl font-medium tracking-tight sm:text-5xl">
                        Good style.
                        <br />
                        Better updates.
                    </h2>

                    <p className="mx-auto mt-5 max-w-md text-sm leading-7 text-neutral-500">
                        Be the first to discover new collections,
                        exclusive releases and everything happening
                        at A7 FASHION.
                    </p>

                    <form
                        onSubmit={(event) => event.preventDefault()}
                        className="mx-auto mt-9 flex max-w-lg flex-col gap-3 sm:flex-row"
                    >
                        <input
                            type="email"
                            required
                            placeholder="Enter your email address"
                            className="min-w-0 flex-1 border border-neutral-300 bg-white px-5 py-4 text-sm outline-none transition placeholder:text-neutral-400 focus:border-black"
                        />

                        <button
                            type="submit"
                            className="bg-[#171717] px-8 py-4 text-[10px] font-semibold tracking-[0.2em] text-white transition hover:bg-neutral-700"
                        >
                            SUBSCRIBE
                        </button>
                    </form>

                    <p className="mt-5 text-[10px] text-neutral-400">
                        By subscribing, you agree to receive updates from A7 FASHION.
                    </p>
                </div>
            </section>

        </div>
    );
};

export default Home;