const mongoose = require("mongoose");
const Order = require("../models/order");
const Product = require("../models/product");
const Review = require("../models/review");

const PAGE_SIZE = 5;
const isId = (value) => mongoose.isObjectIdOrHexString(value);
const round1 = (value) => Math.round(value * 10) / 10;

// Chỉ khách đã nhận hàng (đơn DELIVERED) mới được đánh giá sản phẩm đó.
const hasPurchased = async (userId, productId) =>
  Boolean(
    await Order.exists({
      user: userId,
      status: "DELIVERED",
      "items.product": productId,
    }),
  );

// Tính lại điểm trung bình và số đánh giá lưu trên sản phẩm.
async function refreshRating(productId) {
  const [stats] = await Review.aggregate([
    { $match: { product: new mongoose.Types.ObjectId(String(productId)) } },
    { $group: { _id: null, average: { $avg: "$rating" }, count: { $sum: 1 } } },
  ]);
  await Product.updateOne(
    { _id: productId },
    {
      $set: {
        averageRating: stats ? round1(stats.average) : 0,
        reviewCount: stats?.count || 0,
      },
    },
  );
}

// Công khai: danh sách đánh giá + thống kê theo sao.
const listReviews = async (req, res) => {
  try {
    const { productId } = req.params;
    if (
      !isId(productId) ||
      !(await Product.exists({ _id: productId, isActive: true }))
    ) {
      return res.status(404).json({ message: "Không tìm thấy sản phẩm." });
    }

    const page = Math.min(
      1000,
      Math.max(1, Number.parseInt(req.query.page, 10) || 1),
    );
    const match = { product: new mongoose.Types.ObjectId(productId) };

    const [reviews, groups] = await Promise.all([
      Review.find(match)
        .sort({ createdAt: -1, _id: -1 })
        .skip((page - 1) * PAGE_SIZE)
        .limit(PAGE_SIZE)
        .select("authorName rating comment createdAt updatedAt")
        .lean(),
      Review.aggregate([
        { $match: match },
        { $group: { _id: "$rating", count: { $sum: 1 } } },
      ]),
    ]);

    const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    let count = 0;
    let sum = 0;
    for (const { _id, count: n } of groups) {
      distribution[_id] = n;
      count += n;
      sum += _id * n;
    }

    return res.json({
      reviews,
      summary: {
        average: count ? round1(sum / count) : 0,
        count,
        distribution,
      },
      pagination: {
        page,
        total: count,
        totalPages: Math.ceil(count / PAGE_SIZE),
      },
    });
  } catch (error) {
    console.error("List reviews error:", error.message);
    return res.status(500).json({ message: "Không thể tải đánh giá." });
  }
};

// Khách đăng nhập: có được đánh giá sản phẩm này không và đã đánh giá chưa.
const getMyReview = async (req, res) => {
  try {
    const { productId } = req.params;
    if (!isId(productId)) {
      return res.status(404).json({ message: "Không tìm thấy sản phẩm." });
    }
    const [purchased, review] = await Promise.all([
      hasPurchased(req.user.id, productId),
      Review.findOne({ product: productId, user: req.user.id })
        .select("rating comment createdAt updatedAt")
        .lean(),
    ]);
    return res.json({ canReview: purchased, review });
  } catch (error) {
    console.error("Get my review error:", error.message);
    return res.status(500).json({ message: "Không thể tải đánh giá của bạn." });
  }
};

// Tạo mới hoặc sửa đánh giá của chính mình.
const saveMyReview = async (req, res) => {
  try {
    const { productId } = req.params;
    if (!isId(productId) || !(await Product.exists({ _id: productId }))) {
      return res.status(404).json({ message: "Không tìm thấy sản phẩm." });
    }

    const rating = Number(req.body?.rating);
    const comment = req.body?.comment ?? "";
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({ message: "Vui lòng chọn từ 1 đến 5 sao." });
    }
    if (typeof comment !== "string" || comment.trim().length > 1000) {
      return res.status(400).json({ message: "Nhận xét tối đa 1000 ký tự." });
    }

    if (!(await hasPurchased(req.user.id, productId))) {
      return res.status(403).json({
        message: "Bạn cần mua và nhận sản phẩm này trước khi đánh giá.",
      });
    }

    const review = await Review.findOneAndUpdate(
      { product: productId, user: req.user.id },
      { $set: { rating, comment: comment.trim(), authorName: req.user.name } },
      {
        upsert: true,
        returnDocument: "after",
        runValidators: true,
        setDefaultsOnInsert: true,
      },
    )
      .select("authorName rating comment createdAt updatedAt")
      .lean();

    await refreshRating(productId);
    return res.json({ message: "Cảm ơn bạn đã đánh giá sản phẩm.", review });
  } catch (error) {
    if (error.code === 11000) {
      return res
        .status(409)
        .json({ message: "Đánh giá đang được xử lý. Vui lòng thử lại." });
    }
    console.error("Save review error:", error.message);
    return res.status(500).json({ message: "Không thể lưu đánh giá." });
  }
};

// Chủ đánh giá hoặc Admin được xóa đánh giá.
const deleteReview = async (req, res) => {
  try {
    if (!isId(req.params.id)) {
      return res.status(404).json({ message: "Không tìm thấy đánh giá." });
    }
    const review = await Review.findById(req.params.id);
    if (!review) {
      return res.status(404).json({ message: "Không tìm thấy đánh giá." });
    }
    if (req.user.role !== "admin" && String(review.user) !== req.user.id) {
      return res
        .status(403)
        .json({ message: "Bạn không có quyền xóa đánh giá này." });
    }
    await review.deleteOne();
    await refreshRating(review.product);
    return res.json({ message: "Đã xóa đánh giá." });
  } catch (error) {
    console.error("Delete review error:", error.message);
    return res.status(500).json({ message: "Không thể xóa đánh giá." });
  }
};

module.exports = { listReviews, getMyReview, saveMyReview, deleteReview };
