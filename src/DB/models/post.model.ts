import { HydratedDocument, model, Schema, Types } from "mongoose";

export interface IPost {
    createdBy: Types.ObjectId;
    content: string;
    images?: string[];
    likes: Types.ObjectId[];
    isFrozen: boolean;
    tags?: Types.ObjectId[];
    createdAt: Date;
    updatedAt: Date;
}

const postSchema = new Schema<IPost>({
    createdBy: {
        type: Schema.Types.ObjectId,
        required: true,
        ref: "users",
    },
    content: {
        type: String,
        required: true,
    },
    images: {
        type: [String],
        default: [],
    },
    likes: {
        type: [Schema.Types.ObjectId],
        default: [],
        ref: "users",
    },
    isFrozen: {
        type: Boolean,
        default: false,
    },
    tags: {
        type: [Schema.Types.ObjectId],
        default: [],
        ref: "users",
    },
}, {
    timestamps: true,
});

export type HPostDocument = HydratedDocument<IPost>;
export const PostModel = model<IPost>("post", postSchema);

