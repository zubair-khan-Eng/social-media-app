import mongoose, { type InferSchemaType, Schema } from "mongoose";

const conversationSchema = new Schema(
  {
    participants: [
      {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true,
      },
    ],
    lastMessageAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

conversationSchema.index({ participants: 1 });
conversationSchema.index({ lastMessageAt: -1 });

/** Ensure two participants and uniqueness via sorted pair hash in app logic + query */
conversationSchema.pre("validate", function (next) {
  if (this.participants?.length !== 2) {
    next(new Error("Conversation must have exactly two participants"));
  } else {
    next();
  }
});

export type ConversationDocument = InferSchemaType<typeof conversationSchema> & {
  _id: mongoose.Types.ObjectId;
};
export const Conversation = mongoose.model("Conversation", conversationSchema);
