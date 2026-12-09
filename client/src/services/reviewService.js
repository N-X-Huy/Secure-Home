const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const request = async (path, token, options = {}) => {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...(token && { Authorization: `Bearer ${token}` }),
    },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || "Đã xảy ra lỗi. Vui lòng thử lại.");
  }
  return data;
};

export const getProductReviews = (productId, page = 1) =>
  request(`/reviews/product/${productId}?page=${page}`);

export const getMyReview = (productId, token) =>
  request(`/reviews/product/${productId}/mine`, token);

export const saveMyReview = (productId, review, token) =>
  request(`/reviews/product/${productId}`, token, {
    method: "PUT",
    body: JSON.stringify(review),
  });

export const deleteReview = (reviewId, token) =>
  request(`/reviews/${reviewId}`, token, { method: "DELETE" });
