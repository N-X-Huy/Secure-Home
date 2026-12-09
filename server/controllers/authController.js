const User = require("../models/user");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

//Hàm tạo JWT
const createAccessToken = (user) => {
  return jwt.sign(
    {
      id: user._id.toString(),
      role: user.role,
      tokenVersion: user.tokenVersion ?? 0,
    },
    process.env.JWT_SECRET,
    { expiresIn: "1d" },
  );
};

// Hàm đăng ký
const register = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string" ||
      !name.trim() ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        message: "Vui lòng nhập đầy đủ họ tên, email và mật khẩu hợp lệ.",
      });
    }

    if (name.trim().length < 2 || name.trim().length > 100) {
      return res.status(400).json({
        message: "Họ tên phải có từ 2 đến 100 ký tự.",
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        message: "Mật khẩu phải có ít nhất 6 ký tự.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existingUser = await User.findOne({ email: normalizedEmail });

    if (existingUser) {
      return res.status(409).json({ message: "Email đã được sử dụng!" });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    // tạo user mới
    const newUser = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      // Không nhận role từ client để tránh người dùng tự đăng ký admin.
    });

    return res.status(201).json({
      message: "Đăng ký tài khoản thành công!",
      user: {
        id: newUser._id,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role,
      },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "Email đã được sử dụng!" });
    }
    console.error("Register error:", error.message);
    return res.status(500).json({
      message: "Lỗi máy chủ khi đăng ký tài khoản!",
    });
  }
};

// Hàm xử lý đăng nhập
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        message: "Vui lòng nhập email và mật khẩu!",
      });
    }

    // Tìm user theo email, bao gồm cả password và tokenVersion để xác thực
    const user = await User.findOne({
      email: email.trim().toLowerCase(),
    }).select("+password +tokenVersion");

    if (!user || user.isActive === false) {
      return res.status(401).json({
        message: "Email hoặc mật khẩu không chính xác!",
      });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      return res.status(401).json({
        message: "Email hoặc mật khẩu không chính xác!",
      });
    }

    const token = createAccessToken(user);

    return res.status(200).json({
      message: "Đăng nhập thành công!",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone || "",
        address: user.address || "",
      },
    });
  } catch (error) {
    console.error("Login error:", error.message);
    return res.status(500).json({
      message: "Lỗi máy chủ khi đăng nhập!",
    });
  }
};

// Đăng xuất: tăng tokenVersion khiến các JWT cũ của tài khoản mất hiệu lực.
const logout = async (req, res) => {
  try {
    await User.findByIdAndUpdate(req.user.id, {
      $inc: { tokenVersion: 1 },
    });

    return res.status(200).json({
      message: "Đăng xuất thành công!",
    });
  } catch (error) {
    console.error("Logout error:", error.message);
    return res.status(500).json({
      message: "Không thể đăng xuất. Vui lòng thử lại.",
    });
  }
};

// Trả về hồ sơ của chính tài khoản đang đăng nhập.
const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select(
      "name email role phone address createdAt updatedAt",
    );

    if (!user) {
      return res.status(404).json({ message: "Không tìm thấy tài khoản." });
    }

    return res.status(200).json({ user });
  } catch (error) {
    console.error("Get profile error:", error.message);
    return res.status(500).json({
      message: "Không thể tải hồ sơ cá nhân.",
    });
  }
};

const PHONE_PATTERN = /^[0-9+()\-\s]{8,20}$/;
const PROFILE_FIELDS = "name email role phone address createdAt updatedAt";

// Cập nhật họ tên, số điện thoại và địa chỉ mặc định của chính mình.
const updateProfile = async (req, res) => {
  try {
    const { name, phone, address } = req.body || {};
    const set = {};
    const unset = {};

    if (name !== undefined) {
      if (
        typeof name !== "string" ||
        name.trim().length < 2 ||
        name.trim().length > 100
      ) {
        return res
          .status(400)
          .json({ message: "Họ tên phải có từ 2 đến 100 ký tự." });
      }
      set.name = name.trim();
    }

    if (phone !== undefined) {
      if (typeof phone !== "string") {
        return res.status(400).json({ message: "Số điện thoại không hợp lệ." });
      }
      if (phone.trim() === "") unset.phone = 1;
      else if (!PHONE_PATTERN.test(phone.trim())) {
        return res.status(400).json({ message: "Số điện thoại không hợp lệ." });
      } else set.phone = phone.trim();
    }

    if (address !== undefined) {
      if (typeof address !== "string" || address.trim().length > 500) {
        return res.status(400).json({ message: "Địa chỉ tối đa 500 ký tự." });
      }
      if (address.trim() === "") unset.address = 1;
      else set.address = address.trim();
    }

    if (!Object.keys(set).length && !Object.keys(unset).length) {
      return res
        .status(400)
        .json({ message: "Không có thông tin nào để cập nhật." });
    }

    const user = await User.findByIdAndUpdate(
      req.user.id,
      {
        ...(Object.keys(set).length && { $set: set }),
        ...(Object.keys(unset).length && { $unset: unset }),
      },
      { returnDocument: "after", runValidators: true },
    ).select(PROFILE_FIELDS);

    if (!user) {
      return res.status(404).json({ message: "Không tìm thấy tài khoản." });
    }

    return res.status(200).json({ message: "Đã cập nhật hồ sơ.", user });
  } catch (error) {
    console.error("Update profile error:", error.message);
    return res.status(500).json({ message: "Không thể cập nhật hồ sơ." });
  }
};

// Đổi mật khẩu: thu hồi các phiên cũ (tokenVersion) và cấp token mới cho phiên hiện tại.
const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body || {};

    if (
      typeof currentPassword !== "string" ||
      typeof newPassword !== "string" ||
      !currentPassword
    ) {
      return res
        .status(400)
        .json({ message: "Vui lòng nhập mật khẩu hiện tại và mật khẩu mới." });
    }
    if (newPassword.length < 6 || Buffer.byteLength(newPassword, "utf8") > 72) {
      return res.status(400).json({
        message: "Mật khẩu mới cần ít nhất 6 ký tự và tối đa 72 byte.",
      });
    }
    if (newPassword === currentPassword) {
      return res
        .status(400)
        .json({ message: "Mật khẩu mới phải khác mật khẩu hiện tại." });
    }

    const user = await User.findById(req.user.id).select(
      "+password +tokenVersion",
    );
    if (!user) {
      return res.status(404).json({ message: "Không tìm thấy tài khoản." });
    }

    if (!(await bcrypt.compare(currentPassword, user.password))) {
      return res.status(400).json({ message: "Mật khẩu hiện tại không đúng." });
    }

    user.password = await bcrypt.hash(newPassword, 12);
    user.tokenVersion = (user.tokenVersion ?? 0) + 1;
    await user.save();

    return res.status(200).json({
      message: "Đã đổi mật khẩu. Các thiết bị khác sẽ cần đăng nhập lại.",
      token: createAccessToken(user),
    });
  } catch (error) {
    console.error("Change password error:", error.message);
    return res.status(500).json({ message: "Không thể đổi mật khẩu." });
  }
};

module.exports = {
  register,
  login,
  logout,
  getProfile,
  updateProfile,
  changePassword,
};
