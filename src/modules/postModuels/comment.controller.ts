import { Router } from "express";
import { CommentService } from "./comment.service";
import { auth } from "../../middleware/auth.middleware";

const commentRouter = Router();
const commentService = new CommentService();

commentRouter.post(
    '/',
    auth,
    commentService.createComment
);

commentRouter.get(
    '/:id',
    auth,
    commentService.getCommentById
);

commentRouter.get(
    '/:id/with-replies',
    auth,
    commentService.getCommentWithReply
);

commentRouter.patch(
    '/:id/like',
    auth,
    commentService.likeComment
);

commentRouter.patch(
    '/:id/unlike',
    auth,
    commentService.unlikeComment
);

commentRouter.patch(
    '/:id/freeze',
    auth,
    commentService.freezeComment
);

commentRouter.delete(
    '/:id',
    auth,
    commentService.hardDeleteComment
);

commentRouter.patch(
    '/:id',
    auth,
    commentService.updateComment
);

export default commentRouter;

