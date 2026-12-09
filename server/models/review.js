const mongoose = require("mongoose");

const reviewSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    // Tên hiển thị tại thời điểm đánh giá (không tiết lộ email hay id người dùng).
    authorName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    rating: {
      type: Number,
      required: [true, "Vui lòng chọn số sao."],
      min: [1, "Số sao tối thiểu là 1."],
      max: [5, "Số sao tối đa là 5."],
      validate: {
        validator: Number.isInteger,
        message: "Số sao phải là số nguyên.",
      },
    },
    comment: {
      type: String,
      trim: true,
      maxlength: [1000, "Nhận xét tối đa 1000 ký tự."],
      default: "",
    },
  },
  { timestamps: true },
);

// Mỗi khách chỉ có một đánh giá cho mỗi sản phẩm (có thể sửa lại).
reviewSchema.index({ product: 1, user: 1 }, { unique: true });
reviewSchema.index({ product: 1, createdAt: -1 });

module.exports = mongoose.model("Review", reviewSchema);
