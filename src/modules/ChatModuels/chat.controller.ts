import { Router } from "express";
import { ChatService } from "./chat.service";
import { auth } from "../../middleware/auth.middleware";

const chatRouter = Router({
    mergeParams:true
});

const chatService = new ChatService();


chatRouter.get(
    '/',
    auth,
    chatService.getChat 
)

chatRouter.post('/create-group',auth,chatService.createGroup)

chatRouter.get(
    '/get-group-chat/:groupId',
    auth,
    chatService.getGroupChat
)




export default chatRouter;