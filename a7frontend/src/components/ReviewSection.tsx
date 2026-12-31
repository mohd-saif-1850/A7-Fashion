import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import {
    FiStar,
    FiEdit2,
    FiTrash2,
    FiX,
    FiSend,
    FiChevronLeft,
    FiChevronRight
} from "react-icons/fi";

interface IReviewUser {
    _id: string;
    name: string;
    profilePicture?: string;
}

interface IReviewProduct {
    _id: string;
    name?: string;
}

interface IReview {
    _id: string;
    product: string | IReviewProduct;
    user: IReviewUser;
    rating: number;
    title?: string;
    comment: string;
    createdAt: string;
    updatedAt: string;
}

interface IRatingStatistics {
    averageRating: number;
    totalReviews: number;
    fiveStars: number;
    fourStars: number;
    threeStars: number;
    twoStars: number;
    oneStar: number;
}

interface ReviewSectionProps {
    productId: string;
    apiUrl: string;
    onLoginRequired: () => void;
}

const emptyStatistics: IRatingStatistics = {
    averageRating: 0,
    totalReviews: 0,
    fiveStars: 0,
    fourStars: 0,
    threeStars: 0,
    twoStars: 0,
    oneStar: 0,
};

const StarRating = ({
    rating,
    interactive = false,
    onChange,
    size = 17,
}: {
    rating: number;
    interactive?: boolean;
    onChange?: (rating: number) => void;
    size?: number;
}) => {
    return (
        <div className="flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((star) => (
                <button
                    key={star}
                    type="button"
                    disabled={!interactive}
                    onClick={() => onChange?.(star)}
                    aria-label={`Rate ${star} out of 5 stars`}
                    className={`transition ${
                        interactive
                            ? "cursor-pointer hover:scale-110"
                            : "cursor-default"
                    }`}
                >
                    <FiStar
                        size={size}
                        fill={star <= rating ? "#171717" : "none"}
                        stroke={star <= rating ? "#171717" : "#D4D4D4"}
                    />
                </button>
            ))}
        </div>
    );
};

