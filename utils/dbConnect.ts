import { DB_URI } from "@/config";
import mongoose from "mongoose";

const dbConnect = async () => {
    if (mongoose.connection.readyState >= 1) return;
    await mongoose.connect(DB_URI as string, {
        serverSelectionTimeoutMS: 5000,
    });
};

export default dbConnect;