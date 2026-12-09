import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../contexts/useAuth";
import {
  deleteReview,
  getMyReview,
  getProductReviews,
  saveMyReview,
} from "../services/reviewService";
import { StarInput, Stars } from "./Stars";

const formatDate = (value) => new Date(value).toLocaleDateString("vi-VN");

function ReviewForm({ productId, initial, token, onSaved, onDeleted }) {
  const [rating, setRating] = useState(initial?.rating || 0);
  const [comment, setComment] = useState(initial?.comment || "");
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);

  async function handleSubmit(event) {
    event.preventDefault();
    if (!rating) {
      setFeedback({ type: "error", text: "Vui lòng chọn số sao." });
      return;
    }
    setSaving(true);
    setFeedback(null);
    try {
      await saveMyReview(productId, { rating, comment }, token);
      onSaved();
    } catch (error) {
      setFeedback({ type: "error", text: error.message });
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!window.confirm("Xóa đánh giá của bạn về sản phẩm này?")) return;
    setSaving(true);
    try {
      await deleteReview(initial._id, token);
      onDeleted();
    } catch (error) {
      setFeedback({ type: "error", text: error.message });
      setSaving(false);
    }
  }

  return (
    <form className="review-form" onSubmit={handleSubmit}>
      <h3>{initial ? "Đánh giá của bạn" : "Viết đánh giá"}</h3>
      <StarInput value={rating} onChange={setRating} disabled={saving} />
      <label>
        Nhận xét (không bắt buộc)
        <textarea
          rows="3"
          maxLength="1000"
          value={comment}
          disabled={saving}
          placeholder="Chia sẻ trải nghiệm của bạn về sản phẩm…"
          onChange={(event) => setComment(event.target.value)}
        />
      </label>
      {feedback && (
        <p className={`form-message ${feedback.type}`} role="alert">
          {feedback.text}
        </p>
      )}
      <div className="review-form__actions">
        <button className="btn btn-primary" type="submit" disabled={saving}>
          {saving
            ? "Đang gửi…"
            : initial
              ? "Cập nhật đánh giá"
              : "Gửi đánh giá"}
        </button>
        {initial && (
          <button
            type="button"
            className="text-button danger-text"
            disabled={saving}
            onClick={handleDelete}
          >
            Xóa đánh giá
          </button>
        )}
      </div>
    </form>
  );
}

function ProductReviews({ productId, onChanged }) {
  const { token, isLoggedIn, user } = useAuth();
  const isCustomer = isLoggedIn && user?.role === "customer";
  const isAdmin = isLoggedIn && user?.role === "admin";

  const [page, setPage] = useState(1);
  const [version, setVersion] = useState(0);
  const [data, setData] = useState(null);
  const [mine, setMine] = useState(null);
  const [actionError, setActionError] = useState("");

  const key = `${productId}:${page}:${version}`;
  const current = data?.key === key ? data : null;
  const mineKey = `${productId}:${version}`;
  const currentMine = mine?.key === mineKey ? mine : null;

  useEffect(() => {
    let active = true;
    getProductReviews(productId, page)
      .then((result) => {
        if (active) setData({ key, ...result });
      })
      .catch((error) => {
        if (active) setData({ key, error: error.message });
      });
    return () => {
      active = false;
    };
  }, [productId, page, key]);

  useEffect(() => {
    if (!isCustomer) return undefined;
    let active = true;
    getMyReview(productId, token)
      .then((result) => {
        if (active) setMine({ key: mineKey, ...result });
      })
      .catch(() => {
        if (active) setMine({ key: mineKey, canReview: false, review: null });
      });
    return () => {
      active = false;
    };
  }, [productId, token, isCustomer, mineKey]);

  const refresh = () => {
    setActionError("");
    setPage(1);
    setVersion((value) => value + 1);
    onChanged?.();
  };

  async function removeAsAdmin(reviewId) {
    if (!window.confirm("Gỡ đánh giá này khỏi sản phẩm?")) return;
    try {
      await deleteReview(reviewId, token);
      refresh();
    } catch (error) {
      setActionError(error.message);
    }
  }

  const summary = current?.summary;

  return (
    <div className="reviews">
      {!current ? (
        <p role="status">Đang tải đánh giá…</p>
      ) : current.error ? (
        <p className="form-message error" role="alert">
          {current.error}
        </p>
      ) : (
        <>
          <div className="reviews-summary">
            <div className="reviews-summary__score">
              <strong>
                {summary.count ? summary.average.toFixed(1) : "–"}
              </strong>
              <Stars value={summary.average} />
              <span>{summary.count} đánh giá</span>
            </div>
            <ul className="reviews-summary__bars" aria-label="Phân bố số sao">
              {[5, 4, 3, 2, 1].map((star) => (
                <li key={star}>
                  <span>{star} ★</span>
                  <progress
                    max={summary.count || 1}
                    value={summary.distribution[star]}
                  />
                  <span>{summary.distribution[star]}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="reviews-write">
            {!isLoggedIn ? (
              <p>
                <Link to="/login" state={{ from: `/products/${productId}` }}>
                  Đăng nhập
                </Link>{" "}
                để đánh giá sản phẩm bạn đã mua.
              </p>
            ) : isCustomer && !currentMine ? (
              <p role="status">Đang kiểm tra quyền đánh giá…</p>
            ) : isCustomer && currentMine.canReview ? (
              <ReviewForm
                key={currentMine.review?.updatedAt || "new"}
                productId={productId}
                initial={currentMine.review}
                token={token}
                onSaved={refresh}
                onDeleted={refresh}
              />
            ) : isCustomer ? (
              <p>Chỉ khách đã nhận hàng mới có thể đánh giá sản phẩm này.</p>
            ) : null}
          </div>

          {actionError && (
            <p className="form-message error" role="alert">
              {actionError}
            </p>
          )}

          {current.reviews.length === 0 ? (
            <p className="reviews-empty">
              Chưa có đánh giá nào cho sản phẩm này.
            </p>
          ) : (
            <ul className="review-list">
              {current.reviews.map((review) => (
                <li className="review-item" key={review._id}>
                  <div className="review-item__head">
                    <strong>{review.authorName}</strong>
                    <span className="review-item__badge">Đã mua hàng</span>
                    <time dateTime={review.createdAt}>
                      {formatDate(review.createdAt)}
                    </time>
                    {isAdmin && (
                      <button
                        type="button"
                        className="text-button danger-text"
                        onClick={() => removeAsAdmin(review._id)}
                      >
                        Gỡ
                      </button>
                    )}
                  </div>
                  <Stars value={review.rating} />
                  {review.comment && <p>{review.comment}</p>}
                </li>
              ))}
            </ul>
          )}

          {current.pagination.totalPages > 1 && (
            <nav
              className="catalog-pagination"
              aria-label="Phân trang đánh giá"
            >
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage(page - 1)}
              >
                Trước
              </button>
              <span>
                Trang {current.pagination.page} /{" "}
                {current.pagination.totalPages}
              </span>
              <button
                type="button"
                disabled={page >= current.pagination.totalPages}
                onClick={() => setPage(page + 1)}
              >
                Tiếp
              </button>
            </nav>
          )}
        </>
      )}
    </div>
  );
}

export default ProductReviews;
