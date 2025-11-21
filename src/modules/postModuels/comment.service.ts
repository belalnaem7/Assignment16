import type { NextFunction, Request, Response } from "express";
import { CommentRepo } from "../../DB/repos/comment.repo";
import { PostRepo } from "../../DB/repos/post.repo";
import { HUserDocument } from "../userModuels/user.types";
import { ApplicationErorr, NotFoundException } from "../../utils/errors/types";
import { successHandler } from "../../utils/security/successHandler";

export class CommentService {
    private commentRepo = new CommentRepo();
    private postRepo = new PostRepo();

    createComment = async (req: Request, res: Response, next: NextFunction): Promise<Response> => {
        const user: HUserDocument = res.locals.user;
        const { postId, content, parentCommentId } = req.body;

        const post = await this.postRepo.findById({ id: postId });
        if (!post) {
            throw new NotFoundException("Post not found");
        }

        if (post.isFrozen) {
            throw new ApplicationErorr("Post is frozen", 403);
        }

        const comment = await this.commentRepo.create({
            doc: {
                postId,
                createdBy: user._id,
                content,
                parentCommentId: parentCommentId || undefined,
            }
        });

        if (parentCommentId) {
            await this.commentRepo.findOneAndUpdate({
                filter: { _id: parentCommentId },
                update: { $addToSet: { replies: comment._id } },
                options: { new: true }
            });
        }

        const populatedComment = await this.commentRepo.findById({
            id: comment._id,
            projection: {},
            options: {
                populate: [
                    { path: 'createdBy', select: '-password' },
                    { path: 'likes', select: '-password' },
                    { path: 'postId', select: '-password' },
                    { path: 'parentCommentId', select: '-password' }
                ]
            }
        });

        return successHandler({ res, data: populatedComment });
    }

    getCommentById = async (req: Request, res: Response, next: NextFunction): Promise<Response> => {
        const { id } = req.params;
        if (!id) {
            throw new NotFoundException("Comment ID is required");
        }

        const comment = await this.commentRepo.findById({
            id: id as string,
            projection: {},
            options: {
                populate: [
                    { path: 'createdBy', select: '-password' },
                    { path: 'likes', select: '-password' },
                    { path: 'postId', select: '-password' },
                    { path: 'parentCommentId', select: '-password' }
                ]
            }
        });

        if (!comment) {
            throw new NotFoundException("Comment not found");
        }

        if (comment.isFrozen) {
            throw new ApplicationErorr("Comment is frozen", 403);
        }

        return successHandler({ res, data: comment });
    }

    getCommentWithReply = async (req: Request, res: Response, next: NextFunction): Promise<Response> => {
        const { id } = req.params;
        if (!id) {
            throw new NotFoundException("Comment ID is required");
        }

        const comment = await this.commentRepo.findById({
            id: id as string,
            projection: {},
            options: {
                populate: [
                    { path: 'createdBy', select: '-password' },
                    { path: 'likes', select: '-password' },
                    { path: 'postId', select: '-password' },
                    {
                        path: 'replies',
                        populate: [
                            { path: 'createdBy', select: '-password' },
                            { path: 'likes', select: '-password' }
                        ]
                    }
                ]
            }
        });

        if (!comment) {
            throw new NotFoundException("Comment not found");
        }

        if (comment.isFrozen) {
            throw new ApplicationErorr("Comment is frozen", 403);
        }

        return successHandler({ res, data: comment });
    }

    likeComment = async (req: Request, res: Response, next: NextFunction): Promise<Response> => {
        const { id } = req.params;
        if (!id) {
            throw new NotFoundException("Comment ID is required");
        }
        const user: HUserDocument = res.locals.user;

        const comment = await this.commentRepo.findById({ id: id as string });
        if (!comment) {
            throw new NotFoundException("Comment not found");
        }

        if (comment.isFrozen) {
            throw new ApplicationErorr("Comment is frozen", 403);
        }

        const isLiked = comment.likes.some(likeId => likeId.toString() === user._id.toString());

        if (isLiked) {
            throw new ApplicationErorr("Comment already liked", 400);
        }

        await this.commentRepo.findOneAndUpdate({
            filter: { _id: id },
            update: { $addToSet: { likes: user._id } },
            options: { new: true }
        });

        const updatedComment = await this.commentRepo.findById({
            id: id as string,
            projection: {},
            options: {
                populate: [
                    { path: 'createdBy', select: '-password' },
                    { path: 'likes', select: '-password' },
                    { path: 'postId', select: '-password' }
                ]
            }
        });

        return successHandler({ res, data: updatedComment, message: "Comment liked successfully" });
    }

