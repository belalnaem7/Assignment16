import type { NextFunction, Request, Response } from "express";
import { PostRepo } from "../../DB/repos/post.repo";
import { CommentRepo } from "../../DB/repos/comment.repo";
import { UserRepo } from "../../DB/repos/user.repo";
import { HUserDocument } from "../userModuels/user.types";
import { ApplicationErorr, NotFoundException } from "../../utils/errors/types";
import { successHandler } from "../../utils/security/successHandler";
import { Types } from "mongoose";
import { EMAIL_EVENTS_ENUM, emailEmitter } from "../../utils/email/email.events";
import { tagEmailTemplate } from "../../utils/email/tagEmailTemplate";

export class PostService {
    private postRepo = new PostRepo();
    private commentRepo = new CommentRepo();
    private userRepo = new UserRepo();

    private async sendTagEmails(tagIds: Types.ObjectId[], taggedBy: string, postContent: string, postId: string) {
        if (!tagIds || tagIds.length === 0) return;

        const taggedUsers = await this.userRepo.find({
            filter: { _id: { $in: tagIds } },
            projection: { email: 1, firstName: 1, lastName: 1 },
            options: {}
        });

        for (const user of taggedUsers) {
            const html = tagEmailTemplate({
                taggedBy,
                postContent: postContent.substring(0, 200) + (postContent.length > 200 ? '...' : ''),
                postLink: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/posts/${postId}`
            });

            emailEmitter.publish(EMAIL_EVENTS_ENUM.VERIFY_EMAIL, {
                to: user.email,
                subject: "You've been tagged in a post!",
                html
            });
        }
    }

    createPost = async (req: Request, res: Response, next: NextFunction): Promise<Response> => {
        const user: HUserDocument = res.locals.user;
        const { content, tags } = req.body;
        const images = req.files as Express.Multer.File[];

        const imageUrls = images?.map((file: any) => file.location) || [];

        const tagIds = tags ? (Array.isArray(tags) ? tags : tags.split(',').map((id: string) => id.trim())) : [];

        const post = await this.postRepo.create({
            doc: {
                createdBy: user._id,
                content,
                images: imageUrls,
                tags: tagIds.map((id: string) => new Types.ObjectId(id)),
            }
        });

        const populatedPost = await this.postRepo.findById({
            id: post._id,
            projection: {},
            options: {
                populate: [
                    { path: 'createdBy', select: '-password' },
                    { path: 'likes', select: '-password' },
                    { path: 'tags', select: '-password' }
                ]
            }
        });

        if (tagIds.length > 0) {
            await this.sendTagEmails(
                tagIds.map((id: string) => new Types.ObjectId(id)),
                `${user.firstName} ${user.lastName}`,
                content,
                post._id.toString()
            );
        }

        return successHandler({ res, data: populatedPost });
    }

    getPostById = async (req: Request, res: Response, next: NextFunction): Promise<Response> => {
        const { id } = req.params;
        if (!id) {
            throw new NotFoundException("Post ID is required");
        }
        const user: HUserDocument = res.locals.user;

        const post = await this.postRepo.findById({
            id: id as string,
            projection: {},
            options: {
                populate: [
                    { path: 'createdBy', select: '-password' },
                    { path: 'likes', select: '-password' },
                    { path: 'tags', select: '-password' }
                ]
            }
        });

        if (!post) {
            throw new NotFoundException("Post not found");
        }

        if (post.isFrozen) {
            throw new ApplicationErorr("Post is frozen", 403);
        }

        return successHandler({ res, data: post });
    }

    likePost = async (req: Request, res: Response, next: NextFunction): Promise<Response> => {
        const { id } = req.params;
        if (!id) {
            throw new NotFoundException("Post ID is required");
        }
        const user: HUserDocument = res.locals.user;

        const post = await this.postRepo.findById({ id: id as string });
        if (!post) {
            throw new NotFoundException("Post not found");
        }

        if (post.isFrozen) {
            throw new ApplicationErorr("Post is frozen", 403);
        }

        const isLiked = post.likes.some(likeId => likeId.toString() === user._id.toString());

        if (isLiked) {
            throw new ApplicationErorr("Post already liked", 400);
        }

        await this.postRepo.findOneAndUpdate({
            filter: { _id: id },
            update: { $addToSet: { likes: user._id } },
            options: { new: true }
        });

        const updatedPost = await this.postRepo.findById({
            id: id as string,
            projection: {},
            options: {
                populate: [
                    { path: 'createdBy', select: '-password' },
                    { path: 'likes', select: '-password' },
                    { path: 'tags', select: '-password' }
                ]
            }
        });

        return successHandler({ res, data: updatedPost, message: "Post liked successfully" });
    }

    unlikePost = async (req: Request, res: Response, next: NextFunction): Promise<Response> => {
        const { id } = req.params;
        if (!id) {
            throw new NotFoundException("Post ID is required");
        }
        const user: HUserDocument = res.locals.user;

        const post = await this.postRepo.findById({ id: id as string });
        if (!post) {
            throw new NotFoundException("Post not found");
        }

        if (post.isFrozen) {
            throw new ApplicationErorr("Post is frozen", 403);
        }

        const isLiked = post.likes.some(likeId => likeId.toString() === user._id.toString());

        if (!isLiked) {
            throw new ApplicationErorr("Post not liked", 400);
        }

        await this.postRepo.findOneAndUpdate({
            filter: { _id: id },
            update: { $pull: { likes: user._id } },
            options: { new: true }
        });

        const updatedPost = await this.postRepo.findById({
            id: id as string,
            projection: {},
            options: {
                populate: [
                    { path: 'createdBy', select: '-password' },
                    { path: 'likes', select: '-password' },
                    { path: 'tags', select: '-password' }
                ]
            }
        });

        return successHandler({ res, data: updatedPost, message: "Post unliked successfully" });
    }

    freezePost = async (req: Request, res: Response, next: NextFunction): Promise<Response> => {
        const { id } = req.params;
        if (!id) {
            throw new NotFoundException("Post ID is required");
        }
        const user: HUserDocument = res.locals.user;

        const post = await this.postRepo.findById({ id: id as string });
        if (!post) {
            throw new NotFoundException("Post not found");
        }

        if (post.createdBy.toString() !== user._id.toString()) {
            throw new ApplicationErorr("You can only freeze your own posts", 403);
        }

        await this.postRepo.findOneAndUpdate({
            filter: { _id: id },
            update: { isFrozen: true },
            options: { new: true }
        });

        return successHandler({ res, message: "Post frozen successfully" });
    }

    hardDeletePost = async (req: Request, res: Response, next: NextFunction): Promise<Response> => {
        const { id } = req.params;
        if (!id) {
            throw new NotFoundException("Post ID is required");
        }
        const user: HUserDocument = res.locals.user;

        const post = await this.postRepo.findById({ id: id as string });
        if (!post) {
            throw new NotFoundException("Post not found");
        }

        if (post.createdBy.toString() !== user._id.toString()) {
            throw new ApplicationErorr("You can only delete your own posts", 403);
        }

        await this.postRepo.findByIdAndDelete({ id: id as string });

        await this.commentRepo.find({
            filter: { postId: new Types.ObjectId(id) },
            projection: {},
            options: {}
        }).then(comments => {
            comments.forEach(comment => {
                this.commentRepo.findByIdAndDelete({ id: comment._id });
            });
        });

        return successHandler({ res, message: "Post deleted successfully" });
    }

    updatePost = async (req: Request, res: Response, next: NextFunction): Promise<Response> => {
        const { id } = req.params;
        if (!id) {
            throw new NotFoundException("Post ID is required");
        }
        const { content, tags } = req.body;
        const user: HUserDocument = res.locals.user;
        const images = req.files as Express.Multer.File[];

        const post = await this.postRepo.findById({ id: id as string });
        if (!post) {
            throw new NotFoundException("Post not found");
        }

        if (post.createdBy.toString() !== user._id.toString()) {
            throw new ApplicationErorr("You can only update your own posts", 403);
        }

        if (post.isFrozen) {
            throw new ApplicationErorr("Post is frozen", 403);
        }

        const updateData: any = {};
        if (content) updateData.content = content;
        if (images && images.length > 0) {
            const imageUrls = images.map((file: any) => file.location);
            updateData.images = imageUrls;
        }
        if (tags) {
            const tagIds = Array.isArray(tags) ? tags : tags.split(',').map((id: string) => id.trim());
            updateData.tags = tagIds.map((id: string) => new Types.ObjectId(id));
        }

        await this.postRepo.findOneAndUpdate({
            filter: { _id: id },
            update: updateData,
            options: { new: true }
        });

        const updatedPost = await this.postRepo.findById({
            id: id as string,
            projection: {},
            options: {
                populate: [
                    { path: 'createdBy', select: '-password' },
                    { path: 'likes', select: '-password' },
                    { path: 'tags', select: '-password' }
                ]
            }
        });

        return successHandler({ res, data: updatedPost, message: "Post updated successfully" });
    }
}

