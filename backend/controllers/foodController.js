const foods = require("../data/foods.json");

exports.getFoods = (req, res) => {
  const { search = "", category = "", maxPrice } = req.query;
  let list = foods;

  if (search) {
    const q = search.toLowerCase();
    list = list.filter(f =>
      f.name.toLowerCase().includes(q) ||
      f.tags.join(" ").toLowerCase().includes(q)
    );
  }

  if (category && category !== "All") {
    list = list.filter(f => f.category.toLowerCase() === category.toLowerCase());
  }

  if (maxPrice) {
    const p = Number(maxPrice);
    if (!Number.isNaN(p)) list = list.filter(f => f.price <= p);
  }

  res.json(list);
};
