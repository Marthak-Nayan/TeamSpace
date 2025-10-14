// Project/models/Messages.js
import mongoose from "mongoose";
const { Schema, model, models } = mongoose;

const messageSchema = new Schema({
  organizationId: {
    type: Schema.Types.ObjectId,
    ref: "Organization",
    required: true
  },
  userid: {
    type: String,
    required: true
  },
  username: {
    type: String,
    required: true
  },
  message: {
    type: String,
    required: true
  },
  timestamp: {
    type: Date,
    default: Date.now
  },
  msgtype:{
    type: String,
    required:true
  }
}, { _id: true });

export default mongoose.models.Message || mongoose.model("Message", messageSchema);
