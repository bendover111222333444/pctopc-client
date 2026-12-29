
import * as Common from "./common.ts";

interface User { username : string }
interface Message { message : string, username : string, userId : number, timestamp : number}
interface RTCRoomData { pConn: RTCPeerConnection; users: Map<number, User>; }
interface ChatRoomData { users: Map<number, User>; messages: Map<number, Message>};

abstract class Socket extends Common.MessageHandler {

    protected webSocket : WebSocket;
    protected sessionId : string | null = null;
    protected userId : number | null = null;
    protected username : string | null = null;

    protected socketRoute : string;
    protected messageRoute : string;

    constructor(socketRoute : string, messageRoute: string) {

        super();

        this.enableRouteCheck = true;

        this.socketRoute = socketRoute
        this.messageRoute = messageRoute

        this.webSocket = new WebSocket(

            `${Common.Config.SignalingServer}/${this.socketRoute}`

        );

        // runs the message receiver and actor

        this.SetupMessages()

        this.webSocket.addEventListener("message", (event) => {

            this.HandleMessage(event)

        });

    }

    private SetupMessages() : void {

        // ping loop

        if (Common.Config.IsPing === true) {

            setInterval(() => this.Ping, Common.Config.PingTimeMs)

        }

        // setup various messages

        // {
        //   "route": "global",
        //   "type": "error",
        //   "object": {
        //     "type": "...",
        //     "reason": "..."
        //   }
        // }

        this.OnMessage((data) => {

            const infoObj = data.object

            console.error(`Websockets failed for ${infoObj.type} for reason ${infoObj.reason}`)

        }, "error", Common.Config.DefaultMessageRoute)

        // {
        //     "route": "global",
        //     "type": "authResponse",
        //     "object": {
        //         "token": "string",
        //         "userId": "number",
        //         "username": "string"
        //     }
        // }

        this.OnMessage((data) => {

            const infoObj = data.object

            this.sessionId = infoObj.token
            this.userId = infoObj.userId
            this.username = infoObj.username

        }, "authResponse", Common.Config.DefaultMessageRoute)

    }

    public async Send(data: any | null, roomId : string | null, type : string, route : string): Promise<void> {

        if (this.webSocket.readyState !== WebSocket.OPEN) {
            
            await new Promise<void>((resolve, reject) => {

                this.webSocket.addEventListener("open", () => resolve(), { once: true });
                this.webSocket.addEventListener("error", (error) => reject(error), { once: true });
            
            });

        }
        
        this.webSocket.send(JSON.stringify({
            route,
            type,
            ...(roomId !== null && { roomId }),
            ...(data !== null && { object: data }),
        }));

    }

    private Ping() : void {

        // example structure

        //{
        //   "route": "global",
        //   "type": "ping"
        //}

        this.Send(null, null, "ping", Common.Config.DefaultMessageRoute)

    }

    public Close(): void {

        this.webSocket.close();

    }

    public Register(username: string, password: string): void {

        this.Send({

            type: "register",
            username,
            password

        } "register", Common.Config.DefaultMessageRoute);

    }

    public Login(username: string, password: string): void {

        this.Send({

            type: "login",
            username,
            password

        }, "login", Common.Config.DefaultMessageRoute);

    }

}

export class ChatSocket extends Socket {

    private chatRooms = new Map<string, ChatRoomData>();

    constructor() {

        super("chat", "chat");
        this.SetupMessagesOther()

    }

