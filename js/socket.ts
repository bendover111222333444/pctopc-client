
import * as Common from "./common.ts";

interface User { username : string, userId : number }
interface Message { message : string, username : string, userId : number, timestamp : number}
interface RTCRoomData { roomId : string, pConn : RTCPeerConnection, users : User[] }
interface MessageRoomData { roomId : string, users : User[], messages : Message[] } 

abstract class Socket extends Common.MessageHandler {

    protected webSocket : WebSocket;
    protected sessionId : string | null;

    constructor(type: string) {
        
        super();

        this.webSocket = new WebSocket(

            `${Common.Config.SignalingServer}/${type}`

        );

        this.sessionId = null

        // runs the message receiver and actor

        this.SetupMessages()

        this.webSocket.addEventListener("message", (event) => {

            this.HandleMessage(event)

        });

    }

    private SetupMessages() {

        // setup various messages

        // {
        //     "type": "Error",
        //     "object": {
        //         "forType": "login",
        //         "reason": "bad username or password"
        //     }
        // }

        this.OnMessage((data) => {

            const infoObj = data.object

            console.error(`Websockets failed for ${infoObj.forType} for reason ${infoObj.reason}`)

        }, "Error")

        // {
        //   "type": "Auth",
        //   "object": {
        //     "forType": "register",
        //     "token": "session id here"
        //   }
        // }

        this.OnMessage((data) => {

            const infoObj = data.object

            if (infoObj.forType == "register") {

                const token = infoObj.token
                this.sessionId = token

            }

        }, "Auth")

        // {
        //   "type": "Auth",
        //   "object": {
        //     "forType": "login",
        //     "token": "session id here"
        //   }
        // }

        this.OnMessage((data) => {

            const infoObj = data.object

            if (infoObj.forType == "login") {

                const token = infoObj.token
                this.sessionId = token

            }

        }, "Auth")

    }

    public async Send(data: any): Promise<void> {

        if (this.webSocket.readyState !== WebSocket.OPEN) {
            
            await new Promise<void>((resolve, reject) => {

                this.webSocket.addEventListener("open", () => resolve(), { once: true });
                this.webSocket.addEventListener("error", (error) => reject(error), { once: true });
            
            });

        }
        
        this.webSocket.send(JSON.stringify(data));

    }

    public Close(): void {

        this.webSocket.close();

    }

    public Register(username: string, password: string): void {

        this.Send({

            type: "register",
            username,
            password

        });

    }

    public Login(username: string, password: string): void {

        this.Send({

            type: "login",
            username,
            password

        });

    }
}

export class ChatSocket extends Socket {

    constructor() {

        super("chat");
        this.SetupMessagesOther()

    }

    private SetupMessagesOther() {

        // example structure

        // {
        //     "type": "JoinLeaveMsg",
        //     "object": {
        //         "roomId": "room-name",
        //         "username": "username", // remove on server pointless
        //         "userId": 1, // remove on server pointless
        //         "joining": true
        //     }
        // }

        this.OnMessage((data) => {

            const infoObj = data.object

            const roomId = infoObj.roomId;
            const joining = infoObj.roomId;
            if (joining === true) {

            }


        }, "JoinLeaveMsg")

    }

    public JoinRoom(roomId: string): void {

        this.Send({

            type: "joinChat",
            sessionId : this.sessionId,
            roomId : roomId,

        });

    }

    public LeaveRoom(roomId: string): void {

        this.Send({

            type: "leaveChat",
            sessionId : this.sessionId,
            roomId : roomId,

        });

    }

    public SendMessage(roomId: string, message: string): void {

        this.Send({

            type: "messageChat",
            sessionId : this.sessionId,
            roomId : roomId,
            message : message,

        });

    }

}

export class RTCSocket extends Socket {

    public RTCRooms : RTCRoomData[] = []

    constructor() {

        super("rtc");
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

        }, "RTCObject")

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
