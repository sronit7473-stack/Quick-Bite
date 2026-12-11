import "dotenv/config";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import User from "../models/User.js";
import Restaurant from "../models/Restaurant.js";
import Food from "../models/Food.js";

const places = [
  { name: "Foodshala Restaurant", kind: "restaurant", cuisine: ["Nepali", "Japanese", "Grill"], address: "Itahari, Koshi Province", lat: 26.6639155, lng: 87.2761384 },
  { name: "Table On Tales", kind: "restaurant", cuisine: ["Continental", "Nepali", "Lounge"], address: "Aitabare Path, Itahari", lat: 26.6669174, lng: 87.2720349 },
  { name: "Munch Food Service", kind: "restaurant", cuisine: ["Momo", "Pizza", "Burgers"], address: "Itahari, Koshi Province", lat: 26.6976711, lng: 87.2751514 },
  { name: "Mandala Cafe and The Beer Point", kind: "restaurant", cuisine: ["Cafe", "Nepali", "Snacks"], address: "Bargachhi-2, Itahari", lat: 26.6943704, lng: 87.2763025 },
  { name: "Kaka Vatij Restro & Bar", kind: "restaurant", cuisine: ["Nepali", "Sekuwa", "Momo"], address: "Shanti Chowk, Itahari-01", lat: 26.6853959, lng: 87.2730257 },
  { name: "Bahattar Cafe (Cafe 72)", kind: "cafe", cuisine: ["Coffee", "Momo", "Pizza"], address: "Itahari, Koshi Province", lat: 26.681538, lng: 87.2720174 },
  { name: "Monk and Punk Chyafe", kind: "cafe", cuisine: ["Coffee", "Tea", "Bakery"], address: "Itahari, Koshi Province", lat: 26.6640776, lng: 87.2760014 },
  { name: "Azure Cafe", kind: "cafe", cuisine: ["Coffee", "Pasta", "Pizza"], address: "NH08, Itahari", lat: 26.6665076, lng: 87.274555 },
  { name: "Dubo Cafe & Restro", kind: "cafe", cuisine: ["Cafe", "Snacks", "Desserts"], address: "Mahendra Highway, Itahari", lat: 26.6661646, lng: 87.2625827 },
  { name: "Royal Resort, Itahari", kind: "hotel", cuisine: ["Thakali", "Nepali", "Indian"], address: "Dharan Line, Itahari", lat: 26.6834687, lng: 87.2739003 },
  { name: "Ramada by Wyndham Itahari", kind: "hotel", cuisine: ["Continental", "Indian", "Buffet"], address: "Pashupati Marga, Itahari", lat: 26.6589355, lng: 87.2721723 },
  { name: "Hotel Intourist Palace", kind: "hotel", cuisine: ["Nepali", "Indian", "Chinese"], address: "Lotus Galli, Itahari", lat: 26.6635523, lng: 87.2763358 },
  { name: "Soaltee Westend Itahari", kind: "hotel", cuisine: ["Continental", "Nepali", "Bar"], address: "NH08, Itahari", lat: 26.6830475, lng: 87.2731048 },
];

// [name, price (Rs.), category, isVeg, description]
const menus = {
  restaurant: [
    ["Chicken Momo (Steam)", 220, "Momo", false, "Juicy steamed chicken dumplings with tomato achar"],
    ["Veg Momo (Fried)", 180, "Momo", true, "Crispy fried vegetable dumplings"],
    ["Chicken Chilli", 380, "Starters", false, "Wok-tossed chicken with peppers and onion"],
    ["Paneer Chilli", 350, "Starters", true, "Cottage cheese in a spicy Indo-Chinese sauce"],
    ["Dal Bhat Set", 320, "Mains", false, "Rice, dal, curry, pickle and papad"],
    ["Chicken Biryani", 420, "Mains", false, "Fragrant basmati rice with spiced chicken"],
    ["Veg Fried Rice", 250, "Mains", true, "Wok fried rice with seasonal vegetables"],
    ["Masala Lemon Soda", 110, "Drinks", true, "Fresh and fizzy"],
  ],
  cafe: [
    ["Cappuccino", 200, "Coffee", true, "Creamy espresso with steamed milk"],
    ["Iced Americano", 190, "Coffee", true, "Double shot over ice"],
    ["Masala Tea", 90, "Tea", true, "Strong milk tea with spices"],
    ["Margherita Pizza", 450, "Food", true, "Tomato, mozzarella and basil"],
    ["Chicken Sandwich", 280, "Food", false, "Grilled chicken, lettuce and cheese"],
    ["Veg Pasta", 330, "Food", true, "Creamy white sauce pasta"],
    ["Banana Muffin", 120, "Bakery", true, "Baked fresh every morning"],
    ["Blueberry Smoothie", 240, "Drinks", true, "Blueberries, yogurt and honey"],
  ],
  hotel: [
    ["Thakali Set (Veg)", 550, "Mains", true, "Traditional set with dal, rice, saag and gundruk"],
    ["Thakali Set (Chicken)", 650, "Mains", false, "Traditional set with chicken curry"],
    ["Butter Chicken", 520, "Mains", false, "Creamy tomato gravy with tender chicken"],
    ["Paneer Butter Masala", 480, "Mains", true, "Soft paneer in rich tomato gravy"],
    ["Garlic Naan", 90, "Breads", true, "Tandoor baked"],
    ["Club Sandwich", 420, "Snacks", false, "Triple decker with fries"],
    ["Gulab Jamun", 150, "Desserts", true, "Warm milk dumplings in syrup"],
    ["Fresh Lime Soda", 130, "Drinks", true, "Sweet or salted"],
  ],
};

const run = async () => {
  const { MONGO_URI, DEMO_PASSWORD = "Demo@1234" } = process.env;
  if (!MONGO_URI) {
    console.error(" Set MONGO_URI in server/.env first");
    process.exit(1);
  }

  await mongoose.connect(MONGO_URI);
  const hash = await bcrypt.hash(DEMO_PASSWORD, 10);
  let created = 0;

  for (const p of places) {
    if (await Restaurant.findOne({ name: p.name })) {
      console.log(`↷ skipped (exists): ${p.name}`);
      continue;
    }

    const slug = p.name.toLowerCase().replace(/[^a-z0-9]+/g, "").slice(0, 20);
    const email = `${slug}@quickbite.demo`;

    const owner =
      (await User.findOne({ email })) ||
      (await User.create({
        name: `${p.name} (owner)`,
        email,
        password: hash,
        phone: "9800000000",
        role: "restaurant",
      }));

    const restaurant = await Restaurant.create({
      owner: owner._id,
      name: p.name,
      description: `${p.kind === "hotel" ? "Hotel restaurant" : p.kind === "cafe" ? "Cafe" : "Restaurant"} in Itahari. Sample menu for demo.`,
      address: p.address,
      location: { lat: p.lat, lng: p.lng },
      cuisine: p.cuisine,
      isOpen: true,
      isApproved: true,
    });

    await Food.insertMany(
      menus[p.kind].map(([name, price, category, isVeg, description]) => ({
        restaurant: restaurant._id,
        name,
        price,
        category,
        isVeg,
        description,
      }))
    );

    created += 1;
    console.log(` ${p.name}  (login: ${email})`);
  }

  console.log(`\nDone. ${created} restaurants added. Owner password: ${DEMO_PASSWORD}`);
  await mongoose.disconnect();
};

run().catch((err) => {
  console.error(" Seed failed:", err.message);
  process.exit(1);
});