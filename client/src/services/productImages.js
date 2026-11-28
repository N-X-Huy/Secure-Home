const showProductImages = import.meta.env.VITE_SHOW_PRODUCT_IMAGES !== "false";

export function getProductImages(product) {
  if (!showProductImages) return [];
  const images = (product.images || []).filter((image) => image?.url?.trim());
  const primary = images.find((image) => image.isPrimary);
  return primary ? [primary, ...images.filter((image) => image !== primary)] : images;
}

export function getOrderItemImage(item) {
  return showProductImages ? item?.image : undefined;
}
