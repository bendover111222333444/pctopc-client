

export class Config {

    // Server stuff

    public static StunServer : string = "stun:stun.l.google.com:19302"
    public static SignalingServer : string = "signaling.bendover111222333444.great-site.net"; // change this to your own or else it wont work
    
    // Decoder

    public static MaxKeyFrameQueue : number = 1; // max amount of keyframes before skipping

    // Socket

    public static DefaultMessageRoute = "global" // where all non specific messages go

    public static PingTimeMs : number = 15000 // ms
    public static IsPing : boolean = true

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

    protected messageCallbacks: {callback: (data: any) => void; once?: boolean, type : string, route : string | undefined}[] = [];
    protected enableRouteCheck = false;
    protected handle : any;

    protected async HandleMessage(event : any) {

        try {

            const data = JSON.parse(event.data);
            let found = false;

            const indicesToRemove: number[] = [];

            for (let i = 0; i < this.messageCallbacks.length; i++) {
                
                const callObj = this.messageCallbacks[i];

                const routeCheck = !data?.route || !callObj?.route || (data.route === callObj.route);
                if (this.enableRouteCheck && !routeCheck) break;

                if (data.type === callObj.type ) {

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

    public OnMessage(call: (data: any) => void, callOn : string, route? : string): void {

        this.messageCallbacks.push({ callback : call, type : callOn, route : route +});

    }

    public OnceMessage(call: (data: any) => void, callOn: string, route? : string): void {

        this.messageCallbacks.push({ callback: call, once: true , type : callOn, route : route });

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