const mongoose = require("mongoose");
const Cart = require("../models/cart");
const Product = require("../models/product");

const populateCart = (cart) =>
  cart.populate({
    path: "items.product",
    select: "name sku price salePrice images stock isActive",
  });

const getCart = async (req, res) => {
  try {
    let cart = await Cart.findOne({ user: req.user.id });
    if (!cart) return res.json({ cart: { items: [] } });
    await populateCart(cart);
    return res.json({ cart });
  } catch (error) {
    console.error("Get cart error:", error.message);
    return res.status(500).json({ message: "Không thể tải giỏ hàng." });
  }
};

const addToCart = async (req, res) => {
  try {
    const { productId, quantity = 1 } = req.body;
    const amount = Number(quantity);
    if (
      !mongoose.Types.ObjectId.isValid(productId) ||
      !Number.isInteger(amount) ||
      amount < 1
    ) {
      return res
        .status(400)
        .json({ message: "Sản phẩm hoặc số lượng không hợp lệ." });
    }

    const product = await Product.findOne({ _id: productId, isActive: true });
    if (!product)
      return res
        .status(404)
        .json({ message: "Sản phẩm không tồn tại hoặc đã ngừng kinh doanh." });

    let cart = await Cart.findOne({ user: req.user.id });
    if (!cart) cart = new Cart({ user: req.user.id, items: [] });

    const existing = cart.items.find(
      (item) => item.product.toString() === productId,
    );
    const nextQuantity = (existing?.quantity || 0) + amount;
    if (nextQuantity > product.stock) {
      return res
        .status(400)
        .json({ message: `Chỉ còn ${product.stock} sản phẩm trong kho.` });
    }
    if (existing) {
      existing.quantity = nextQuantity;
      existing._id = new mongoose.Types.ObjectId();
    }
    else cart.items.push({ product: productId, quantity: amount });

    await cart.save();
    await populateCart(cart);
    return res
      .status(200)
      .json({ message: "Đã thêm sản phẩm vào giỏ hàng.", cart });
  } catch (error) {
    console.error("Add to cart error:", error.message);
    return res
      .status(500)
      .json({ message: "Không thể thêm sản phẩm vào giỏ hàng." });
  }
};

const updateCartItem = async (req, res) => {
  try {
    const quantity = Number(req.body.quantity);
    if (!Number.isInteger(quantity) || quantity < 1) {
      return res
        .status(400)
        .json({ message: "Số lượng phải là số nguyên lớn hơn 0." });
    }
    const cart = await Cart.findOne({ user: req.user.id });
    if (!cart)
      return res.status(404).json({ message: "Không tìm thấy giỏ hàng." });
    const item = cart.items.id(req.params.itemId);
    if (!item)
      return res
        .status(404)
        .json({ message: "Không tìm thấy sản phẩm trong giỏ." });

    const product = await Product.findById(item.product);
    if (!product || !product.isActive)
      return res.status(400).json({ message: "Sản phẩm hiện không khả dụng." });
    if (quantity > product.stock)
      return res
        .status(400)
        .json({ message: `Chỉ còn ${product.stock} sản phẩm trong kho.` });

    if (item.quantity !== quantity) {
      item.quantity = quantity;
      item._id = new mongoose.Types.ObjectId();
    }
    await cart.save();
    await populateCart(cart);
    return res.json({ message: "Đã cập nhật giỏ hàng.", cart });
  } catch (error) {
    console.error("Update cart error:", error.message);
    return res.status(500).json({ message: "Không thể cập nhật giỏ hàng." });
  }
};

const removeCartItem = async (req, res) => {
  try {
    const cart = await Cart.findOne({ user: req.user.id });
    if (!cart)
      return res.status(404).json({ message: "Không tìm thấy giỏ hàng." });
    const item = cart.items.id(req.params.itemId);
    if (!item)
      return res
        .status(404)
        .json({ message: "Không tìm thấy sản phẩm trong giỏ." });
    item.deleteOne();
    await cart.save();
    await populateCart(cart);
    return res.json({ message: "Đã xóa sản phẩm khỏi giỏ hàng.", cart });
  } catch (error) {
    console.error("Remove cart item error:", error.message);
    return res.status(500).json({ message: "Không thể xóa sản phẩm." });
  }
};

const clearCart = async (req, res) => {
  try {
    const cart = await Cart.findOneAndUpdate(
      { user: req.user.id },
      { $set: { items: [] }, $inc: { __v: 1 } },
      { new: true, upsert: true },
    );
    return res.json({ message: "Đã làm trống giỏ hàng.", cart });
  } catch (error) {
    console.error("Clear cart error:", error.message);
    return res.status(500).json({ message: "Không thể làm trống giỏ hàng." });
  }
};

module.exports = {
  getCart,
  addToCart,
  updateCartItem,
  removeCartItem,
  clearCart,
};
