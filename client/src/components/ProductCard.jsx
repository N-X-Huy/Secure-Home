import { Link, useNavigate } from "react-router-dom";
import StoreImage from "./StoreImage";
import { getProductImages } from "../services/productImages";
import { useState } from "react";
import { useAuth } from "../contexts/useAuth";
import { addCartItem } from "../services/cartService";
import { formatPrice } from "../services/formatPrice";
import { CartIcon } from "./Icons";
import { Stars } from "./Stars";

function ProductCard({ product }) {
  const { token, isLoggedIn, user } = useAuth();
  const navigate = useNavigate();
  const [message, setMessage] = useState("");
  const [adding, setAdding] = useState(false);
  if (!product) return null;

  const detailPath = `/products/${product._id}`;
  const canBuy = !isLoggedIn || user?.role === "customer";

  const handleAddToCart = async () => {
    if (!isLoggedIn) {
      navigate("/login", { state: { from: detailPath } });
      return;
    }
    if (user?.role !== "customer") {
      setMessage("Chức năng giỏ hàng dành cho khách hàng.");
      return;
    }
    try {
      setAdding(true);
      await addCartItem(product._id, 1, token);
      setMessage("Đã thêm vào giỏ");
    } catch (error) {
      setMessage(error.message);
    } finally {
      setAdding(false);
    }
  };

  const [primaryImage] = getProductImages(product);
  const hasSale = product.salePrice && product.salePrice < product.price;
  const effectivePrice = hasSale ? product.salePrice : product.price;
  const salePercent = hasSale
    ? Math.round((1 - product.salePrice / product.price) * 100)
    : 0;

  const soldOut = product.stock <= 0;
  const lowStock =
    !soldOut && product.stock <= (product.lowStockThreshold || 5);

  return (
    <article className={`pcard${soldOut ? " is-sold-out" : ""}`}>
      <Link
        to={detailPath}
        className="pcard__media"
        aria-label={`Xem chi tiết ${product.name}`}
      >
        <StoreImage
          src={primaryImage?.url}
          alt={primaryImage?.alt || product.name}
          width={400}
          height={400}
          loading="lazy"
        />
        {soldOut && <span className="pcard__soldout">Hết hàng</span>}
        {hasSale && !soldOut && (
          <span className="pcard__sale">-{salePercent}%</span>
        )}
      </Link>

      <div className="pcard__body">
        <div className="pcard__meta">
          <span className="pcard__category">{product.category?.name}</span>
          {product.brand?.name && (
            <span className="pcard__brand">{product.brand.name}</span>
          )}
        </div>

        <h3 className="pcard__title">
          <Link to={detailPath}>{product.name}</Link>
        </h3>

        <div className="pcard__price">
          <span className="pcard__price-now">
            {formatPrice(effectivePrice)}
          </span>
          {hasSale && (
            <span className="pcard__price-old">
              {formatPrice(product.price)}
            </span>
          )}
        </div>

        {product.reviewCount > 0 && (
          <div className="pcard__rating">
            <Stars value={product.averageRating} />
            <span>
              {product.averageRating.toFixed(1)} ({product.reviewCount})
            </span>
          </div>
        )}

        {lowStock && <span className="pcard__low-stock">Sắp hết hàng</span>}

        <div className="pcard__actions">
          <Link to={detailPath} className="pcard__detail">
            Xem chi tiết
          </Link>
          {canBuy && (
            <button
              type="button"
              className="pcard__cart"
              aria-label={`Thêm ${product.name} vào giỏ hàng`}
              disabled={adding || soldOut}
              onClick={handleAddToCart}
            >
              <CartIcon size={18} />
            </button>
          )}
        </div>
        {message && (
          <span className="pcard__feedback" role="status">
            {message}
          </span>
        )}
      </div>
    </article>
  );
}

export default ProductCard;
