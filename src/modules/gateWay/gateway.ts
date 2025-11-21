import { Server as HttpServer } from"node:http" 
import {Server , Socket} from "socket.io"
import { deccodeToken } from "../../middleware/auth.middleware"
import { HydratedDocument } from "mongoose"
import { IUser } from "../userModuels/user.types"
import { ChatGateway } from "../ChatModuels/chat.gateway"
import { log } from "node:console"
export interface AuthSocket extends Socket{
    user?:HydratedDocument<IUser>
}

export const connectedSockets = new Map<string , string[]>()

export const initialize = (httpServer:HttpServer)=>{
    const chatGateway = new ChatGateway()
    const io = new Server(httpServer,{
        cors:{
            origin:"*"
        }
        
    });
    io.use(async(socket:AuthSocket,next:any)=>{
        try {
            const user = await deccodeToken({authorization:socket.handshake.auth.authorization as string})
            // console.log(user);
            socket.user = user
            
            next()
            
        } catch (error) {
            next(new Error("unauthorization"))
        }
    })


    const connect = (socket:AuthSocket)=>{
        const currentSockets = connectedSockets.get(socket.user?._id.toString() as string) || []
        currentSockets.push(socket.id)
        connectedSockets.set(socket.user?._id.toString() as string, currentSockets)
        // console.log({ connectedSockets });

    }
    const disconnect = (socket:AuthSocket)=>{
        socket.on('disconnect',()=>{

            let currentSockets = connectedSockets.get(socket.user?._id.toString() as string) || []
            currentSockets = currentSockets?.filter(id=>{
                return id != socket.id
            }) 
            connectedSockets.set(socket.user?._id.toString() as string, currentSockets)
            // console.log({ connectedSockets });
        })
    }

    io.on('connect',(socket:AuthSocket) => {
        // console.log(socket.user);
        chatGateway.register(socket)
        connect(socket)
        disconnect(socket)
    })
}