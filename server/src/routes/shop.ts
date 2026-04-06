import { Router } from "express";
import { db } from "../database/Database";

export const shopRouter = Router();

// Catalog ảo trên server (phải đồng bộ nội dung với client hoặc thay thế bằng CSDL thật)
const SHOP_CATALOG = [
  // Tab: do_cu
  { id:"egg_blackpanther", name:"Trứng Black Panther", price:99, currency:"xu" },
  { id:"egg_kurumi", name:"Trứng Kurumi", price:99, currency:"xu" },
  { id:"egg_naruto", name:"Trứng Naruto", price:99, currency:"xu" },
  // Tab: tank
  { id: "tank_kurumi", name: "Tank Kurumi", price: 3500, currency: "xu" },
  { id: "tank_naruto", name: "Tank Cửu Vĩ Naruto", price: 4500, currency: "xu" },
  { id: "tank_blackpanther", name: "Tank Black Panther", price: 2500, currency: "xu" },

  // Tab: skin
  { id:"skin_firehawk", name:"Skin Rồng Lửa", price:499, currency:"xu" },
  { id:"skin_icewolf", name:"Skin Sói Băng", price:399, currency:"xu" },
  { id:"skin_thunder", name:"Skin Sấm Sét", price:299, currency:"xu" },
  // Tab: nguyen_lieu
  { id:"mat_lua", name:"Mảnh Lửa", price:50, currency:"xu" },
  { id:"mat_bac", name:"Mảnh Bạc", price:80, currency:"xu" },
  { id:"mat_vang", name:"Mảnh Vàng", price:200, currency:"xu" },
];

/**
 * POST /api/shop/buy
 * Mua vật phẩm từ Shop
 */
shopRouter.post("/buy", (req, res) => {
  const { username, itemId, currencyType, quantity } = req.body; // In prototype, trust username for auth

  if (!username || !itemId) {
    return res.status(400).json({ success: false, error: "Missing parameters parameters" });
  }

  const qty = parseInt(quantity) || 1;
  if (qty <= 0) {
    return res.status(400).json({ success: false, error: "Invalid quantity" });
  }

  const user = db.findUserByUsername(username);
  if (!user) {
    return res.status(404).json({ success: false, error: "User not found" });
  }

  const item = SHOP_CATALOG.find(i => i.id === itemId);
  if (!item) {
    return res.status(404).json({ success: false, error: "Item not found in catalog" });
  }

  // Chống người chơi bỏ tiền mua lại tank đã có hoặc khai báo số lượng ảo cho Tank
  if (itemId.startsWith("tank_")) {
    if (user.ownedTanks.includes(itemId)) {
      return res.status(400).json({ success: false, error: "Bạn đã sở hữu Tank này rồi!" });
    }
    if (qty > 1) {
      return res.status(400).json({ success: false, error: "Không thể mua lẻ nhiều Tank cùng lúc!" });
    }
  }

  // Khai báo biến
  let costPerItem = item.price;
  let totalCost = costPerItem * qty;
  let hasEnough = false;
  
  // Xác định thanh toán (trong tương lai sẽ cho phép chọn mua bằng xu khóa hoặc xu thường)
  const paymentMethod = currencyType || item.currency;

  if (paymentMethod === "xu") {
    if (user.coins >= totalCost) {
      user.coins -= totalCost;
      hasEnough = true;
    }
  } else if (paymentMethod === "xu_khoa") {
    // Giá xu khóa thường đắt hơn 1.5 lần
    costPerItem = Math.floor(item.price * 1.5);
    totalCost = costPerItem * qty;
    if (user.diamonds >= totalCost) {
      user.diamonds -= totalCost;
      hasEnough = true;
    }
  } else if (paymentMethod === "bac") {
    // Mua bằng bạc chỉ áp dụng cho một số hình thức đặc biệt, cost multiplier
    costPerItem = item.price * 100;
    totalCost = costPerItem * qty;
    if (user.silver >= totalCost) {
      user.silver -= totalCost;
      hasEnough = true;
    }
  }

  if (!hasEnough) {
    return res.status(400).json({ success: false, error: "Tài khoản không đủ số dư." });
  }

  // Cấp vật phẩm
  if (itemId.startsWith("tank_")) {
    if (!user.ownedTanks.includes(itemId)) {
      user.ownedTanks.push(itemId);
    }
  } else {
    // Vật phẩm thường cho vào inventory
    if (!user.inventory) user.inventory = {};
    if (!user.inventory[itemId]) {
      user.inventory[itemId] = 0;
    }
    user.inventory[itemId] += qty;
  }

  db.save(); // Lưu thay đổi

  return res.json({
    success: true,
    message: `Đã mua thành công ${item.name}!`,
    updatedUser: {
      coins: user.coins,
      silver: user.silver,
      diamonds: user.diamonds,
      inventory: user.inventory,
      ownedTanks: user.ownedTanks
    }
  });
});
