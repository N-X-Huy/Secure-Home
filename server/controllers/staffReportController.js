const Order = require("../models/order");
const Product = require("../models/product");

const vietnamOffset = 7 * 3600000;
const day = 86400000;

function badDate() {
  throw Object.assign(new Error("Khoảng ngày không hợp lệ."), { status: 400 });
}

function parseDay(value) {
  if (value === undefined || value === "") return null;
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) badDate();
  const date = new Date(value + "T00:00:00+07:00");
  if (!Number.isFinite(date.getTime()) || new Date(date.getTime() + vietnamOffset).toISOString().slice(0, 10) !== value) badDate();
  return date;
}

function rangeOf(query) {
  const begin = parseDay(query.from);
  const last = parseDay(query.to);
  if (begin && last && begin > last) badDate();
  const end = last && new Date(last.getTime() + day);
  const filter = { ...(begin && { $gte: begin }), ...(end && { $lt: end }) };
  const includes = (value) => {
    if (!value) return false;
    const timestamp = new Date(value).getTime();
    return Number.isFinite(timestamp) && (!begin || timestamp >= +begin) && (!end || timestamp < +end);
  };
  return { filter, includes, limited: Boolean(begin || end) };
}

async function summarizeOrders(range) {
  const orders = { total: 0, value: 0, statuses: {} };
  const cod = { expected: 0, toCollect: 0, collected: 0, reconciled: 0, unreconciled: 0, difference: 0 };
  const movement = { sales: 0, returns: 0 };
  const filter = range.limited ? { $or: [
    { createdAt: range.filter },
    { "operation.history": { $elemMatch: { type: "order", to: { $in: ["CANCELLED", "RETURNED"] }, at: range.filter } } },
  ] } : {};
  const cursor = Order.find(filter).select("status total createdAt items.quantity +operation").lean().cursor();
  for await (const order of cursor) {
    const operation = order.operation;
    if (range.includes(order.createdAt)) {
      orders.total++;
      orders.value += order.total;
      orders.statuses[order.status] = (orders.statuses[order.status] || 0) + 1;
      movement.sales += order.items.reduce((sum, line) => sum + line.quantity, 0);

      const receipt = operation?.cod;
      const state = receipt?.state;
      const amount = receipt?.amount ?? 0;
      const closed = ["CANCELLED", "RETURNED"].includes(order.status);
      const recorded = ["COLLECTED", "RECONCILED", "REVIEW"].includes(state);
      if (state !== "NOT_DUE" && (!closed || recorded)) cod.expected += order.total;
      if (!closed && (!state || state === "UNPAID")) cod.toCollect += order.total;
      if (recorded) {
        cod.collected += amount;
        cod.difference += Math.abs(order.total - amount);
        if (state === "RECONCILED") cod.reconciled += amount;
        else cod.unreconciled += amount;
      }
    }
    const returned = operation?.history?.find((event) => event.type === "order" &&
      ["CANCELLED", "RETURNED"].includes(event.to));
    if (returned && range.includes(returned.at)) {
      movement.returns += (operation.inspection || []).reduce((sum, line) => sum + (line.sellable || 0), 0);
    }
  }
  return { orders, cod, movement };
}

async function summarizeInventory(range) {
  const inventory = { total: 0, active: 0, available: 0, low: 0, out: 0, attention: [], movement: { increase: 0, decrease: 0 } };
  const cursor = Product.find({}).select("name sku stock lowStockThreshold isActive +inventoryRequests")
    .sort({ stock: 1, name: 1 }).lean().cursor();
  for await (const item of cursor) {
    inventory.total++;
    if (item.isActive) {
      inventory.active++;
      const threshold = item.lowStockThreshold ?? 5;
      if (item.stock <= 0) inventory.out++;
      else if (item.stock <= threshold) inventory.low++;
      else inventory.available++;
      if (item.stock <= threshold && inventory.attention.length < 20) {
        inventory.attention.push({ _id: item._id, name: item.name, sku: item.sku, stock: item.stock, threshold });
      }
    }
    for (const entry of item.inventoryRequests || []) {
      if (entry.status !== "approved" || !range.includes(entry.decidedAt)) continue;
      if (entry.delta > 0) inventory.movement.increase += entry.delta;
      else inventory.movement.decrease -= entry.delta;
    }
  }
  return inventory;
}

async function getReport(req, res) {
  const range = rangeOf(req.query);
  const [{ orders, cod, movement }, inventory] = await Promise.all([summarizeOrders(range), summarizeInventory(range)]);
  res.json({ orders, cod, inventory: { ...inventory, movement: { ...inventory.movement, ...movement } } });
}

module.exports = { getReport };
