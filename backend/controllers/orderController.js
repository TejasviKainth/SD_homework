let orders = [];

exports.placeOrder = (req, res) => {
  const { items, customer } = req.body;
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ success: false, message: "No items in order" });
  }
  if (!customer?.name) {
    return res.status(400).json({ success: false, message: "Customer name required" });
  }

  const order = {
    id: orders.length + 1,
    items,
    customer,
    status: "placed",
    createdAt: new Date().toISOString(),
  };

  orders.push(order);
  res.status(201).json({ success: true, orderId: order.id });
};

exports.getOrders = (req, res) => {
  res.json(orders);
};
