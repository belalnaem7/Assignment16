import { Model } from "mongoose";
import { DBRepo } from "../models/DBRepo";
import { CommentModel, IComment } from "../models/comment.model";

export class CommentRepo extends DBRepo<IComment> {
    constructor(protected override readonly model: Model<IComment> = CommentModel) {
        super(CommentModel);
    }
}

