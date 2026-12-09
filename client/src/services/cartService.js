const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

// Báo cho Header cập nhật số lượng giỏ hàng.
const notifyCartChanged = () => window.dispatchEvent(new Event("cart:changed"));

const request = async (path, token, options = {}) => {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...(token && { Authorization: `Bearer ${token}` }),
      ...options.headers,
    },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw Object.assign(
      new Error(data.message || "Yêu cầu không thành công."),
      {
        status: response.status,
      },
    );
  }
  if (options.method && options.method !== "GET") notifyCartChanged();
  return data;
};

export const getCart = (token) => request("/cart", token);
export const addCartItem = (productId, quantity, token) =>
  request("/cart/items", token, {
    method: "POST",
    body: JSON.stringify({ productId, quantity }),
  });
export const updateCartItem = (itemId, quantity, token) =>
  request(`/cart/items/${itemId}`, token, {
    method: "PATCH",
    body: JSON.stringify({ quantity }),
  });
export const removeCartItem = (itemId, token) =>
  request(`/cart/items/${itemId}`, token, { method: "DELETE" });
export const checkout = (customer, token) =>
  request("/orders/checkout", token, {
    method: "POST",
    body: JSON.stringify(customer),
  });
export const getMyOrders = (token) => request("/orders/my", token);
export const getMyOrder = (id, token) =>
  request(`/orders/my/${encodeURIComponent(id)}`, token);
export const cancelMyOrder = (id, reason, token) =>
  request(`/orders/my/${encodeURIComponent(id)}/cancel`, token, {
    method: "POST",
    body: JSON.stringify({ reason }),
  });
export const getCheckoutQuote = (token) =>
  request("/orders/checkout/quote", token);
export const getCheckoutStatus = (key, token) =>
  request(`/orders/checkout/status/${encodeURIComponent(key)}`, token);
export const getShippingFee = () => request("/shipping/cod");
