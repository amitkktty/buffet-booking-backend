import mongoose from "mongoose";

const priceSchema = new mongoose.Schema(
    {
        priceWeekdays: {
            type: String,
            default: ""
        },
        priceWeekend: {
            type: String,
            default: ""
        },
        gst: {
            type: String,
            default: ""
        }  
    },
    { timestamps: true }
);
export default mongoose.model("price", priceSchema);