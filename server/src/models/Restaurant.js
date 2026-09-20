import mongoose from "mongoose";

const restaurantSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    name: {
      type: String,
      required: [true, "Restaurant name is required"],
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: "",
    },
    image: {
      type: String, // Cloudinary URL
      default: "",
    },
    address: {
      type: String,
      required: [true, "Address is required"],
    },
    location: {
      // GeoJSON point — used later for map + distance calculation
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
    },
    cuisine: {
      type: [String], // e.g. ["Nepali", "Fast Food"]
      default: [],
    },
    isOpen: {
      type: Boolean,
      default: true,
    },
    isApproved: {
      type: Boolean,
      default: false, // admin approves new restaurants before they go live
    },
    rating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
  },
  { timestamps: true }
);

const Restaurant = mongoose.model("Restaurant", restaurantSchema);

export default Restaurant;