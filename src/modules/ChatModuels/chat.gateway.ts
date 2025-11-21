import { ChatEvents } from './chat.socket.events';
import { AuthSocket } from "../gateWay/gateway";




export class ChatGateway {
    private readonly ChatEvents= new ChatEvents()
    register = (socket:AuthSocket)=>{
       this.ChatEvents.sendMessage(socket)
       this.ChatEvents.joinRoom(socket)
       this.ChatEvents.sendGroupMessage(socket)
    }
}