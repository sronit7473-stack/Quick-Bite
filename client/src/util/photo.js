// Real food photos without storing any files.
// 1) If the restaurant owner uploaded a picture, that one is always used.
// 2) Otherwise we ask a free photo service (LoremFlickr, real Flickr photos)
//    for a picture that matches the dish. The same dish always gets the same
//    photo because of the "lock" number made from its name.
const hash = (s) => {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 9973;
  return h + 1;
};

const rules = [
  [/momo|dumpling/i, "momo,dumplings"],
  [/pizza/i, "pizza"],
  [/burger/i, "burger"],
  [/biryani/i, "biryani"],
  [/naan|roti|paratha/i, "naan,bread"],
  [/tandoor/i, "tandoori,chicken"],
  [/butter chicken|curry|masala|tarka|dal/i, "curry,indian,food"],
  [/sekuwa|grill|lollipop|drumstick|sausage|choila/i, "grilled,chicken"],
  [/thukpa|soup/i, "noodle,soup"],
  [/chowmein|noodle/i, "noodles"],
  [/fried rice|rice|thali|khana|bhat/i, "rice,meal"],
  [/roll/i, "kathi,roll,wrap"],
  [/sandwich/i, "sandwich"],
  [/fries/i, "french,fries"],
  [/coffee|cappuccino|americano|latte/i, "coffee"],
  [/tea|chiya/i, "tea,cup"],
  [/smoothie|soda|lime|lemon|juice|drink/i, "drink,glass"],
  [/brownie|cake|gulab|dessert|muffin|pastry/i, "dessert,cake"],
  [/egg|toast|breakfast/i, "breakfast,eggs"],
  [/salad|sadeko/i, "salad"],
];

const keywordsFor = (name = "", category = "") => {
  const text = `${name} ${category}`;
  for (const [re, kw] of rules) if (re.test(text)) return kw;
  return `${(category || "food").toLowerCase().split(/\s+/)[0]},food`;
};

const url = (kw, w, h, seed) => `https://loremflickr.com/${w}/${h}/${kw}?lock=${hash(seed)}`;

export const foodPhoto = (food, w = 400, h = 300) =>
  food?.image || url(keywordsFor(food?.name, food?.category), w, h, food?.name || "dish");

export const restaurantPhoto = (r, w = 800, h = 500) =>
  r?.image || url(`restaurant,${(r?.cuisine?.[0] || "food").toLowerCase()}`, w, h, r?.name || "restaurant");

export const cuisinePhoto = (label, size = 120) => url(keywordsFor(label, label), size, size, `cuisine-${label}`);