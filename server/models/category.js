const mongoose = require("mongoose");
const slugify = require("../utils/slugify");

const categorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Tên danh mục là bắt buộc."],
      trim: true,
      unique: true,
      maxlength: 100,
    },
    slug: {
      type: String,
      required: [true, "Slug là bắt buộc."],
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 100,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 500,
    },
    image: {
      type: String,
      trim: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    sortOrder: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true },
);

// Tạo slug tự động từ name trước khi validate
categorySchema.pre("validate", async function () {
  if (!this.slug && this.name) {
    const slug = slugify(this.name);

    if (!slug) {
      throw new Error(
        "Tên danh mục không hợp lệ để tạo slug (chỉ chứa ký tự đặc biệt).",
      );
    }

    this.slug = slug;
  }
});

module.exports = mongoose.model("Category", categorySchema);
