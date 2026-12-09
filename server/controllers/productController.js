const mongoose = require("mongoose");
const Product = require("../models/product");
const slugify = require("../utils/slugify");
const Category = require("../models/category");
const Brand = require("../models/brand");

const createProduct = async (req, res) => {
  try {
    const {
      name,
      sku,
      description,
      shortDescription,
      price,
      salePrice,
      category,
      brand,
      images,
      specifications,
      stock,
      lowStockThreshold,
      isActive,
      isFeatured,
      tags,
    } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ message: "Tên sản phẩm là bắt buộc." });
    }
    if (!sku || !sku.trim()) {
      return res
        .status(400)
        .json({ message: "Mã sản phẩm (SKU) là bắt buộc." });
    }
    if (!description || !description.trim()) {
      return res.status(400).json({ message: "Mô tả sản phẩm là bắt buộc." });
    }
    if (price === undefined || price === null || isNaN(price) || price < 0) {
      return res.status(400).json({ message: "Giá bán phải là số không âm." });
    }
    if (!category) {
      return res.status(400).json({ message: "Danh mục là bắt buộc." });
    }
    if (!brand) {
      return res.status(400).json({ message: "Thương hiệu là bắt buộc." });
    }

    const categoryExists = await Category.findById(category);
    if (!categoryExists || categoryExists.isActive === false) {
      return res
        .status(400)
        .json({ message: "Danh mục không tồn tại hoặc đã lưu trữ." });
    }

    const brandExists = await Brand.findById(brand);
    if (!brandExists || brandExists.isActive === false) {
      return res
        .status(400)
        .json({ message: "Thương hiệu không tồn tại hoặc đã lưu trữ." });
    }

    const existingSku = await Product.findOne({
      sku: sku.trim().toUpperCase(),
    });
    if (existingSku) {
      return res.status(409).json({ message: "Mã sản phẩm (SKU) đã tồn tại." });
    }

    if (salePrice !== undefined && salePrice !== null && salePrice !== "") {
      const salePriceNum = Number(salePrice);
      if (salePriceNum >= price) {
        return res
          .status(400)
          .json({ message: "Giá khuyến mãi phải nhỏ hơn giá bán." });
      }
    }

    if (stock !== undefined && stock !== 0) {
      return res
        .status(409)
        .json({
          message:
            "Sản phẩm mới bắt đầu với tồn bằng 0. Hãy tạo yêu cầu nhập kho.",
        });
    }
    if (isActive !== undefined && req.user.role !== "admin") {
      return res
        .status(403)
        .json({ message: "Chỉ Admin được quyết định trạng thái hiển thị." });
    }

    const productImages = images && images.length > 0 ? images : [];
    if (productImages.length > 0) {
      const hasPrimary = productImages.some((img) => img.isPrimary);
      if (!hasPrimary) {
        productImages[0].isPrimary = true;
      }
    }

    const product = await Product.create({
      name: name.trim(),
      sku: sku.trim().toUpperCase(),
      description: description.trim(),
      shortDescription: shortDescription?.trim(),
      price: Number(price),
      salePrice: salePrice && salePrice !== "" ? Number(salePrice) : undefined,
      category,
      brand,
      images: productImages,
      specifications: specifications || [],
      stock: 0,
      lowStockThreshold: Number(lowStockThreshold) || 5,
      isActive: isActive !== undefined ? isActive : true,
      isFeatured: isFeatured || false,
      tags: tags || [],
    });

    await product.populate("category", "name slug");
    await product.populate("brand", "name slug logo");

    return res.status(201).json({
      message: "Tạo sản phẩm thành công!",
      product,
    });
  } catch (error) {
    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern)[0];
      if (field === "slug") {
        return res.status(409).json({
          message: "Tên sản phẩm đã tạo slug trùng lặp. Hãy đổi tên khác.",
        });
      }
      if (field === "sku") {
        return res
          .status(409)
          .json({ message: "Mã sản phẩm (SKU) đã tồn tại." });
      }
      return res.status(409).json({ message: "Dữ liệu đã tồn tại." });
    }
    // Handle Mongoose ValidationError (including pre-validate hook errors)
    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors).map((e) => e.message);
      return res.status(400).json({ message: messages.join("; ") });
    }
    // Handle custom error from pre-validate hook (slug generation failure)
    if (error.message && error.message.includes("slug")) {
      return res.status(400).json({ message: error.message });
    }
    console.error("Create product error:", error.message);
    return res.status(500).json({ message: "Lỗi máy chủ khi tạo sản phẩm." });
  }
};

