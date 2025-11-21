import { HydratedDocument, model, Schema, Types } from "mongoose";

export interface IMessage {
    createdBy:Types.ObjectId,
    content:string,
    createdAt:Date,
    updatedAt:Date,
} 

const messageSchema = new Schema<IMessage> ( {
    createdBy:{
        type:Schema.Types.ObjectId,
        required:true,
        ref:"users",
    },
    content:{
        type:String,
        required:true,
    }
},{
    timestamps:true, 
})


export interface IChat {
    // 1 v 1 
    participants:Types.ObjectId[],
    messages:IMessage[],

    // 1 v m 
    group?:string,
    groupImage?:string,
    roomId?:string,
    createdBy:Types.ObjectId,
    createdAt:Date,
    updatedAt:Date,
    
}

const chatSchema = new Schema<IChat> ( {
    participants:{
        type:[Schema.Types.ObjectId],
        required:true,
        ref:"users",
    },
    messages:{
        type:[messageSchema],
        required:true,
    },
    group:{
        type:String,
    },
    groupImage:{
        type:String,
    },  
    roomId:{
        type:String,
       
    },         
    createdBy:{
        type:Schema.Types.ObjectId,
        required:true,
        ref:"users",
    },


},{    timestamps:true,
} )
export type HChatDocument = HydratedDocument<IChat>
export const ChatModel = model<IChat>("chat",chatSchema);