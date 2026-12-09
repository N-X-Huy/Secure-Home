import { useState, useEffect, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import {
  getProducts,
  getCategories,
  getBrands,
} from "../services/productService";
import ProductCard from "../components/ProductCard";
import {
  ChevronDownIcon,
  GridIcon,
  ListIcon,
  SearchIcon,
} from "../components/Icons";

const SORT_OPTIONS = [
  { value: "createdAt", label: "Mới nhất", order: "desc" },
  { value: "soldCount", label: "Bán chạy nhất", order: "desc" },
  { value: "averageRating", label: "Đánh giá cao nhất", order: "desc" },
  { value: "price", label: "Giá thấp đến cao", order: "asc" },
  { value: "price", label: "Giá cao đến thấp", order: "desc" },
  { value: "name", label: "Tên A-Z", order: "asc" },
  { value: "name", label: "Tên Z-A", order: "desc" },
];

function Products() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [result, setResult] = useState(null);
  const query = searchParams.toString();
  const currentResult = result?.query === query ? result : null;
  const loading = !currentResult;
  const products = currentResult?.products || [];
  const error = currentResult?.error;
  const pagination = currentResult?.pagination || {
    page: 1,
    total: 0,
    totalPages: 0,
  };

  const filters = {
    search: searchParams.get("search") || "",
    category: searchParams.get("category") || "",
    brand: searchParams.get("brand") || "",
    sortBy: searchParams.get("sortBy") || "createdAt",
    sortOrder: searchParams.get("sortOrder") || "desc",
  };
  const featuredOnly = searchParams.get("isFeatured") === "true";
  const inStockOnly = searchParams.get("inStock") === "true";
  const minPrice = searchParams.get("minPrice") || "";
  const maxPrice = searchParams.get("maxPrice") || "";
  const [priceError, setPriceError] = useState("");
  const selectedSort = SORT_OPTIONS.find(
    ({ value, order }) =>
      value === filters.sortBy && order === filters.sortOrder,
  );

  const [view, setView] = useState("grid");
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);

  // Ô tìm kiếm: gõ xong ~0,4 giây mới lọc; đồng bộ lại khi thanh tìm kiếm ở Header đổi từ khóa.
  const [searchDraft, setSearchDraft] = useState(filters.search);
  const [syncedSearch, setSyncedSearch] = useState(filters.search);
  const searchTimer = useRef(null);
  if (syncedSearch !== filters.search) {
    setSyncedSearch(filters.search);
    if (filters.search !== searchDraft.trim()) setSearchDraft(filters.search);
  }
  useEffect(() => () => clearTimeout(searchTimer.current), []);

  useEffect(() => {
    let active = true;

    const fetchFilters = async () => {
      try {
        const [catRes, brandRes] = await Promise.all([
          getCategories({ isActive: true, limit: 100 }),
          getBrands({ isActive: true, limit: 100 }),
        ]);
        if (!active) return;
        setCategories(catRes.categories || []);
        setBrands(brandRes.brands || []);
      } catch (err) {
        console.error("Failed to load filters:", err);
      }
    };

    fetchFilters();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    const params = Object.fromEntries(new URLSearchParams(query));
    getProducts(params)
      .then(({ products, pagination }) => {
        if (active) setResult({ query, products, pagination });
      })
      .catch((error) => {
        if (active) setResult({ query, error: error.message });
      });

    return () => {
      active = false;
    };
  }, [query]);

  const updateFilters = (changes) => {
    const params = new URLSearchParams(searchParams);
    params.delete("page");
    for (const [key, value] of Object.entries(changes)) {
      if (value) params.set(key, value);
      else params.delete(key);
    }
    setSearchParams(params, { replace: true });
  };

  const handleSearchChange = (event) => {
    const value = event.target.value;
    setSearchDraft(value);
    clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(
      () => updateFilters({ search: value.trim() }),
      400,
    );
  };

  const handleSortChange = (event) => {
    const [sortBy, sortOrder] = event.target.value.split(":");
    updateFilters({ sortBy, sortOrder });
  };

  // Áp dụng khoảng giá (đơn vị: đồng). Để trống một đầu nghĩa là không giới hạn.
  const handlePriceSubmit = (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const min = String(form.get("minPrice") || "").trim();
    const max = String(form.get("maxPrice") || "").trim();
    const invalid = (value) => value !== "" && !(Number(value) >= 0);
    if (invalid(min) || invalid(max)) {
      setPriceError("Giá phải là số không âm.");
      return;
    }
    if (min !== "" && max !== "" && Number(min) > Number(max)) {
      setPriceError("Giá từ phải nhỏ hơn hoặc bằng giá đến.");
      return;
    }
    setPriceError("");
    updateFilters({ minPrice: min, maxPrice: max });
  };

  const handleClearFilters = () => {
    setSearchDraft("");
    setPriceError("");
    setSearchParams({}, { replace: true });
  };

  const handlePageChange = (nextPage) => {
    const params = new URLSearchParams(searchParams);
    if (nextPage === 1) params.delete("page");
    else params.set("page", String(nextPage));
    setSearchParams(params);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const isActiveCategory = (category) =>
    filters.category === category._id || filters.category === category.slug;

  const hasActiveFilters =
    filters.search ||
    filters.category ||
    filters.brand ||
    featuredOnly ||
    inStockOnly ||
    minPrice ||
    maxPrice;

  return (
    <main className="products-page storefront">
      <div className="sh-container">
        <div className="shop-title">
          <h1>{featuredOnly ? "Sản Phẩm Nổi Bật" : "Sản Phẩm An Ninh"}</h1>
          <p>
            Khám phá bộ sưu tập thiết bị an ninh chất lượng cao với công nghệ
            hiện đại
          </p>
        </div>

        <div className="catalog-toolbar">
          <label className="catalog-search">
            <SearchIcon size={18} />
            <input
              type="search"
              value={searchDraft}
              onChange={handleSearchChange}
              placeholder="Tìm kiếm sản phẩm..."
              aria-label="Tìm kiếm sản phẩm"
            />
          </label>

          <div className="catalog-toolbar__right">
            <label className="catalog-sort">
              <select
                aria-label="Sắp xếp"
                value={
                  selectedSort
                    ? `${selectedSort.value}:${selectedSort.order}`
                    : ""
                }
                onChange={handleSortChange}
              >
                <option value="" disabled>
                  Sắp xếp
                </option>
                {SORT_OPTIONS.map((option) => (
                  <option
                    key={`${option.value}:${option.order}`}
                    value={`${option.value}:${option.order}`}
                  >
                    {option.label}
                  </option>
                ))}
              </select>
              <ChevronDownIcon size={16} />
            </label>

            <div
              className="catalog-view"
              role="group"
              aria-label="Kiểu hiển thị"
            >
              <button
                type="button"
                className={view === "grid" ? "is-active" : ""}
                aria-pressed={view === "grid"}
                aria-label="Dạng lưới"
                onClick={() => setView("grid")}
              >
                <GridIcon size={18} />
              </button>
              <button
                type="button"
                className={view === "list" ? "is-active" : ""}
                aria-pressed={view === "list"}
                aria-label="Dạng danh sách"
                onClick={() => setView("list")}
              >
                <ListIcon size={18} />
              </button>
            </div>
          </div>
        </div>

        <div className="catalog-layout">
          <aside className="catalog-sidebar" aria-label="Bộ lọc sản phẩm">
            <h2>Danh mục</h2>
            <ul className="catalog-cats">
              <li>
                <button
                  type="button"
                  className={!filters.category ? "is-active" : ""}
                  onClick={() => updateFilters({ category: "" })}
                >
                  Tất cả
                </button>
              </li>
              {categories.map((category) => (
                <li key={category._id}>
                  <button
                    type="button"
                    className={isActiveCategory(category) ? "is-active" : ""}
                    onClick={() => updateFilters({ category: category._id })}
                  >
                    {category.name}
                  </button>
                </li>
              ))}
            </ul>

            {brands.length > 0 && (
              <div className="catalog-brand">
                <label htmlFor="catalog-brand">Thương hiệu</label>
                <select
                  id="catalog-brand"
                  value={filters.brand}
                  onChange={(event) =>
                    updateFilters({ brand: event.target.value })
                  }
                >
                  <option value="">Tất cả thương hiệu</option>
                  {brands.map((brand) => (
                    <option key={brand._id} value={brand._id}>
                      {brand.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <form
              className="catalog-price"
              key={`${minPrice}-${maxPrice}`}
              onSubmit={handlePriceSubmit}
            >
              <span id="catalog-price-label">Khoảng giá (VNĐ)</span>
              <div role="group" aria-labelledby="catalog-price-label">
                <input
                  type="number"
                  name="minPrice"
                  min="0"
                  inputMode="numeric"
                  placeholder="Từ"
                  aria-label="Giá từ"
                  defaultValue={minPrice}
                />
                <span aria-hidden="true">–</span>
                <input
                  type="number"
                  name="maxPrice"
                  min="0"
                  inputMode="numeric"
                  placeholder="Đến"
                  aria-label="Giá đến"
                  defaultValue={maxPrice}
                />
              </div>
              {priceError && (
                <p className="form-message error" role="alert">
                  {priceError}
                </p>
              )}
              <button type="submit">Áp dụng</button>
            </form>

            <label className="catalog-stock">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(event) =>
                  updateFilters({ inStock: event.target.checked ? "true" : "" })
                }
              />
              Chỉ hiện sản phẩm còn hàng
            </label>

            {hasActiveFilters && (
              <button
                type="button"
                className="catalog-clear"
                onClick={handleClearFilters}
              >
                Xóa bộ lọc
              </button>
            )}
          </aside>

          <section className="catalog-results" aria-label="Kết quả sản phẩm">
            <p className="catalog-count" role="status">
              {loading
                ? "Đang tải sản phẩm…"
                : `Hiển thị ${products.length} / ${pagination.total} sản phẩm`}
            </p>

            {error && (
              <div className="form-message error" role="alert">
                {error}
              </div>
            )}

            {loading ? (
              <div className="catalog-grid">
                {Array.from({ length: 6 }).map((_, index) => (
                  <div className="product-skeleton" key={index} />
                ))}
              </div>
            ) : products.length > 0 ? (
              <div
                className={`catalog-grid${view === "list" ? " is-list" : ""}`}
              >
                {products.map((product) => (
                  <ProductCard key={product._id} product={product} />
                ))}
              </div>
            ) : (
              <div className="catalog-empty">
                <h2>Không tìm thấy sản phẩm</h2>
                <p>Thử thay đổi từ khóa hoặc bộ lọc của bạn.</p>
                <button
                  type="button"
                  className="sh-btn sh-btn--purple"
                  onClick={handleClearFilters}
                >
                  Xóa bộ lọc
                </button>
              </div>
            )}

            {pagination.totalPages > 1 && (
              <nav
                className="catalog-pagination"
                aria-label="Phân trang sản phẩm"
              >
                <button
                  type="button"
                  disabled={pagination.page <= 1 || loading}
                  onClick={() => handlePageChange(pagination.page - 1)}
                >
                  Trước
                </button>
                <span>
                  Trang {pagination.page} / {pagination.totalPages}
                </span>
                <button
                  type="button"
                  disabled={pagination.page >= pagination.totalPages || loading}
                  onClick={() => handlePageChange(pagination.page + 1)}
                >
                  Tiếp
                </button>
              </nav>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}

export default Products;