    unlikeComment = async (req: Request, res: Response, next: NextFunction): Promise<Response> => {
        const { id } = req.params;
        if (!id) {
            throw new NotFoundException("Comment ID is required");
        }
        const user: HUserDocument = res.locals.user;

        const comment = await this.commentRepo.findById({ id: id as string });
        if (!comment) {
            throw new NotFoundException("Comment not found");
        }

        if (comment.isFrozen) {
            throw new ApplicationErorr("Comment is frozen", 403);
        }

        const isLiked = comment.likes.some(likeId => likeId.toString() === user._id.toString());

        if (!isLiked) {
            throw new ApplicationErorr("Comment not liked", 400);
        }

        await this.commentRepo.findOneAndUpdate({
            filter: { _id: id },
            update: { $pull: { likes: user._id } },
            options: { new: true }
        });

        const updatedComment = await this.commentRepo.findById({
            id: id as string,
            projection: {},
            options: {
                populate: [
                    { path: 'createdBy', select: '-password' },
                    { path: 'likes', select: '-password' },
                    { path: 'postId', select: '-password' }
                ]
            }
        });

        return successHandler({ res, data: updatedComment, message: "Comment unliked successfully" });
    }

    freezeComment = async (req: Request, res: Response, next: NextFunction): Promise<Response> => {
        const { id } = req.params;
        if (!id) {
            throw new NotFoundException("Comment ID is required");
        }
        const user: HUserDocument = res.locals.user;

        const comment = await this.commentRepo.findById({ id: id as string });
        if (!comment) {
            throw new NotFoundException("Comment not found");
        }

        if (comment.createdBy.toString() !== user._id.toString()) {
            throw new ApplicationErorr("You can only freeze your own comments", 403);
        }

        await this.commentRepo.findOneAndUpdate({
            filter: { _id: id },
            update: { isFrozen: true },
            options: { new: true }
        });

        return successHandler({ res, message: "Comment frozen successfully" });
    }

    hardDeleteComment = async (req: Request, res: Response, next: NextFunction): Promise<Response> => {
        const { id } = req.params;
        if (!id) {
            throw new NotFoundException("Comment ID is required");
        }
        const user: HUserDocument = res.locals.user;

        const comment = await this.commentRepo.findById({ id: id as string });
        if (!comment) {
            throw new NotFoundException("Comment not found");
        }

        if (comment.createdBy.toString() !== user._id.toString()) {
            throw new ApplicationErorr("You can only delete your own comments", 403);
        }

        if (comment.parentCommentId) {
            await this.commentRepo.findOneAndUpdate({
                filter: { _id: comment.parentCommentId },
                update: { $pull: { replies: comment._id } },
                options: { new: true }
            });
        }

        if (comment.replies && comment.replies.length > 0) {
            for (const replyId of comment.replies) {
                await this.commentRepo.findByIdAndDelete({ id: replyId.toString() });
            }
        }

        await this.commentRepo.findByIdAndDelete({ id: id as string });

        return successHandler({ res, message: "Comment deleted successfully" });
    }

    updateComment = async (req: Request, res: Response, next: NextFunction): Promise<Response> => {
        const { id } = req.params;
        if (!id) {
            throw new NotFoundException("Comment ID is required");
        }
        const { content } = req.body;
        const user: HUserDocument = res.locals.user;

        const comment = await this.commentRepo.findById({ id: id as string });
        if (!comment) {
            throw new NotFoundException("Comment not found");
        }

        if (comment.createdBy.toString() !== user._id.toString()) {
            throw new ApplicationErorr("You can only update your own comments", 403);
        }

        if (comment.isFrozen) {
            throw new ApplicationErorr("Comment is frozen", 403);
        }

        await this.commentRepo.findOneAndUpdate({
            filter: { _id: id },
            update: { content },
            options: { new: true }
        });

        const updatedComment = await this.commentRepo.findById({
            id: id as string,
            projection: {},
            options: {
                populate: [
                    { path: 'createdBy', select: '-password' },
                    { path: 'likes', select: '-password' },
                    { path: 'postId', select: '-password' }
                ]
            }
        });

        return successHandler({ res, data: updatedComment, message: "Comment updated successfully" });
    }
}

