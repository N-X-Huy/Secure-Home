const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const request = async (path, options = {}) => {
  const response = await fetch(`${API_URL}${path}`, options);
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || "Đã xảy ra lỗi. Vui lòng thử lại.");
  }

  return data;
};

// Public product APIs
export const getProducts = (params = {}) => {
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      searchParams.append(key, value);
    }
  });
  const queryString = searchParams.toString();
  return request(`/products${queryString ? `?${queryString}` : ""}`);
};

export const getProductById = (id) => request(`/products/${id}`);

export const getProductBySlug = (slug) => request(`/products/slug/${slug}`);

export const getFeaturedProducts = (limit = 8) =>
  request(`/products/featured?limit=${limit}`);

export const getNewProducts = (limit = 8) =>
  request(`/products/new?limit=${limit}`);

export const getOnSaleProducts = (limit = 8) =>
  request(`/products/on-sale?limit=${limit}`);

export const getRelatedProducts = (productId, categoryId, limit = 4) => {
  const params = new URLSearchParams({ productId, limit: String(limit) });
  if (categoryId) params.append("categoryId", categoryId);
  return request(`/products/related?${params.toString()}`);
};

// Category APIs
export const getCategories = (params = {}) => {
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      searchParams.append(key, value);
    }
  });
  const queryString = searchParams.toString();
  return request(`/categories${queryString ? `?${queryString}` : ""}`);
};

export const getCategoryById = (id) => request(`/categories/${id}`);

export const getCategoryBySlug = (slug) => request(`/categories/slug/${slug}`);

// Brand APIs
export const getBrands = (params = {}) => {
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      searchParams.append(key, value);
    }
  });
  const queryString = searchParams.toString();
  return request(`/brands${queryString ? `?${queryString}` : ""}`);
};

export const getBrandById = (id) => request(`/brands/${id}`);

export const getBrandBySlug = (slug) => request(`/brands/slug/${slug}`);

// Protected product APIs (require authentication)
export const createProduct = (productData, token) =>
  request("/products", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(productData),
  });

export const updateProduct = (id, productData, token) =>
  request(`/products/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(productData),
  });

export const deleteProduct = (id, token) =>
  request(`/products/${id}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
