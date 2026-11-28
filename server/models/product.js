const mongoose = require("mongoose");
const slugify = require("../utils/slugify");

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Tên sản phẩm là bắt buộc."],
      trim: true,
      maxlength: 200,
    },
    slug: {
      type: String,
      required: [true, "Slug là bắt buộc."],
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 200,
    },
    sku: {
      type: String,
      required: [true, "Mã sản phẩm (SKU) là bắt buộc."],
      unique: true,
      trim: true,
      uppercase: true,
      maxlength: 50,
    },
    description: {
      type: String,
      required: [true, "Mô tả sản phẩm là bắt buộc."],
      trim: true,
    },
    shortDescription: {
      type: String,
      trim: true,
      maxlength: 300,
    },
    price: {
      type: Number,
      required: [true, "Giá bán là bắt buộc."],
      min: [0, "Giá bán không được âm."],
    },
    salePrice: {
      type: Number,
      min: [0, "Giá khuyến mãi không được âm."],
      validate: {
        validator: function (value) {
          return !value || value < this.price;
        },
        message: "Giá khuyến mãi phải nhỏ hơn giá bán.",
      },
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: [true, "Danh mục là bắt buộc."],
    },
    brand: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Brand",
      required: [true, "Thương hiệu là bắt buộc."],
    },
    images: [
      {
        url: { type: String, required: true },
        alt: { type: String, trim: true },
        isPrimary: { type: Boolean, default: false },
      },
    ],
    specifications: [
      {
        name: { type: String, required: true, trim: true },
        value: { type: String, required: true, trim: true },
      },
    ],
    stock: {
      type: Number,
      required: [true, "Số lượng tồn kho là bắt buộc."],
      min: [0, "Số lượng tồn kho không được âm."],
      default: 0,
    },
    checkoutMarks: { type: mongoose.Schema.Types.Mixed, select: false },
    inventoryRequests: {
      type: [new mongoose.Schema({
        delta: Number,
        reason: String,
        status: String,
        requestedBy: String,
        requestedById: String,
        requestedAt: Date,
        decidedBy: String,
        decidedById: String,
        decidedAt: Date,
        decisionReason: String,
        stockBefore: Number,
        stockAfter: Number,
      })],
      default: undefined,
      select: false,
    },
    visibilityRequest: { type: mongoose.Schema.Types.Mixed, select: false },
    activeCheckoutHolds: { type: Number, select: false },
    lowStockThreshold: {
      type: Number,
      default: 5,
      min: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
    tags: [
      {
        type: String,
        trim: true,
      },
    ],
    averageRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    reviewCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    soldCount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { timestamps: true },
);

// Indexes for search and filter
productSchema.index({ name: "text", description: "text", tags: "text" });
productSchema.index({ category: 1, isActive: 1 });
productSchema.index({ brand: 1, isActive: 1 });
productSchema.index({ price: 1 });
productSchema.index({ isFeatured: 1, isActive: 1 });
productSchema.index({ createdAt: -1 });

// Tạo slug tự động từ name trước khi validate
productSchema.pre("validate", async function () {
  if (!this.slug && this.name) {
    const slug = slugify(this.name);

    if (!slug) {
      throw new Error(
        "Tên sản phẩm không hợp lệ để tạo slug (chỉ chứa ký tự đặc biệt).",
      );
    }

    this.slug = slug;
  }

  // Đảm bảo có ít nhất 1 ảnh primary
  if (this.images && this.images.length > 0) {
    const hasPrimary = this.images.some((img) => img.isPrimary);
    if (!hasPrimary) {
      this.images[0].isPrimary = true;
    }
  }
});

// Virtual: giá hiệu lực (salePrice nếu có, không thì price)
productSchema.virtual("effectivePrice").get(function () {
  return this.salePrice && this.salePrice < this.price
    ? this.salePrice
    : this.price;
});

// Virtual: trạng thái tồn kho
productSchema.virtual("stockStatus").get(function () {
  if (this.stock <= 0) return "out_of_stock";
  if (this.stock <= this.lowStockThreshold) return "low_stock";
  return "in_stock";
});

// Đảm bảo virtuals được serialize
productSchema.set("toJSON", { virtuals: true });
productSchema.set("toObject", { virtuals: true });

module.exports = mongoose.model("Product", productSchema);