    private SetupMessagesOther() {

        // this just dont make sense
        // remove joining make type say "Room at end"
        // make another join history one
        // ALSO FOR ALL OF THEM MOVE ROOMID OUT OF OBJECT

        // example structure

        // {
        //     "route": "chat" | "rtc",
        //     "type": "joinUser" | "leaveUser",
        //     "roomId": "string",
        //     "object": {
        //         "username": "string",
        //         "userId": "number"
        //     }
        // }

        this.OnMessage((data) => {

            const infoObj = data.object

            let room = this.chatRooms.get(data.roomId);
            if (!room) { 
                
                this.chatRooms.set(data.roomId, { users : new Map<number, User>(), messages : new Map<number, Message>()}); 
                room = this.chatRooms.get(data.roomId)
            
            }

            // just stupid why typescript
            if (!room) return;

            const user : User = { username : infoObj.username }
            room.users.set(infoObj.userId, user)
        
        }, "joinUser", this.messageRoute)

        this.OnMessage((data) => {

            const infoObj = data.object

            let room = this.chatRooms.get(data.roomId);
            if (!room) return;

            if(infoObj.userId !== this.userId) {

                room.users.delete(infoObj.userId)

            } else {

                this.chatRooms.delete(data.roomId)

            }
        
        }, "leaveUser", this.messageRoute)

        // example structure

        // {
        //     "route": "chat",
        //     "type": "messageChat",
        //     "roomId": "string",
        //     "object": {
        //         "id": "number",
        //         "message": "string",
        //         "username": "string",
        //         "userId": "number",
        //         "timestamp": "number"
        //     }
        // }

        this.OnMessage((data) => {

            const infoObj = data.object;

            let room = this.chatRooms.get(data.roomId);
            if (!room) { 
                
                this.chatRooms.set(data.roomId, { users : new Map<number, User>(), messages : new Map<number, Message>()}); 
                room = this.chatRooms.get(data.roomId)
            
            }

            // just stupid why typescript
            if (!room) return;
            
            const { id, ...message } = infoObj;
            const newMessage : Message = message;

            room.messages.set(id, newMessage);
        
        }, "messageChat", this.messageRoute);

        // example structure

        // {
        //     "route": "chat",
        //     "type": "messagesChat",
        //     "roomId": "string",
        //     "object": [
        //         {
        //             "id": "number",
        //             "message": "string",
        //             "username": "string",
        //             "userId": "number",
        //             "timestamp": "number"
        //         }
        //     ]
        // }

        this.OnMessage((data) => {

            const infoObj = data.object;

            let room = this.chatRooms.get(data.roomId);
            if (!room) { 
                
                this.chatRooms.set(data.roomId, { users : new Map<number, User>(), messages : new Map<number, Message>()}); 
                room = this.chatRooms.get(data.roomId)
            
            }

            // just stupid why typescript
            if (!room) return;

            for (const message of infoObj) {
                
                const { id, ...message } = infoObj;
                const newMessage : Message = message;

                room.messages.set(message.id, newMessage);
            
            }
                                
        }, "messageChats", this.messageRoute);

        // {
        //     "route": "chat",
        //     "type": "deleteMessageChat",
        //     "roomId": "string",
        //     "object": {
        //         "id": "number",
        //         "userId": "number"
        //     }
        // }
        
        this.OnMessage((data) => {

            const infoObj = data.object;

            let room = this.chatRooms.get(data.roomId);
            if (!room) { 
                
                this.chatRooms.set(data.roomId, { users : new Map<number, User>(), messages : new Map<number, Message>()}); 
                room = this.chatRooms.get(data.roomId)
            
            }

            // just stupid why typescript
            if (!room) return;

            room.messages.delete(infoObj.id)
                                
        }, "messageChats", this.messageRoute);

    }

    public JoinChat(roomId: string): void {

        // example structure

        // {
        //     "route": "chat",
        //     "type": "joinChat",
        //     "object": {
        //         "sessionId": "...",
        //         "roomId": "..."
        //     }
        // }

        this.Send({

            sessionId : this.sessionId,
            roomId : roomId,

        }, "joinChat", this.messageRoute);

    }

    public LeaveChat(roomId: string): void {

        // example structure

        // {
        //     "route": "chat",
        //     "type": "leaveChat",
        //     "object": {
        //         "sessionId": "...",
        //         "roomId": "..."
        //     }
        // }


        this.Send({

            sessionId : this.sessionId,
            roomId : roomId,

        }, "leaveChat", this.messageRoute);
    }

    // {
    //     "route": "chat",
    //     "type": "deleteMessageChat",
    //     "roomId": "string (1-100 chars)",
    //     "object": {
    //         "sessionId": "string",
    //         "id": "number"
    //     }
    // }

    public SendMessage(roomId: string, message: string): void {

        this.Send({

            sessionId : this.sessionId,
            roomId : roomId,
            message : message,

        }, "messageChat", this.messageRoute);

    }

    public DeleteMessage(roomId )

}

export class RTCSocket extends Socket {

    public RTCRooms : RTCRoomData[] = []

    constructor() {

        super("rtc", "rtc");
        this.SetupMessagesOther()

    }

    private SetupMessagesOther() {

        // example structure

        // {
        //   "type": "RTCObject",
        //   "object": {
        //     "roomId": "...",
        //     "rtcType": "...",
        //     "rtcObj": { ... },
        //     "username": "...",
        //     "userId": 1
        //   }
        // }

        this.OnMessage((data) => {

            const infoObj = data.object

            const roomId = infoObj.roomId;

        }, "RTCObject", )

    }


    public JoinRoom(roomId: string, wantsHost: boolean): void {

        this.RTCRooms.find((RTCRoomData) => RTCRoomData.roomId === roomId)

        this.Send({

            type: "joinRTC",
            sessionId : this.sessionId,
            roomId : roomId,
            wantsHost : wantsHost,

        });
        
    }

    public LeaveRoom(roomId: string): void {

        this.Send({

            type: "leaveRTC",
            sessionId : this.sessionId,
            roomId : roomId,

        });

    }

    public SendRTC(roomId: string, rtcType: "offer" | "answer" | "ice-candidate" | "configuration", rtcObj: any): void {

        this.Send({

            type: "messageRTC",
            sessionId : this.sessionId,
            roomId : roomId,
            rtcType : rtcType,
            rtcObj : rtcObj,
            
        });
        
    }
}
