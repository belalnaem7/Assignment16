import { HydratedDocument, model, Schema, Types } from "mongoose";

export interface IComment {
    postId: Types.ObjectId;
    createdBy: Types.ObjectId;
    content: string;
    likes: Types.ObjectId[];
    isFrozen: boolean;
    replies: Types.ObjectId[];
    parentCommentId?: Types.ObjectId;
    createdAt: Date;
    updatedAt: Date;
}

const commentSchema = new Schema<IComment>({
    postId: {
        type: Schema.Types.ObjectId,
        required: true,
        ref: "post",
    },
    createdBy: {
        type: Schema.Types.ObjectId,
        required: true,
        ref: "users",
    },
    content: {
        type: String,
        required: true,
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
    replies: {
        type: [Schema.Types.ObjectId],
        default: [],
        ref: "comment",
    },
    parentCommentId: {
        type: Schema.Types.ObjectId,
        ref: "comment",
    },
}, {
    timestamps: true,
});

export type HCommentDocument = HydratedDocument<IComment>;
export const CommentModel = model<IComment>("comment", commentSchema);