const getProducts = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 12,
      search,
      category,
      brand,
      minPrice,
      maxPrice,
      isActive,
      isFeatured,
      inStock,
      sortBy = "createdAt",
      sortOrder = "desc",
    } = req.query;

    const query = {};

    if (search) {
      query.$text = { $search: search };
    }

    if (category) {
      const cat = mongoose.Types.ObjectId.isValid(category)
        ? await Category.findOne({
            $or: [{ _id: category }, { slug: category }],
          })
        : await Category.findOne({ slug: category });
      if (cat) query.category = cat._id;
      else query._id = { $in: [] };
    }

    if (brand) {
      const br = mongoose.Types.ObjectId.isValid(brand)
        ? await Brand.findOne({ $or: [{ _id: brand }, { slug: brand }] })
        : await Brand.findOne({ slug: brand });
      if (br) query.brand = br._id;
      else query._id = { $in: [] };
    }

    if (minPrice !== undefined || maxPrice !== undefined) {
      const min = minPrice === undefined ? undefined : Number(minPrice);
      const max = maxPrice === undefined ? undefined : Number(maxPrice);
      if (
        (min !== undefined && (!Number.isFinite(min) || min < 0)) ||
        (max !== undefined && (!Number.isFinite(max) || max < 0)) ||
        (min !== undefined && max !== undefined && min > max)
      ) {
        return res.status(400).json({ message: "Khoảng giá không hợp lệ." });
      }
      query.price = {};
      if (min !== undefined) query.price.$gte = min;
      if (max !== undefined) query.price.$lte = max;
    }

    // Public product listing never exposes inactive products.
    query.isActive = true;

    if (isFeatured !== undefined) {
      query.isFeatured = isFeatured === "true";
    }

    // Chỉ lấy sản phẩm còn hàng.
    if (inStock === "true") {
      query.stock = { $gt: 0 };
    }

    const allowedSortFields = [
      "createdAt",
      "price",
      "name",
      "averageRating",
      "soldCount",
    ];
    const safeSortBy = allowedSortFields.includes(sortBy)
      ? sortBy
      : "createdAt";
    const safeSortOrder = sortOrder === "asc" ? 1 : -1;
    const sort = { [safeSortBy]: safeSortOrder, _id: safeSortOrder };

    const safePage = Math.max(1, Number.parseInt(page, 10) || 1);
    const safeLimit = Math.min(
      48,
      Math.max(1, Number.parseInt(limit, 10) || 12),
    );
    const skip = (safePage - 1) * safeLimit;

    const [products, total] = await Promise.all([
      Product.find(query)
        .populate("category", "name slug")
        .populate("brand", "name slug logo")
        .sort(sort)
        .skip(skip)
        .limit(safeLimit)
        .lean(),
      Product.countDocuments(query),
    ]);

    return res.status(200).json({
      products,
      pagination: {
        page: safePage,
        limit: safeLimit,
        total,
        totalPages: Math.ceil(total / safeLimit),
      },
    });
  } catch (error) {
    console.error("Get products error:", error.message);
    return res
      .status(500)
      .json({ message: "Lỗi máy chủ khi lấy danh sách sản phẩm." });
  }
};

const getProductById = async (req, res) => {
  try {
    const product = await Product.findOne({
      _id: req.params.id,
      isActive: true,
    })
      .populate("category", "name slug")
      .populate("brand", "name slug logo")
      .lean();

    if (!product) {
      return res.status(404).json({ message: "Không tìm thấy sản phẩm." });
    }

    return res.status(200).json({ product });
  } catch (error) {
    if (error.name === "CastError")
      return res.status(404).json({ message: "Không tìm thấy sản phẩm." });
    console.error("Get product by ID error:", error.message);
    return res.status(500).json({ message: "Lỗi máy chủ khi lấy sản phẩm." });
  }
};

const getProductBySlug = async (req, res) => {
  try {
    const product = await Product.findOne({
      slug: req.params.slug,
      isActive: true,
    })
      .populate("category", "name slug")
      .populate("brand", "name slug logo")
      .lean();

    if (!product) {
      return res.status(404).json({ message: "Không tìm thấy sản phẩm." });
    }

    return res.status(200).json({ product });
  } catch (error) {
    console.error("Get product by slug error:", error.message);
    return res.status(500).json({ message: "Lỗi máy chủ khi lấy sản phẩm." });
  }
};