const ReviewSection = ({
    productId,
    apiUrl,
    onLoginRequired,
}: ReviewSectionProps) => {
    const [reviews, setReviews] = useState<IReview[]>([]);
    const [statistics, setStatistics] =
        useState<IRatingStatistics>(emptyStatistics);

    const [myReview, setMyReview] = useState<IReview | null>(null);

    const [rating, setRating] = useState(5);
    const [title, setTitle] = useState("");
    const [comment, setComment] = useState("");

    const [editing, setEditing] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [loading, setLoading] = useState(true);
    const [deleting, setDeleting] = useState(false);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [ratingFilter, setRatingFilter] = useState("all");
    const [sort, setSort] = useState("recent");

    const loadReviews = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const response = await axios.get(
                `${apiUrl}/reviews/product/${productId}`,
                {
                    params: {
                        page,
                        limit: 5,
                        ...(ratingFilter !== "all"
                            ? { rating: ratingFilter }
                            : {}),
                        sort,
                    },
                    withCredentials: true,
                }
            );

            if (!response.data?.success) {
                throw new Error(
                    response.data?.message || "Unable to load reviews."
                );
            }

            setReviews(response.data.reviews || []);
            setStatistics(
                response.data.statistics || emptyStatistics
            );
            setTotalPages(response.data.totalPages || 1);
        } catch (err) {
            setError(
                axios.isAxiosError(err)
                    ? err.response?.data?.message || err.message
                    : err instanceof Error
                        ? err.message
                        : "Unable to load reviews."
            );
        } finally {
            setLoading(false);
        }
    }, [apiUrl, productId, page, ratingFilter, sort]);

    const loadMyReview = useCallback(async () => {
        try {
            const response = await axios.get(
                `${apiUrl}/reviews/my-reviews`,
                {
                    params: {
                        page: 1,
                        limit: 100,
                    },
                    withCredentials: true,
                }
            );

            const ownReview = (response.data?.reviews || []).find(
                (item: IReview) => {
                    const reviewProduct =
                        typeof item.product === "object"
                            ? item.product._id
                            : item.product;

                    return String(reviewProduct) === String(productId);
                }
            );

            setMyReview(ownReview || null);
        } catch {
            setMyReview(null);
        }
    }, [apiUrl, productId]);

    useEffect(() => {
        void loadReviews();
    }, [loadReviews]);

    useEffect(() => {
        void loadMyReview();
    }, [loadMyReview]);

    const resetForm = () => {
        setRating(5);
        setTitle("");
        setComment("");
        setEditing(false);
        setError("");
        setSuccess("");
    };

    const startEditing = () => {
        if (!myReview) return;

        setRating(myReview.rating);
        setTitle(myReview.title || "");
        setComment(myReview.comment);
        setEditing(true);
        setSuccess("");
        setError("");
    };

    const handleSubmit = async () => {
        if (!comment.trim() || comment.trim().length < 5) {
            setError("Your review must contain at least 5 characters.");
            return;
        }

        if (comment.trim().length > 2000) {
            setError("Your review cannot exceed 2000 characters.");
            return;
        }

        if (title.trim().length > 100) {
            setError("Review title cannot exceed 100 characters.");
            return;
        }

        try {
            setSubmitting(true);
            setError("");
            setSuccess("");

            const payload = {
                rating,
                title: title.trim(),
                comment: comment.trim(),
            };

            const response = editing && myReview
                ? await axios.patch(
                    `${apiUrl}/reviews/${myReview._id}`,
                    payload,
                    { withCredentials: true }
                )
                : await axios.post(
                    `${apiUrl}/reviews`,
                    {
                        productId,
                        ...payload,
                    },
                    { withCredentials: true }
                );

            if (!response.data?.success) {
                throw new Error(
                    response.data?.message || "Unable to submit review."
                );
            }

            setSuccess(
                editing
                    ? "Your review has been updated."
                    : "Your review has been submitted."
            );

            resetForm();

            await Promise.all([
                loadReviews(),
                loadMyReview(),
            ]);
        } catch (err) {
            if (
                axios.isAxiosError(err) &&
                err.response?.status === 401
            ) {
                onLoginRequired();
                return;
            }

            setError(
                axios.isAxiosError(err)
                    ? err.response?.data?.message || err.message
                    : err instanceof Error
                        ? err.message
                        : "Something went wrong."
            );
        } finally {
            setSubmitting(false);
        }
    };

    const handleDelete = async () => {
        if (!myReview || deleting) return;

        const confirmed = window.confirm(
            "Are you sure you want to delete your review?"
        );

        if (!confirmed) return;

        try {
            setDeleting(true);
            setError("");
            setSuccess("");

            const response = await axios.delete(
                `${apiUrl}/reviews/${myReview._id}`,
                { withCredentials: true }
            );

            if (!response.data?.success) {
                throw new Error(
                    response.data?.message || "Unable to delete review."
                );
            }

            setMyReview(null);
            resetForm();
            setSuccess("Your review has been deleted.");

            await loadReviews();
        } catch (err) {
            if (
                axios.isAxiosError(err) &&
                err.response?.status === 401
            ) {
                onLoginRequired();
                return;
            }

            setError(
                axios.isAxiosError(err)
                    ? err.response?.data?.message || err.message
                    : err instanceof Error
                        ? err.message
                        : "Unable to delete review."
            );
        } finally {
            setDeleting(false);
        }
    };

    const ratingRows = [
        { label: 5, count: statistics.fiveStars },
        { label: 4, count: statistics.fourStars },
        { label: 3, count: statistics.threeStars },
        { label: 2, count: statistics.twoStars },
        { label: 1, count: statistics.oneStar },
    ];

    const getPercentage = (count: number) => {
        if (!statistics.totalReviews) return 0;

        return (count / statistics.totalReviews) * 100;
    };

    const formatDate = (date: string) => {
        return new Intl.DateTimeFormat("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric",
        }).format(new Date(date));
    };

    return (
        <section
            id="reviews"
            className="mt-20 scroll-mt-24 border-t border-neutral-200 pt-14"
        >
            <div className="mb-10">
                <p className="text-[10px] font-semibold tracking-[0.3em] text-neutral-400">
                    CUSTOMER EXPERIENCE
                </p>

                <h2 className="mt-3 text-2xl font-medium tracking-tight sm:text-3xl">
                    Customer Reviews
                </h2>

                <p className="mt-2 text-xs text-neutral-500">
                    Honest opinions from customers about this product.
                </p>
            </div>

            <div className="grid gap-10 border-b border-neutral-200 pb-12 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
                <div>
                    <div className="flex items-center gap-4">
                        <span className="text-5xl font-medium tracking-tight">
                            {statistics.averageRating.toFixed(1)}
                        </span>

                        <div>
                            <StarRating
                                rating={Math.round(statistics.averageRating)}
                                size={19}
                            />

                            <p className="mt-2 text-[10px] text-neutral-500">
                                Based on {statistics.totalReviews} reviews
                            </p>
                        </div>
                    </div>

                    <div className="mt-8 space-y-3">
                        {ratingRows.map((item) => (
                            <button
                                type="button"
                                key={item.label}
                                onClick={() => {
                                    setRatingFilter(String(item.label));
                                    setPage(1);
                                }}
                                className="group flex w-full items-center gap-3 text-xs"
                            >
                                <span className="w-3 text-left text-neutral-500">
                                    {item.label}
                                </span>

                                <FiStar
                                    size={13}
                                    className="shrink-0 text-neutral-500"
                                />

                                <div className="h-2 flex-1 overflow-hidden rounded-full bg-neutral-100">
                                    <div
                                        className="h-full rounded-full bg-neutral-900 transition-all"
                                        style={{
                                            width: `${getPercentage(item.count)}%`,
                                        }}
                                    />
                                </div>

                                <span className="w-6 text-right text-neutral-400">
                                    {item.count}
                                </span>
                            </button>
                        ))}
                    </div>

                    {ratingFilter !== "all" && (
                        <button
                            type="button"
                            onClick={() => {
                                setRatingFilter("all");
                                setPage(1);
                            }}
                            className="mt-4 text-[10px] font-semibold tracking-wider underline"
                        >
                            CLEAR RATING FILTER
                        </button>
                    )}
                </div>

                <div className="border border-neutral-200 p-5 sm:p-7">
                    <div className="flex items-center justify-between gap-3">
                        <h3 className="text-sm font-semibold">
                            {editing
                                ? "Edit your review"
                                : myReview
                                    ? "Your review"
                                    : "Write a review"}
                        </h3>

                        {editing && (
                            <button
                                type="button"
                                onClick={resetForm}
                                className="flex items-center gap-1 text-[10px] text-neutral-500"
                            >
                                <FiX size={14} />
                                CANCEL
                            </button>
                        )}
                    </div>

                    {myReview && !editing ? (
                        <div className="mt-6">
                            <StarRating rating={myReview.rating} />

                            <h4 className="mt-4 text-sm font-semibold">
                                {myReview.title || "Your review"}
                            </h4>

                            <p className="mt-2 whitespace-pre-line text-xs leading-6 text-neutral-600">
                                {myReview.comment}
                            </p>

                            <div className="mt-5 flex flex-wrap gap-3">
                                <button
                                    type="button"
                                    onClick={startEditing}
                                    className="flex items-center gap-2 border border-neutral-300 px-4 py-2.5 text-[10px] font-semibold tracking-wider transition hover:bg-neutral-100"
                                >
                                    <FiEdit2 size={13} />
                                    EDIT REVIEW
                                </button>

                                <button
                                    type="button"
                                    onClick={() => void handleDelete()}
                                    disabled={deleting}
                                    className="flex items-center gap-2 border border-red-200 px-4 py-2.5 text-[10px] font-semibold tracking-wider text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                                >
                                    <FiTrash2 size={13} />
                                    {deleting ? "DELETING..." : "DELETE"}
                                </button>
                            </div>
                        </div>
                    ) : (
                        <div className="mt-6">
                            <label className="text-[10px] font-semibold tracking-widest text-neutral-500">
                                YOUR RATING
                            </label>

                            <div className="mt-3">
                                <StarRating
                                    rating={rating}
                                    interactive
                                    onChange={setRating}
                                    size={24}
                                />
                            </div>

                            <label
                                htmlFor="review-title"
                                className="mt-6 block text-[10px] font-semibold tracking-widest text-neutral-500"
                            >
                                REVIEW TITLE
                            </label>

                            <input
                                id="review-title"
                                type="text"
                                value={title}
                                onChange={(event) =>
                                    setTitle(event.target.value)
                                }
                                maxLength={100}
                                placeholder="Summarize your experience"
                                className="mt-3 h-11 w-full border border-neutral-200 px-4 text-xs outline-none transition focus:border-black"
                            />

                            <label
                                htmlFor="review-comment"
                                className="mt-5 block text-[10px] font-semibold tracking-widest text-neutral-500"
                            >
                                YOUR REVIEW
                            </label>

                            <textarea
                                id="review-comment"
                                value={comment}
                                onChange={(event) =>
                                    setComment(event.target.value)
                                }
                                rows={5}
                                maxLength={2000}
                                placeholder="Tell us about the quality, fitting and your experience..."
                                className="mt-3 w-full resize-y border border-neutral-200 p-4 text-xs leading-6 outline-none transition focus:border-black"
                            />

                            <div className="mt-2 text-right text-[10px] text-neutral-400">
                                {comment.length}/2000
                            </div>

                            <button
                                type="button"
                                onClick={() => void handleSubmit()}
                                disabled={submitting}
                                className="mt-5 flex min-h-11 w-full items-center justify-center gap-2 bg-black px-5 text-[10px] font-semibold tracking-[0.17em] text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:bg-neutral-400"
                            >
                                <FiSend size={14} />
                                {submitting
                                    ? "SUBMITTING..."
                                    : editing
                                        ? "UPDATE REVIEW"
                                        : "SUBMIT REVIEW"}
                            </button>
                        </div>
                    )}

                    {error && (
                        <p className="mt-4 text-xs text-red-600">
                            {error}
                        </p>
                    )}

                    {success && (
                        <p className="mt-4 text-xs text-green-700">
                            {success}
                        </p>
                    )}
                </div>
            </div>

            <div className="mt-10">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <h3 className="text-lg font-medium">
                        Customer feedback
                        <span className="ml-2 text-xs font-normal text-neutral-400">
                            ({statistics.totalReviews})
                        </span>
                    </h3>

                    <select
                        value={sort}
                        onChange={(event) => {
                            setSort(event.target.value);
                            setPage(1);
                        }}
                        className="h-10 border border-neutral-200 bg-white px-3 text-[10px] outline-none"
                    >
                        <option value="recent">Most recent</option>
                        <option value="highest">Highest rating</option>
                        <option value="lowest">Lowest rating</option>
                    </select>
                </div>

                {loading ? (
                    <div className="mt-8 space-y-6">
                        {[1, 2, 3].map((item) => (
                            <div
                                key={item}
                                className="animate-pulse border-b border-neutral-100 pb-6"
                            >
                                <div className="h-3 w-24 bg-neutral-100" />
                                <div className="mt-4 h-4 w-40 bg-neutral-100" />
                                <div className="mt-3 h-3 w-full bg-neutral-100" />
                                <div className="mt-2 h-3 w-2/3 bg-neutral-100" />
                            </div>
                        ))}
                    </div>
                ) : reviews.length > 0 ? (
                    <div className="mt-5 divide-y divide-neutral-100">
                        {reviews.map((review) => (
                            <article
                                key={review._id}
                                className="py-7 first:pt-5"
                            >
                                <div className="flex items-start justify-between gap-4">
                                    <div className="flex min-w-0 items-center gap-3">
                                        {review.user?.profilePicture ? (
                                            <img
                                                src={review.user.profilePicture}
                                                alt={review.user.name}
                                                className="h-10 w-10 rounded-full object-cover"
                                            />
                                        ) : (
                                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-neutral-100 text-sm font-medium text-neutral-600">
                                                {review.user?.name
                                                    ?.charAt(0)
                                                    .toUpperCase() || "C"}
                                            </div>
                                        )}

                                        <div className="min-w-0">
                                            <p className="truncate text-xs font-semibold">
                                                {review.user?.name || "Customer"}
                                            </p>

                                            <p className="mt-1 text-[10px] text-neutral-400">
                                                {formatDate(review.createdAt)}
                                            </p>
                                        </div>
                                    </div>

                                    <StarRating
                                        rating={review.rating}
                                        size={14}
                                    />
                                </div>

                                {review.title && (
                                    <h4 className="mt-5 text-sm font-semibold">
                                        {review.title}
                                    </h4>
                                )}

                                <p className="mt-2 whitespace-pre-line text-xs leading-7 text-neutral-600">
                                    {review.comment}
                                </p>
                            </article>
                        ))}
                    </div>
                ) : (
                    <div className="py-16 text-center">
                        <FiStar
                            size={30}
                            className="mx-auto text-neutral-300"
                        />

                        <h4 className="mt-5 text-sm font-semibold">
                            No reviews yet
                        </h4>

                        <p className="mt-2 text-xs text-neutral-500">
                            {ratingFilter !== "all"
                                ? "No reviews found for this rating."
                                : "Be the first to share your experience with this product."}
                        </p>

                        {ratingFilter !== "all" && (
                            <button
                                type="button"
                                onClick={() => {
                                    setRatingFilter("all");
                                    setPage(1);
                                }}
                                className="mt-4 text-[10px] font-semibold underline"
                            >
                                VIEW ALL REVIEWS
                            </button>
                        )}
                    </div>
                )}

                {totalPages > 1 && (
                    <div className="mt-8 flex items-center justify-between border-t border-neutral-200 pt-5">
                        <button
                            type="button"
                            disabled={page <= 1 || loading}
                            onClick={() =>
                                setPage((previous) => previous - 1)
                            }
                            className="flex items-center gap-2 text-[10px] font-semibold tracking-wider disabled:opacity-30"
                        >
                            <FiChevronLeft size={15} />
                            PREVIOUS
                        </button>

                        <span className="text-[10px] text-neutral-500">
                            PAGE {page} OF {totalPages}
                        </span>

                        <button
                            type="button"
                            disabled={page >= totalPages || loading}
                            onClick={() =>
                                setPage((previous) => previous + 1)
                            }
                            className="flex items-center gap-2 text-[10px] font-semibold tracking-wider disabled:opacity-30"
                        >
                            NEXT
                            <FiChevronRight size={15} />
                        </button>
                    </div>
                )}
            </div>
        </section>
    );
};

export default ReviewSection;