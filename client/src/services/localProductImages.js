// Ảnh sản phẩm lưu trong client/public/images/Products/...
//
// CÁCH THÊM ẢNH MỚI:
//   1. Copy ảnh vào thư mục client/public/images/Products/<nhóm>/
//   2. Thêm tên file vào mảng LOCAL_IMAGE_FILES bên dưới.
//   3. Hệ thống tự ghép ảnh với sản phẩm dựa trên TÊN FILE và TÊN SẢN PHẨM
//      (ví dụ file "IP_360_do_3MP_FPT_SE_3.jpg" ghép với sản phẩm "Camera IP 360 độ 3MP FPT SE 3").
//   4. Nếu ghép sai / không ghép được, ghi tay vào MANUAL_IMAGES (key = slug hoặc SKU của sản phẩm).
//      Sản phẩm không có ảnh nào sẽ hiện ảnh tạm placeholder-product.svg.

const LOCAL_IMAGE_FILES = [
  "Accessories/Webcam_Hyper_HD_1080p_HC437.jpg",
  "Accessories/Webcam_tich_hop_Micro_Logitech_HD_Brio_100.jpg",
  "Camera/Giam_sat_IP_8MP_TP-Link_Tapo_C260.jpg",
  "Camera/Giam_sat_ngoai_troi_3MP TP-Link_Tapo_TC65.jpg",
  "Camera/IP_360_do_3MP_FPT_SE_3.jpg",
  "Camera/IP_360_do_3MP_Imou_TA32CP-L.jpg",
  "Camera/IP_360_do_4MP_Ezviz_CS-C6.jpg",
  "Camera/IP_360_do_4MP_Xiaomi_C400.jpg",
  "Camera/IP_ngoai_troi_360_do_3MP_Ezviz_H8C.jpg",
  "Camera/IP_ngoai_troi_3MP_FPT-SE_2S.jpg",
  "Camera/IP_ngoai_troi_5MP_Imou_IPC-S7DP-5M0WEZ.jpg",
  "Camera/IP_ngoai_troi_IP_3MP_Xiaomi_AW300.jpg",
  "Sensor-devices/Cam_bien_cua_thong_minh_Aqara_MCCGQ11LMv.jpg",
  "Sensor-devices/Cam_bien_khoi_thong_minh_Aqara JY-GZ-03AQ.jpg",
  "Sensor-devices/Cam_bien_ro_ri_nuoc_Aqara SJCGQ11LM.jpg",
  "Smart-lock/Kdt_Hafele_DL6100.jpg",
  "Smart-lock/Kdt_bluetooth_Hafele_PP8100.jpg",
  "Smart-lock/Kdt_ndkm_Hafele_Horizon_PP2501W.jpg",
];

// Ghi tay khi tự động ghép chưa đúng. Ví dụ:
//   "camera-fpt-se-3": "Camera/IP_360_do_3MP_FPT_SE_3.jpg",
const MANUAL_IMAGES = {};

const BRANDS = new Set([
  "tapo",
  "fpt",
  "imou",
  "ezviz",
  "xiaomi",
  "aqara",
  "hafele",
  "logitech",
  "hyper",
]);

const normalize = (text = "") =>
  String(text)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

const tokenize = (text) => normalize(text).split(" ").filter(Boolean);

// Mã model (c260, tc65, ta32cp, pp8100...) quan trọng hơn từ thường.
const isModelCode = (token) =>
  /[a-z]/.test(token) &&
  /\d/.test(token) &&
  token.length >= 3 &&
  !/^\d+mp$/.test(token);

function tokenWeight(token) {
  if (isModelCode(token)) return 5;
  if (BRANDS.has(token)) return 2.5;
  if (token.length === 1) return 0.3;
  if (/^\d+mp$/.test(token)) return 1.5;
  return 1;
}

const localCatalog = LOCAL_IMAGE_FILES.map((file) => {
  const baseName = file
    .split("/")
    .pop()
    .replace(/\.[^.]+$/, "");
  const tokens = [...new Set(tokenize(baseName))];
  return {
    file,
    tokens,
    totalWeight: tokens.reduce((sum, token) => sum + tokenWeight(token), 0),
  };
});

// Mã model cho phép lệch vài ký tự cuối (vd: file "MCCGQ11LMv" vẫn khớp "MCCGQ11LM").
function hasToken(productTokens, token) {
  if (productTokens.has(token)) return true;
  if (!isModelCode(token) || token.length < 6) return false;
  for (const other of productTokens) {
    if (
      other.length >= 6 &&
      (other.startsWith(token) || token.startsWith(other))
    )
      return true;
  }
  return false;
}

export const toLocalImageUrl = (file) => `/images/Products/${file}`;

export function findLocalProductImage(product) {
  if (!product) return undefined;

  const manual = MANUAL_IMAGES[product.slug] || MANUAL_IMAGES[product.sku];
  if (manual) return toLocalImageUrl(manual);

  const productTokens = new Set(
    tokenize(
      [product.name, product.brand?.name, product.sku]
        .filter(Boolean)
        .join(" "),
    ),
  );
  if (!productTokens.size) return undefined;

  let best;
  for (const entry of localCatalog) {
    let matched = 0;
    let modelMatched = false;
    for (const token of entry.tokens) {
      if (!hasToken(productTokens, token)) continue;
      matched += tokenWeight(token);
      if (isModelCode(token)) modelMatched = true;
    }
    const score = matched / entry.totalWeight;
    const accepted = (modelMatched && score >= 0.45) || score >= 0.75;
    if (accepted && (!best || score > best.score)) best = { entry, score };
  }
  return best ? toLocalImageUrl(best.entry.file) : undefined;
}
