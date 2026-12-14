import { Link } from "react-router-dom";

const NotFound = () => {
    return (
        <main className="relative flex min-h-[85vh] items-center justify-center overflow-hidden bg-[#FAF9F6] px-6 py-20">

            <div className="absolute -left-32 -top-32 h-96 w-96 rounded-full bg-[#EAE7DF]/50 blur-3xl" />
            <div className="absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-[#EAE7DF]/50 blur-3xl" />

            <div className="relative z-10 mx-auto w-full max-w-2xl text-center">

                <Link to="/" className="mb-12 inline-flex items-center justify-center">
                    <img
                        src="/logo.png"
                        alt="A7 Fashion"
                        className="h-14 w-auto object-contain"
                    />
                </Link>

                <div className="relative">
                    <h1 className="select-none text-[150px] font-semibold leading-none tracking-[-0.09em] text-[#171717] sm:text-[220px]">
                        404
                    </h1>

                    <span className="absolute -right-1 top-2 text-[10px] font-semibold tracking-[0.35em] text-neutral-400 sm:right-12 sm:top-8">
                        ERROR
                    </span>
                </div>

                <div className="mx-auto mt-8 h-[2px] w-12 bg-[#171717]" />

                <p className="mt-8 text-xs font-semibold uppercase tracking-[0.35em] text-neutral-400">
                    Wrong destination
                </p>

                <h2 className="mt-4 text-2xl font-medium tracking-tight text-[#171717] sm:text-4xl">
                    This page is out of style.
                </h2>

                <p className="mx-auto mt-5 max-w-md text-sm leading-7 text-neutral-500 sm:text-base">
                    Looks like the page you're searching for has disappeared.
                    Don't worry, there's plenty of style waiting for you elsewhere.
                </p>

                <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">

                    <Link
                        to="/"
                        className="inline-flex min-w-52 items-center justify-center bg-[#171717] px-8 py-4 text-[11px] font-semibold uppercase tracking-[0.2em] text-white transition-all duration-300 hover:bg-neutral-700"
                    >
                        Back to Home
                    </Link>

                    <Link
                        to="/shop"
                        className="inline-flex min-w-52 items-center justify-center border border-neutral-300 bg-transparent px-8 py-4 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#171717] transition-all duration-300 hover:border-[#171717] hover:bg-[#171717] hover:text-white"
                    >
                        Explore Collection
                    </Link>

                </div>

                <p className="mt-20 text-[9px] font-medium uppercase tracking-[0.4em] text-neutral-400">
                    A7 FASHION — BEYOND THE ORDINARY
                </p>

            </div>
        </main>
    );
};

export default NotFound;