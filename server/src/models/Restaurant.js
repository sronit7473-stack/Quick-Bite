import mongoose from "mongoose";

const restaurantSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    name: { type: String, required: [true, "Restaurant name is required"], trim: true },
    description: { type: String, trim: true, default: "" },
    image: { type: String, default: "" },
    address: { type: String, required: [true, "Address is required"] },
    location: {
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
    },
    cuisine: { type: [String], default: [] },
    isOpen: { type: Boolean, default: true },
    isApproved: { type: Boolean, default: false },
    rating: { type: Number, default: 0, min: 0, max: 5 },
    numReviews: { type: Number, default: 0 },
  },
  { timestamps: true }
);

const Restaurant = mongoose.model("Restaurant", restaurantSchema);

export default Restaurant;