const updateProduct = async (req, res) => {
  try {
    const {
      name,
      sku,
      description,
      shortDescription,
      price,
      salePrice,
      category,
      brand,
      images,
      specifications,
      stock,
      lowStockThreshold,
      isActive,
      isFeatured,
      tags,
    } = req.body;

    const updateData = {};

    if (name !== undefined) {
      if (!name.trim()) {
        return res
          .status(400)
          .json({ message: "Tên sản phẩm không được để trống." });
      }
      updateData.name = name.trim();
      updateData.slug = slugify(name);
    }

    if (sku !== undefined) {
      if (!sku.trim()) {
        return res
          .status(400)
          .json({ message: "Mã sản phẩm (SKU) không được để trống." });
      }
      const existingSku = await Product.findOne({
        sku: sku.trim().toUpperCase(),
        _id: { $ne: req.params.id },
      });
      if (existingSku) {
        return res
          .status(409)
          .json({ message: "Mã sản phẩm (SKU) đã tồn tại." });
      }
      updateData.sku = sku.trim().toUpperCase();
    }

    if (description !== undefined) {
      if (!description.trim()) {
        return res
          .status(400)
          .json({ message: "Mô tả sản phẩm không được để trống." });
      }
      updateData.description = description.trim();
    }

    if (shortDescription !== undefined) {
      updateData.shortDescription = shortDescription?.trim();
    }

    if (price !== undefined) {
      if (isNaN(price) || price < 0) {
        return res
          .status(400)
          .json({ message: "Giá bán phải là số không âm." });
      }
      updateData.price = Number(price);
    }

    if (salePrice !== undefined) {
      if (salePrice === "" || salePrice === null) {
        updateData.salePrice = undefined;
      } else {
        const salePriceNum = Number(salePrice);
        if (isNaN(salePriceNum) || salePriceNum < 0) {
          return res
            .status(400)
            .json({ message: "Giá khuyến mãi phải là số không âm." });
        }
        const currentProduct = await Product.findById(req.params.id).select(
          "price",
        );
        if (!currentProduct)
          return res.status(404).json({ message: "Không tìm thấy sản phẩm." });
        const comparePrice =
          updateData.price !== undefined
            ? updateData.price
            : currentProduct.price;
        if (salePriceNum >= comparePrice) {
          return res
            .status(400)
            .json({ message: "Giá khuyến mãi phải nhỏ hơn giá bán." });
        }
        updateData.salePrice = salePriceNum;
      }
    }

    if (category !== undefined) {
      const categoryExists = await Category.findById(category);
      if (!categoryExists) {
        return res.status(400).json({ message: "Danh mục không tồn tại." });
      }
      if (
        categoryExists.isActive === false &&
        !(await Product.exists({ _id: req.params.id, category }))
      ) {
        return res.status(400).json({ message: "Danh mục đã lưu trữ." });
      }
      updateData.category = category;
    }

    if (brand !== undefined) {
      const brandExists = await Brand.findById(brand);
      if (!brandExists) {
        return res.status(400).json({ message: "Thương hiệu không tồn tại." });
      }
      if (
        brandExists.isActive === false &&
        !(await Product.exists({ _id: req.params.id, brand }))
      ) {
        return res.status(400).json({ message: "Thương hiệu đã lưu trữ." });
      }
      updateData.brand = brand;
    }

    if (images !== undefined) {
      const productImages = images && images.length > 0 ? images : [];
      if (productImages.length > 0) {
        const hasPrimary = productImages.some((img) => img.isPrimary);
        if (!hasPrimary) {
          productImages[0].isPrimary = true;
        }
      }
      updateData.images = productImages;
    }

    if (specifications !== undefined) {
      updateData.specifications = specifications || [];
    }

    if (stock !== undefined) {
      const stockNum = Number(stock);
      if (isNaN(stockNum) || stockNum < 0) {
        return res
          .status(400)
          .json({ message: "Số lượng tồn kho không được âm." });
      }
      const unchanged = await Product.exists({
        _id: req.params.id,
        stock: stockNum,
      });
      if (!unchanged) {
        return res.status(409).json({
          message: "Không thể thay đổi tồn kho qua biểu mẫu sửa sản phẩm.",
        });
      }
    }

    if (lowStockThreshold !== undefined) {
      updateData.lowStockThreshold = Number(lowStockThreshold) || 5;
    }

    if (isActive !== undefined) {
      if (req.user.role !== "admin") {
        return res
          .status(403)
          .json({ message: "Chỉ Admin được quyết định trạng thái hiển thị." });
      }
      updateData.isActive = isActive;
    }

    if (isFeatured !== undefined) {
      updateData.isFeatured = isFeatured;
    }

    if (tags !== undefined) {
      updateData.tags = tags || [];
    }

    const product = await Product.findByIdAndUpdate(req.params.id, updateData, {
      returnDocument: "after",
      runValidators: true,
    })
      .populate("category", "name slug")
      .populate("brand", "name slug logo");

    if (!product) {
      return res.status(404).json({ message: "Không tìm thấy sản phẩm." });
    }

    return res.status(200).json({
      message: "Cập nhật sản phẩm thành công!",
      product,
    });
  } catch (error) {
    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern)[0];
      if (field === "slug") {
        return res.status(409).json({
          message: "Tên sản phẩm đã tạo slug trùng lặp. Hãy đổi tên khác.",
        });
      }
      if (field === "sku") {
        return res
          .status(409)
          .json({ message: "Mã sản phẩm (SKU) đã tồn tại." });
      }
      return res.status(409).json({ message: "Dữ liệu đã tồn tại." });
    }
    // Handle Mongoose ValidationError (including pre-validate hook errors)
    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors).map((e) => e.message);
      return res.status(400).json({ message: messages.join("; ") });
    }
    // Handle custom error from pre-validate hook (slug generation failure)
    if (error.message && error.message.includes("slug")) {
      return res.status(400).json({ message: error.message });
    }
    console.error("Update product error:", error.message);
    return res
      .status(500)
      .json({ message: "Lỗi máy chủ khi cập nhật sản phẩm." });
  }
};

