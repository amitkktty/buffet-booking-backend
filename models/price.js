import mongoose from "mongoose";

const priceSchema = new mongoose.Schema(
    {
        priceWeekdays: {
            type: Number,
            default: 399
        },
        priceWeekend: {
            type: Number,
            default: 399
        },
        kids: {
            type: Number,
            default: 299
        },
        gst: {
            type: Number,
            default: 5
        }  
    },
    { timestamps: true }
);
export default mongoose.model("price", priceSchema);