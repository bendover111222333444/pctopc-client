

export class Config {

    // Server stuff

    public static StunServer = "stun:stun.l.google.com:19302"
    public static SignalingServer = "signaling.bendover111222333444.great-site.net"; // change this to your own or else it wont work
    
    // Decoder

    public static MaxKeyFrameQueue = 1; // max amount of keyframes before skipping

}

export class Globals {

    public static SendButton = document.getElementById("sendBtn") as HTMLButtonElement;
    public static CloseButton = document.getElementById("closeBtn") as HTMLButtonElement;
    public static TxtInput = document.getElementById("textInput") as HTMLInputElement;
    public static VideoEle = document.getElementById("videoPlayer") as HTMLCanvasElement;
    public static SetScaleEle = document.getElementById("setScaleBtn") as HTMLButtonElement;
    public static PointerBtn = document.getElementById("pointerBtn") as HTMLButtonElement;
    public static FullScreenBtn = document.getElementById("fullScreenBtn") as HTMLButtonElement;
    public static PointScreenBtn = document.getElementById("pointScreenBtn") as HTMLButtonElement;
    public static VolumeLabel = document.getElementById("volumeLabel") as HTMLLabelElement;
    public static VolumeSlider = document.getElementById("volumeSlider") as HTMLInputElement;
    public static FpsCounterLabel = document.getElementById("fpsCounterLabel") as HTMLLabelElement;

    constructor() {

        Globals.VideoEle.transferControlToOffscreen();

    }

}

export class MessageHandler {

    protected messageCallbacks: { type: string; callback: (data: any) => void; once?: boolean; }[] = [];
    protected handle : any;

    protected async HandleMessage(event : any) {

        try {

            const data = JSON.parse(event.data);
            let found = false;

            const indicesToRemove: number[] = [];

            for (let i = 0; i < this.messageCallbacks.length; i++) {
                
                const callObj = this.messageCallbacks[i];

                if (data.type === callObj.type) {

                    found = true;
                    callObj.callback(data);

                    if (callObj.once) {

                        indicesToRemove.push(i);

                    }
                    
                    break; 

                }

            }

            for (let i = indicesToRemove.length - 1; i >= 0; i--) {

                this.messageCallbacks.splice(indicesToRemove[i], 1);

            }

            if (!found) {

                console.error(`Message listener did not have valid callback type: ${data.type}`);

            }

        } catch (error) {

            console.error("Invalid WebSocket message: ", error);

        }

    }

    public OnOpen(callback: () => void): void {

        this.handle.addEventListener("open", callback);

    }

    public OnClose(callback: () => void): void {

        this.handle.addEventListener("close", callback);

    }

    public OnMessage(call: (data: any) => void, callOn : string): void {

        this.messageCallbacks.push({type : callOn, callback : call});

    }

    public OnceMessage(call: (data: any) => void, callOn: string): void {

        this.messageCallbacks.push({ type: callOn, callback: call, once: true });

    }

}

export class Utils {

    public RTCCreds = this.GenerateCreds();

    public static CredConfig = {

        iceServers: [

            { urls: Config.StunServer },
        
        ]

    }

    public GenerateCreds() {

        return fetch(`https://${Config.SignalingServer}/turn-creds`)
            
        .then(response => response.json()) 
        .then(creds => ({
        
        iceServers: [
    
            { urls: Config.StunServer },
    
                {
    
                    urls: creds.urls,
                    username: creds.username,
                    credential: creds.credential
    
                }
    
            ]
    
        }))
    
    }

}


export class ErrorBox {

    constructor(public element: HTMLTextAreaElement, public clearMS: number) {

        element.value = "";
        setInterval(() => { this.element.value = ""; }, clearMS);

    }

    public Clear() {

        this.element.value = "";

    }

    public Write(type: string, reason : string) {

        this.element.value += `${type}: ${reason}\n`;

    }

}