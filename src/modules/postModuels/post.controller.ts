import { Router } from "express";
import { PostService } from "./post.service";
import { auth } from "../../middleware/auth.middleware";
import { multerFile } from "../../utils/multer/multer";

const postRouter = Router();
const postService = new PostService();

postRouter.post(
    '/',
    auth,
    multerFile({}).array('images', 10),
    postService.createPost
);

postRouter.get(
    '/:id',
    auth,
    postService.getPostById
);

postRouter.patch(
    '/:id/like',
    auth,
    postService.likePost
);

postRouter.patch(
    '/:id/unlike',
    auth,
    postService.unlikePost
);

postRouter.patch(
    '/:id/freeze',
    auth,
    postService.freezePost
);

postRouter.delete(
    '/:id',
    auth,
    postService.hardDeletePost
);

postRouter.patch(
    '/:id',
    auth,
    multerFile({}).array('images', 10),
    postService.updatePost
);

export default postRouter;

