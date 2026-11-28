const Brand = require("../models/brand");
const slugify = require("../utils/slugify");

const createBrand = async (req, res) => {
  try {
    const { name, description, logo, website, isActive, sortOrder } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ message: "Tên thương hiệu là bắt buộc." });
    }

    const normalizedName = name.trim();

    const existingBrand = await Brand.findOne({ name: normalizedName });
    if (existingBrand) {
      return res.status(409).json({ message: "Thương hiệu đã tồn tại." });
    }

    const brand = await Brand.create({
      name: normalizedName,
      description: description?.trim(),
      logo: logo?.trim(),
      website: website?.trim(),
      isActive: isActive !== undefined ? isActive : true,
      sortOrder: sortOrder || 0,
    });

    return res.status(201).json({
      message: "Tạo thương hiệu thành công!",
      brand,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "Thương hiệu đã tồn tại." });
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
    console.error("Create brand error:", error.message);
    return res
      .status(500)
      .json({ message: "Lỗi máy chủ khi tạo thương hiệu." });
  }
};

const getBrands = async (req, res) => {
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
    const [brands, total] = await Promise.all([
      Brand.find(query)
        .sort({ sortOrder: 1, createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      Brand.countDocuments(query),
    ]);

    return res.status(200).json({
      brands,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages: Math.ceil(total / parseInt(limit)),
      },
    });
  } catch (error) {
    console.error("Get brands error:", error.message);
    return res
      .status(500)
      .json({ message: "Lỗi máy chủ khi lấy danh sách thương hiệu." });
  }
};

const getBrandById = async (req, res) => {
  try {
    const brand = await Brand.findById(req.params.id);
    if (!brand) {
      return res.status(404).json({ message: "Không tìm thấy thương hiệu." });
    }
    return res.status(200).json({ brand });
  } catch (error) {
    console.error("Get brand by ID error:", error.message);
    return res
      .status(500)
      .json({ message: "Lỗi máy chủ khi lấy thương hiệu." });
  }
};

const getBrandBySlug = async (req, res) => {
  try {
    const brand = await Brand.findOne({ slug: req.params.slug });
    if (!brand) {
      return res.status(404).json({ message: "Không tìm thấy thương hiệu." });
    }
    return res.status(200).json({ brand });
  } catch (error) {
    console.error("Get brand by slug error:", error.message);
    return res
      .status(500)
      .json({ message: "Lỗi máy chủ khi lấy thương hiệu." });
  }
};

const updateBrand = async (req, res) => {
  try {
    const { name, description, logo, website, isActive, sortOrder } = req.body;

    const updateData = {};
    if (name !== undefined) {
      if (!name.trim()) {
        return res
          .status(400)
          .json({ message: "Tên thương hiệu không được để trống." });
      }
      updateData.name = name.trim();
      updateData.slug = slugify(name);
    }
    if (description !== undefined) updateData.description = description.trim();
    if (logo !== undefined) updateData.logo = logo.trim();
    if (website !== undefined) updateData.website = website.trim();
    if (isActive !== undefined) updateData.isActive = isActive;
    if (sortOrder !== undefined) updateData.sortOrder = sortOrder;

    const brand = await Brand.findByIdAndUpdate(req.params.id, updateData, {
      returnDocument: "after",
      runValidators: true,
    });

    if (!brand) {
      return res.status(404).json({ message: "Không tìm thấy thương hiệu." });
    }

    return res.status(200).json({
      message: "Cập nhật thương hiệu thành công!",
      brand,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "Tên thương hiệu đã tồn tại." });
    }
    console.error("Update brand error:", error.message);
    return res
      .status(500)
      .json({ message: "Lỗi máy chủ khi cập nhật thương hiệu." });
  }
};

const deleteBrand = async (req, res) => {
  try {
    const brand = await Brand.findByIdAndUpdate(req.params.id, { $set: { isActive: false } });
    if (!brand) {
      return res.status(404).json({ message: "Không tìm thấy thương hiệu." });
    }
    return res.status(200).json({ message: "Đã lưu trữ thương hiệu." });
  } catch (error) {
    console.error("Delete brand error:", error.message);
    return res
      .status(500)
      .json({ message: "Lỗi máy chủ khi xóa thương hiệu." });
  }
};

module.exports = {
  createBrand,
  getBrands,
  getBrandById,
  getBrandBySlug,
  updateBrand,
  deleteBrand,
};