const deleteProduct = async (req, res) => {
  try {
    const product = await Product.findByIdAndUpdate(req.params.id, {
      $set: { isActive: false },
    });
    if (!product) {
      return res.status(404).json({ message: "Không tìm thấy sản phẩm." });
    }
    return res
      .status(200)
      .json({ message: "Đã ẩn sản phẩm và giữ dữ liệu lịch sử." });
  } catch (error) {
    console.error("Delete product error:", error.message);
    return res.status(500).json({ message: "Lỗi máy chủ khi xóa sản phẩm." });
  }
};

const getFeaturedProducts = async (req, res) => {
  try {
    const { limit = 8 } = req.query;
    const products = await Product.find({ isActive: true, isFeatured: true })
      .populate("category", "name slug")
      .populate("brand", "name slug logo")
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .lean();

    return res.status(200).json({ products });
  } catch (error) {
    console.error("Get featured products error:", error.message);
    return res
      .status(500)
      .json({ message: "Lỗi máy chủ khi lấy sản phẩm nổi bật." });
  }
};

const getNewProducts = async (req, res) => {
  try {
    const { limit = 8 } = req.query;
    const products = await Product.find({ isActive: true })
      .populate("category", "name slug")
      .populate("brand", "name slug logo")
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .lean();

    return res.status(200).json({ products });
  } catch (error) {
    console.error("Get new products error:", error.message);
    return res
      .status(500)
      .json({ message: "Lỗi máy chủ khi lấy sản phẩm mới." });
  }
};

const getOnSaleProducts = async (req, res) => {
  try {
    const { limit = 8 } = req.query;
    const products = await Product.find({
      isActive: true,
      salePrice: { $exists: true, $ne: null, $gt: 0 },
    })
      .populate("category", "name slug")
      .populate("brand", "name slug logo")
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .lean();

    return res.status(200).json({ products });
  } catch (error) {
    console.error("Get on sale products error:", error.message);
    return res
      .status(500)
      .json({ message: "Lỗi máy chủ khi lấy sản phẩm khuyến mãi." });
  }
};

const getRelatedProducts = async (req, res) => {
  try {
    const { productId, categoryId, limit = 4 } = req.query;
    const query = {
      isActive: true,
      _id: { $ne: productId },
    };
    if (categoryId) {
      query.category = categoryId;
    }
    const products = await Product.find(query)
      .populate("category", "name slug")
      .populate("brand", "name slug logo")
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .lean();

    return res.status(200).json({ products });
  } catch (error) {
    console.error("Get related products error:", error.message);
    return res
      .status(500)
      .json({ message: "Lỗi máy chủ khi lấy sản phẩm liên quan." });
  }
};

module.exports = {
  createProduct,
  getProducts,
  getProductById,
  getProductBySlug,
  updateProduct,
  deleteProduct,
  getFeaturedProducts,
  getNewProducts,
  getOnSaleProducts,
  getRelatedProducts,
};
