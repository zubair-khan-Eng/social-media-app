import mongoose, { type InferSchemaType, Schema } from "mongoose";

const postSchema = new Schema(
  {
    author: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    caption: { type: String, default: "", maxlength: 2000 },
    imageUrl: { type: String, required: true },
    imagePublicId: { type: String, default: "" },
    likes: [{ type: Schema.Types.ObjectId, ref: "User" }],
    commentsCount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

postSchema.index({ createdAt: -1 });
postSchema.index({ caption: "text" }, { name: "caption_text" });

export type PostDocument = InferSchemaType<typeof postSchema> & { _id: mongoose.Types.ObjectId };
export const Post = mongoose.model("Post", postSchema);
