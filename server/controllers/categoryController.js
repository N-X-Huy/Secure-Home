const Category = require("../models/category");
const slugify = require("../utils/slugify");

const createCategory = async (req, res) => {
  try {
    const { name, description, image, isActive, sortOrder } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ message: "Tên danh mục là bắt buộc." });
    }

    const normalizedName = name.trim();

    const existingCategory = await Category.findOne({ name: normalizedName });
    if (existingCategory) {
      return res.status(409).json({ message: "Danh mục đã tồn tại." });
    }

    const category = await Category.create({
      name: normalizedName,
      description: description?.trim(),
      image: image?.trim(),
      isActive: isActive !== undefined ? isActive : true,
      sortOrder: sortOrder || 0,
    });

    return res.status(201).json({
      message: "Tạo danh mục thành công!",
      category,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "Danh mục đã tồn tại." });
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
    console.error("Create category error:", error.message);
    return res.status(500).json({ message: "Lỗi máy chủ khi tạo danh mục." });
  }
};

const getCategories = async (req, res) => {
  try {
    const { isActive, page = 1, limit = 20, search } = req.query;

    const query = {};
    if (isActive !== undefined) query.isActive = isActive === "true";
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } },
      ];
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [categories, total] = await Promise.all([
      Category.find(query)
        .sort({ sortOrder: 1, createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      Category.countDocuments(query),
    ]);

    return res.status(200).json({
      categories,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages: Math.ceil(total / parseInt(limit)),
      },
    });
  } catch (error) {
    console.error("Get categories error:", error.message);
    return res
      .status(500)
      .json({ message: "Lỗi máy chủ khi lấy danh sách danh mục." });
  }
};

const getCategoryById = async (req, res) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) {
      return res.status(404).json({ message: "Không tìm thấy danh mục." });
    }
    return res.status(200).json({ category });
  } catch (error) {
    console.error("Get category by ID error:", error.message);
    return res.status(500).json({ message: "Lỗi máy chủ khi lấy danh mục." });
  }
};

const getCategoryBySlug = async (req, res) => {
  try {
    const category = await Category.findOne({ slug: req.params.slug });
    if (!category) {
      return res.status(404).json({ message: "Không tìm thấy danh mục." });
    }
    return res.status(200).json({ category });
  } catch (error) {
    console.error("Get category by slug error:", error.message);
    return res.status(500).json({ message: "Lỗi máy chủ khi lấy danh mục." });
  }
};

const updateCategory = async (req, res) => {
  try {
    const { name, description, image, isActive, sortOrder } = req.body;

    const updateData = {};
    if (name !== undefined) {
      if (!name.trim()) {
        return res
          .status(400)
          .json({ message: "Tên danh mục không được để trống." });
      }
      updateData.name = name.trim();
      updateData.slug = slugify(name);
    }
    if (description !== undefined) updateData.description = description.trim();
    if (image !== undefined) updateData.image = image.trim();
    if (isActive !== undefined) updateData.isActive = isActive;
    if (sortOrder !== undefined) updateData.sortOrder = sortOrder;

    const category = await Category.findByIdAndUpdate(
      req.params.id,
      updateData,
      {
        returnDocument: "after",
        runValidators: true,
      },
    );

    if (!category) {
      return res.status(404).json({ message: "Không tìm thấy danh mục." });
    }

    return res.status(200).json({
      message: "Cập nhật danh mục thành công!",
      category,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "Tên danh mục đã tồn tại." });
    }
    console.error("Update category error:", error.message);
    return res
      .status(500)
      .json({ message: "Lỗi máy chủ khi cập nhật danh mục." });
  }
};

const deleteCategory = async (req, res) => {
  try {
    const category = await Category.findByIdAndUpdate(req.params.id, { $set: { isActive: false } });
    if (!category) {
      return res.status(404).json({ message: "Không tìm thấy danh mục." });
    }
    return res.status(200).json({ message: "Đã lưu trữ danh mục." });
  } catch (error) {
    console.error("Delete category error:", error.message);
    return res.status(500).json({ message: "Lỗi máy chủ khi xóa danh mục." });
  }
};

module.exports = {
  createCategory,
  getCategories,
  getCategoryById,
  getCategoryBySlug,
  updateCategory,
  deleteCategory,
};
