import { Link, useNavigate, useParams } from "react-router-dom";
import { useState, useEffect } from "react";
import { useAuth } from "../contexts/useAuth";
import { addCartItem } from "../services/cartService";
import { getProductById, getRelatedProducts } from "../services/productService";
import StoreImage from "../components/StoreImage";
import ProductReviews from "../components/ProductReviews";
import { getProductImages } from "../services/productImages";

function ProductDetail() {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [cartFeedback, setCartFeedback] = useState("");
  const { token, isLoggedIn, user } = useAuth();
  const navigate = useNavigate();

  // Fetch product detail
  useEffect(() => {
    const fetchProduct = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await getProductById(id);
        setProduct(response.product);

        // Fetch related products
        if (response.product?.category?._id) {
          const related = await getRelatedProducts(
            response.product._id,
            response.product.category._id,
            4,
          );
          setRelatedProducts(related.products || []);
        }
      } catch (err) {
        setError(err.message || "Không thể tải thông tin sản phẩm");
      } finally {
        setLoading(false);
      }
    };

    if (id) fetchProduct();
  }, [id]);

  if (loading) {
    return (
      <main className="product-detail-page storefront">
        <div className="container">
          <div className="product-detail-skeleton">
            <div className="skeleton-breadcrumb"></div>
            <div className="skeleton-row">
              <div className="skeleton-column skeleton-main">
                <div className="skeleton-block large"></div>
                <div className="skeleton-block small"></div>
                <div className="skeleton-block small"></div>
              </div>
              <div className="skeleton-column skeleton-sidebar">
                <div className="skeleton-block medium"></div>
                <div className="skeleton-block medium"></div>
              </div>
            </div>
            <div className="skeleton-block large"></div>
          </div>
        </div>
      </main>
    );
  }

  if (error || !product) {
    return (
      <main className="product-detail-page storefront">
        <div className="container">
          <div className="empty-state">
            <div className="empty-icon">⚠️</div>
            <h2>{error || "Không tìm thấy sản phẩm"}</h2>
            <p>
              Sản phẩm bạn đang tìm kiếm có thể đã bị xóa hoặc không tồn tại.
            </p>
            <Link to="/products" className="btn-primary">
              Quay lại danh sách sản phẩm
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const handleAddToCart = async (quantity) => {
    if (!isLoggedIn) {
      navigate("/login", { state: { from: `/products/${product._id}` } });
      return;
    }
    if (user?.role !== "customer") {
      setCartFeedback("Chức năng giỏ hàng dành cho khách hàng.");
      return;
    }
    try {
      await addCartItem(product._id, quantity, token);
      setCartFeedback("Đã thêm sản phẩm vào giỏ hàng.");
    } catch (err) {
      setCartFeedback(err.message);
    }
  };

  const handleBuyNow = async (quantity) => {
    if (!isLoggedIn) {
      navigate("/login", { state: { from: `/products/${product._id}` } });
      return;
    }
    if (user?.role !== "customer") {
      setCartFeedback("Chức năng giỏ hàng dành cho khách hàng.");
      return;
    }
    try {
      await addCartItem(product._id, quantity, token);
      navigate("/checkout");
    } catch (err) {
      setCartFeedback(err.message);
    }
  };

  // Tải lại thông tin sản phẩm (điểm sao, số đánh giá) sau khi có đánh giá mới.
  const refreshProduct = async () => {
    try {
      const response = await getProductById(id);
      setProduct(response.product);
    } catch {
      // Giữ dữ liệu cũ nếu không tải lại được.
    }
  };

  return (
    <ProductDetailContent
      key={product._id}
      product={product}
      relatedProducts={relatedProducts}
      onAddToCart={handleAddToCart}
      onBuyNow={handleBuyNow}
      onReviewChanged={refreshProduct}
      cartFeedback={cartFeedback}
    />
  );
}

function ProductDetailContent({
  product,
  relatedProducts,
  onAddToCart,
  onBuyNow,
  onReviewChanged,
  cartFeedback,
}) {
  const [activeTab, setActiveTab] = useState("description");
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [buying, setBuying] = useState(false);
  const maxQuantity = Math.max(1, Math.floor(product.stock));

  async function purchase(action) {
    setBuying(true);
    try {
      await action(quantity);
    } finally {
      setBuying(false);
    }
  }

  // Get images
  const displayImages = getProductImages(product);

  // Format price
  const formatPrice = (price) =>
    new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
    }).format(price);

  const effectivePrice =
    product.salePrice && product.salePrice < product.price
      ? product.salePrice
      : product.price;
  const hasSale = product.salePrice && product.salePrice < product.price;

  // Stock status
  const stockStatus =
    product.stock <= 0
      ? "out_of_stock"
      : product.stock <= (product.lowStockThreshold || 5)
        ? "low_stock"
        : "in_stock";
  const stockLabels = {
    in_stock: { label: "Còn hàng", class: "in-stock" },
    low_stock: {
      label: `Chỉ còn ${product.stock} sản phẩm`,
      class: "low-stock",
    },
    out_of_stock: { label: "Hết hàng", class: "out-of-stock" },
  };
  const stockInfo = stockLabels[stockStatus];

  // Breadcrumb items
  const breadcrumbItems = [
    { label: "Trang chủ", href: "/" },
    { label: "Sản phẩm", href: "/products" },
    {
      label: product.category?.name,
      href: `/products?category=${product.category?._id}`,
    },
    { label: product.name, href: null },
  ];

  // Tab click handler
  const handleTabClick = (tab) => {
    setActiveTab(tab);
  };

  // Bấm vào số đánh giá: mở tab đánh giá và cuộn tới đó.
  const showReviews = () => {
    setActiveTab("reviews");
    requestAnimationFrame(() =>
      document
        .getElementById("reviews")
        ?.scrollIntoView({ behavior: "smooth", block: "start" }),
    );
  };

  return (
    <main className="product-detail-page storefront">
      <div className="container">
        {/* Breadcrumb */}
        <nav className="breadcrumb" aria-label="Đường dẫn">
          <ol>
            {breadcrumbItems.map((item, index) => (
              <li key={index}>
                {item.href ? (
                  <Link to={item.href}>{item.label}</Link>
                ) : (
                  <span aria-current="page">{item.label}</span>
                )}
                {index < breadcrumbItems.length - 1 && (
                  <span className="breadcrumb-separator">/</span>
                )}
              </li>
            ))}
          </ol>
        </nav>

        <div className="product-detail-layout">
          {/* Main Product Info */}
          <div className="product-detail-main">
            {/* Image Gallery */}
            <div className="product-gallery">
              <div className="main-image-wrapper">
                <StoreImage
                  src={displayImages[activeImageIndex]?.url}
                  alt={displayImages[activeImageIndex]?.alt || product.name}
                  className="main-image"
                  id="main-product-image"
                />
              </div>

              {displayImages.length > 1 && (
                <div
                  className="thumbnail-list"
                  role="listbox"
                  aria-label="Hình ảnh sản phẩm"
                >
                  {displayImages.map((img, idx) => (
                    <button
                      key={idx}
                      type="button"
                      className={`thumbnail ${idx === activeImageIndex ? "active" : ""}`}
                      onClick={() => setActiveImageIndex(idx)}
                      role="option"
                      aria-selected={idx === activeImageIndex}
                      aria-label={`Hình ảnh ${idx + 1}`}
                    >
                      <StoreImage
                        src={img.url}
                        alt={img.alt || `${product.name} - Hình ${idx + 1}`}
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Product Meta & Actions */}
            <div className="product-detail-info">
              <div className="product-meta">
                {product.category && (
                  <Link
                    to={`/products?category=${product.category._id}`}
                    className="product-category-link"
                  >
                    {product.category.name}
                  </Link>
                )}
                {product.brand && (
                  <Link
                    to={`/products?brand=${product.brand._id}`}
                    className="product-brand-link"
                  >
                    {product.brand.name}
                  </Link>
                )}
              </div>

              <h1 className="product-title">{product.name}</h1>

              {/* Rating */}
              {!(product.averageRating > 0) && (
                <div className="product-rating">
                  <button
                    type="button"
                    className="rating-count rating-link"
                    onClick={showReviews}
                  >
                    Chưa có đánh giá
                  </button>
                </div>
              )}
              {product.averageRating > 0 && (
                <div className="product-rating">
                  <span className="rating-score">
                    {product.averageRating.toFixed(1)}
                  </span>
                  <span className="rating-stars">
                    {[...Array(5)].map((_, i) => (
                      <span
                        key={i}
                        className={
                          i < Math.round(product.averageRating) ? "filled" : ""
                        }
                      >
                        ★
                      </span>
                    ))}
                  </span>
                  <button
                    type="button"
                    className="rating-count rating-link"
                    onClick={showReviews}
                  >
                    ({product.reviewCount || 0} đánh giá)
                  </button>
                </div>
              )}

              {/* SKU */}
              <div className="product-sku">
                Mã sản phẩm: <strong>{product.sku}</strong>
              </div>

              {/* Price */}
              <div className="product-price">
                <span className="current-price">
                  {formatPrice(effectivePrice)}
                </span>
                {hasSale && (
                  <>
                    <span className="original-price">
                      {formatPrice(product.price)}
                    </span>
                    <span className="discount-percent">
                      -
                      {Math.round(
                        ((product.price - product.salePrice) / product.price) *
                          100,
                      )}
                      %
                    </span>
                  </>
                )}
              </div>

              {/* Stock Status */}
              <div className={`stock-status ${stockInfo.class}`}>
                <span className="stock-icon"></span>
                <span>{stockInfo.label}</span>
              </div>

              {/* Short Description */}
              {product.shortDescription && (
                <p className="product-short-description">
                  {product.shortDescription}
                </p>
              )}

              {/* Meta Info */}
              <div className="product-meta-info">
                <div className="meta-item">
                  <span className="meta-icon">🚚</span>
                  <span>Phí giao hàng hiển thị khi đặt hàng</span>
                </div>
                <div className="meta-item">
                  <span className="meta-icon">🔄</span>
                  <span>Thanh toán khi nhận hàng (COD)</span>
                </div>
                <div className="meta-item">
                  <span className="meta-icon">🛡️</span>
                  <span>Bảo hành chính hãng</span>
                </div>
                <div className="meta-item">
                  <span className="meta-icon">💬</span>
                  <span>Thông tin bảo hành theo từng sản phẩm</span>
                </div>
              </div>
            </div>
          </div>

          {/* Sidebar - Buy Box */}
          <aside className="product-detail-sidebar">
            <div className="buy-box">
              <div className="buy-box-header">
                <h3>Thông tin mua hàng</h3>
              </div>

              <div className="buy-box-price">
                <span className="price-label">Giá bán:</span>
                <span className="price-value">
                  {formatPrice(effectivePrice)}
                </span>
              </div>

              {hasSale && (
                <div className="buy-box-sale">
                  <span className="price-label">Giá gốc:</span>
                  <span className="price-original">
                    {formatPrice(product.price)}
                  </span>
                </div>
              )}

              <div className="buy-box-stock">
                <span className={`stock-badge ${stockInfo.class}`}>
                  {stockInfo.label}
                </span>
              </div>

              <div className="buy-box-actions">
                <div className="quantity-selector">
                  <label htmlFor="quantity" className="quantity-label">
                    Số lượng:
                  </label>
                  <div className="quantity-input">
                    <button
                      type="button"
                      className="qty-btn"
                      aria-label="Giảm số lượng"
                      disabled={quantity <= 1 || buying}
                      onClick={() => setQuantity((value) => value - 1)}
                    >
                      −
                    </button>
                    <input
                      type="number"
                      id="quantity"
                      min="1"
                      max={maxQuantity}
                      value={quantity}
                      readOnly
                      className="qty-value"
                    />
                    <button
                      type="button"
                      className="qty-btn"
                      aria-label="Tăng số lượng"
                      disabled={quantity >= maxQuantity || buying}
                      onClick={() => setQuantity((value) => value + 1)}
                    >
                      +
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  className="btn btn-outline"
                  disabled={stockStatus === "out_of_stock" || buying}
                  onClick={() => purchase(onAddToCart)}
                >
                  Thêm vào giỏ hàng
                </button>
                <button
                  type="button"
                  className="btn-primary btn-buy-now"
                  disabled={stockStatus === "out_of_stock" || buying}
                  onClick={() => purchase(onBuyNow)}
                >
                  Mua ngay
                </button>
              </div>
              {cartFeedback && (
                <p
                  className="cart-feedback product-cart-feedback"
                  role="status"
                >
                  {cartFeedback}
                </p>
              )}

              <div className="buy-box-guarantee">
                <div className="guarantee-item">
                  <span className="guarantee-icon">✓</span>
                  <span>Thông tin sản phẩm rõ ràng</span>
                </div>
                <div className="guarantee-item">
                  <span className="guarantee-icon">✓</span>
                  <span>Kiểm tra hàng khi nhận</span>
                </div>
                <div className="guarantee-item">
                  <span className="guarantee-icon">✓</span>
                  <span>Hỗ trợ theo chính sách cửa hàng</span>
                </div>
              </div>
            </div>
          </aside>
        </div>

        {/* Detail Tabs */}
        <section className="product-detail-tabs">
          <div className="tabs-header" role="tablist">
            <button
              type="button"
              className={`tab-btn ${activeTab === "description" ? "active" : ""}`}
              data-tab="description"
              onClick={() => handleTabClick("description")}
              role="tab"
              aria-selected={activeTab === "description"}
              aria-controls="description"
            >
              Mô tả chi tiết
            </button>
            <button
              type="button"
              className={`tab-btn ${activeTab === "specifications" ? "active" : ""}`}
              data-tab="specifications"
              onClick={() => handleTabClick("specifications")}
              role="tab"
              aria-selected={activeTab === "specifications"}
              aria-controls="specifications"
            >
              Thông số kỹ thuật
            </button>
            <button
              type="button"
              className={`tab-btn ${activeTab === "reviews" ? "active" : ""}`}
              data-tab="reviews"
              onClick={() => handleTabClick("reviews")}
              role="tab"
              aria-selected={activeTab === "reviews"}
              aria-controls="reviews"
            >
              Đánh giá ({product.reviewCount || 0})
            </button>
          </div>

          <div className="tabs-content">
            <div
              className={`tab-panel ${activeTab === "description" ? "active" : ""}`}
              id="description"
              role="tabpanel"
              aria-labelledby="description-tab"
            >
              <div className="product-description">{product.description}</div>
            </div>

            <div
              className={`tab-panel ${activeTab === "specifications" ? "active" : ""}`}
              id="specifications"
              role="tabpanel"
              aria-labelledby="specifications-tab"
            >
              {product.specifications?.length > 0 ? (
                <table className="specifications-table">
                  <tbody>
                    {product.specifications.map((spec, idx) => (
                      <tr key={idx}>
                        <th>{spec.name}</th>
                        <td>{spec.value}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p className="no-specifications">
                  Chưa có thông số kỹ thuật chi tiết.
                </p>
              )}
            </div>

            <div
              className={`tab-panel ${activeTab === "reviews" ? "active" : ""}`}
              id="reviews"
              role="tabpanel"
              aria-labelledby="reviews-tab"
            >
              {activeTab === "reviews" && (
                <ProductReviews
                  productId={product._id}
                  onChanged={onReviewChanged}
                />
              )}
            </div>
          </div>
        </section>

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <section className="related-products">
            <div className="section-header">
              <h2>Sản phẩm liên quan</h2>
            </div>
            <div className="products-grid">
              {relatedProducts.map((p) => (
                <article key={p._id} className="product-card">
                  <Link to={`/products/${p._id}`} className="product-card-link">
                    <div className="product-card-image-wrapper">
                      <StoreImage
                        src={getProductImages(p)[0]?.url}
                        alt={p.name}
                        className="product-card-image"
                        loading="lazy"
                      />
                    </div>
                    <div className="product-card-content">
                      <h3 className="product-card-title">{p.name}</h3>
                      <div className="product-card-price">
                        <span className="current-price">
                          {formatPrice(
                            p.salePrice && p.salePrice < p.price
                              ? p.salePrice
                              : p.price,
                          )}
                        </span>
                      </div>
                    </div>
                  </Link>
                </article>
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}

export default ProductDetail;
