import mongoose, { type InferSchemaType, Schema } from "mongoose";

const followSchema = new Schema(
  {
    follower: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    following: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  },
  { timestamps: true }
);

followSchema.index({ follower: 1, following: 1 }, { unique: true });

export type FollowDocument = InferSchemaType<typeof followSchema> & { _id: mongoose.Types.ObjectId };
export const Follow = mongoose.model("Follow", followSchema);
