const publicImage = (path) => `${import.meta.env.BASE_URL}images/${path}`;
const placeholder = publicImage("placeholder-product.svg");

// Tên file có thể chứa khoảng trắng, cần mã hóa để trình duyệt tải được.
const encodePath = (path) => (path.includes("%") ? path : encodeURI(path));

export default function StoreImage({ src, alt, ...props }) {
  const localPath = src?.match(/^\/?images\/(.+)$/)?.[1];
  const imageUrl = localPath
    ? publicImage(encodePath(localPath))
    : src || placeholder;

  return (
    <img
      {...props}
      src={imageUrl}
      alt={alt}
      onError={({ currentTarget }) => {
        if (currentTarget.getAttribute("src") !== placeholder) {
          currentTarget.setAttribute("src", placeholder);
        }
      }}
    />
  );
}
