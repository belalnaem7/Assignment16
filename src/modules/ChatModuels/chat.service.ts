import { UserModel } from './../../DB/models/user.model';
import { HChatDocument } from "../../DB/models/chat.model";
import { ChatRepo } from "../../DB/repos/chat.repo";
import{Response , Request} from "express"
import { UserRepo } from "../../DB/repos/user.repo";
import { NotFoundException } from "../../utils/errors/types";
import { successHandler } from "../../utils/security/successHandler";
import { HUserDocument } from "../userModuels/user.types";
import { Types } from "mongoose";
import { nanoid } from "nanoid";





export class ChatService{
    // privet 
    private readonly chatModel = new ChatRepo();
    private readonly userModel = new UserRepo();


    getChat = async(req:Request , res:Response)=>{
    
        const authUser:HUserDocument =res.locals.user
        const { id } = req.params as { id:string};
        const friend = await this.userModel.findById({id})
        if(!friend){
            throw new NotFoundException('friend not found')
        }

        let chat = await this.chatModel.findOne({
            filter:{
                group:{
                    $exists:false
                },
                participants:{
                    $all:[authUser._id,friend._id]
                }
            },
            options:{
                populate:[{
                    path:"participants",
                    select:"firstName lastName profileImage"
                }]
            },
            
        })
        if(!chat){
            chat = await this.chatModel.create({
                doc:{
                    participants:[authUser._id,friend._id],
                    createdBy:authUser._id,
                    messages:[],
                }
            })
            chat = await chat.populate('participatnts')  
        }
    
   
        
        return successHandler({res, data:chat})
    }

    createGroup = async(req:Request , res:Response)=>{
        const { group, participants }:{
            group:string,
            participants:Types.ObjectId[]
        } = req.body
        const user = res.locals.user as HUserDocument
        const dbParticipants = await this.userModel.find({
            filter:{
                _id:{
                    $in:participants
                }
            }
        })
        if(participants.length != dbParticipants.length){
            throw new NotFoundException('some participants not found')
        }
        const roomId = nanoid(15)
        const newGroup = await this.chatModel.create({
            doc:{
                participants:[...participants,user._id],
                group,
                createdBy:user._id,
                roomId
            }
        })
        return successHandler({ res , data: newGroup})
    }

    getGroupChat = async(req:Request,res:Response )=>{
        const  { groupId } = req.params as { groupId:string}
        const user = res.locals.user as HUserDocument
        const chat = await this.chatModel.findOne({
            filter:{
                group:{
                    $exists:true,

                },
                _id:groupId,
                participants:{
                    $in:user._id,
                }
            },
            options:{
                populate:[{
                    path:'messages.createdBy'
                }]
            }
        })
        return successHandler({
            res,
            data:{
                chat
            }
        })

    }



}