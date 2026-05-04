import mongoose, { type InferSchemaType, Schema } from "mongoose";

export const notificationTypes = ["like", "comment", "follow", "message"] as const;
export type NotificationType = (typeof notificationTypes)[number];

const notificationSchema = new Schema(
  {
    recipient: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    actor: { type: Schema.Types.ObjectId, ref: "User", required: true },
    type: {
      type: String,
      enum: notificationTypes,
      required: true,
    },
    post: { type: Schema.Types.ObjectId, ref: "Post" },
    read: { type: Boolean, default: false },
  },
  { timestamps: true }
);

notificationSchema.index({ recipient: 1, createdAt: -1 });

export type NotificationDocument = InferSchemaType<typeof notificationSchema> & {
  _id: mongoose.Types.ObjectId;
};
export const Notification = mongoose.model("Notification", notificationSchema);
