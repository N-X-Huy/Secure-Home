import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  getCategories,
  getFeaturedProducts,
  getNewProducts,
  getOnSaleProducts,
} from "../services/productService";
import ProductCard from "../components/ProductCard";
import StoreImage from "../components/StoreImage";
import { CategoryIcon, CheckIcon, ShieldIcon } from "../components/Icons";

function HomeCollection({ title, href, result }) {
  return (
    <section className="home-section">
      <div className="sh-container">
        <div className="home-section__head">
          <h2>{title}</h2>
          <Link to={href}>Xem tất cả →</Link>
        </div>
        {!result ? (
          <p className="home-state" role="status">
            Đang tải sản phẩm…
          </p>
        ) : result.error ? (
          <p className="home-state" role="alert">
            Không thể tải sản phẩm lúc này.
          </p>
        ) : result.products.length ? (
          <div className="catalog-grid">
            {result.products.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>
        ) : (
          <p className="home-state">Chưa có sản phẩm trong mục này.</p>
        )}
      </div>
    </section>
  );
}

function Home() {
  const [featured, setFeatured] = useState(null);
  const [onSale, setOnSale] = useState(null);
  const [categories, setCategories] = useState([]);

  useEffect(() => {
    let active = true;
    // Ưu tiên sản phẩm do cửa hàng đánh dấu nổi bật; chưa có thì hiện sản phẩm mới nhất.
    getFeaturedProducts(4)
      .then(({ products }) =>
        products?.length
          ? {
              products,
              title: "Sản phẩm nổi bật",
              href: "/products?isFeatured=true",
            }
          : getNewProducts(4).then((latest) => ({
              products: latest.products || [],
              title: "Sản phẩm nổi bật",
              href: "/products?sortBy=createdAt",
            })),
      )
      .then((result) => {
        if (active) setFeatured(result);
      })
      .catch(() => {
        if (active)
          setFeatured({
            error: true,
            title: "Sản phẩm nổi bật",
            href: "/products",
          });
      });
    getOnSaleProducts(4)
      .then(({ products }) => {
        if (active) setOnSale({ products: products || [] });
      })
      .catch(() => {
        if (active) setOnSale({ products: [] });
      });
    getCategories({ isActive: true, limit: 4 })
      .then(({ categories: list }) => {
        if (active) setCategories(list || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return (
    <main className="storefront storefront-home">
      <section className="sh-hero" aria-labelledby="home-title">
        <div className="sh-container">
          <div className="sh-hero__grid">
            <div className="sh-hero__copy">
              <h1 id="home-title">
                Bảo Vệ An Toàn
                <span>Ngôi Nhà Của Bạn</span>
              </h1>
              <p>
                Khám phá bộ sưu tập thiết bị an ninh hiện đại với công nghệ tiên
                tiến, đảm bảo an toàn tuyệt đối cho gia đình và doanh nghiệp.
              </p>
              <div className="sh-hero__cta">
                <Link to="/products" className="sh-btn sh-btn--cyan">
                  Khám Phá Sản Phẩm
                </Link>
                <Link to="/contact" className="sh-btn sh-btn--outline">
                  Tư Vấn Miễn Phí
                </Link>
              </div>
              <dl className="sh-hero__stats">
                <div>
                  <dt>1000+</dt>
                  <dd>Khách hàng tin tưởng</dd>
                </div>
                <div>
                  <dt>24/7</dt>
                  <dd>Hỗ trợ kỹ thuật</dd>
                </div>
              </dl>
            </div>

            <div className="sh-hero__media">
              <StoreImage
                src="/images/banners/banner.jpg"
                alt="Camera giám sát lắp trước ngôi nhà"
                width={1536}
                height={1024}
                fetchPriority="high"
              />
              <div className="sh-hero__badge">
                <ShieldIcon size={26} />
                <div>
                  <strong>Bảo hành 2 năm</strong>
                  <span>Chính hãng 100%</span>
                </div>
              </div>
            </div>
          </div>

          {categories.length > 0 && (
            <ul className="sh-hero__tiles" aria-label="Danh mục nổi bật">
              {categories.map((category) => (
                <li key={category._id}>
                  <Link to={`/products?category=${category._id}`}>
                    <span className="sh-hero__tile-icon">
                      <CategoryIcon category={category} size={26} />
                    </span>
                    <span>{category.name}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <HomeCollection
        title={featured?.title || "Sản phẩm nổi bật"}
        href={featured?.href || "/products"}
        result={featured}
      />

      {onSale?.products.length > 0 && (
        <HomeCollection
          title="Đang giảm giá"
          href="/products?sortBy=price&sortOrder=asc"
          result={onSale}
        />
      )}

      <section className="home-section home-section--last">
        <div className="sh-container">
          <ul className="shop-benefits" aria-label="Lợi ích khi mua hàng">
            <li>
              <CheckIcon size={20} />
              <div>
                <strong>Thông tin rõ ràng</strong>
                <span>Xem thông số và tình trạng hàng trước khi mua.</span>
              </div>
            </li>
            <li>
              <CheckIcon size={20} />
              <div>
                <strong>Thanh toán khi nhận hàng</strong>
                <span>Biết tổng tiền và phí giao trước khi xác nhận.</span>
              </div>
            </li>
            <li>
              <CheckIcon size={20} />
              <div>
                <strong>Theo dõi đơn hàng</strong>
                <span>Xem trạng thái và chi tiết đơn trong tài khoản.</span>
              </div>
            </li>
          </ul>
        </div>
      </section>
    </main>
  );
}
export default Home;
