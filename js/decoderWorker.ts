import * as Common from "./common.ts"

class Decoder extends Common.MessageHandler {

    private DecoderConfig = {
        codec: "avc1.42E01E",
        optimizeForLatency: true,
        HardwareAcceleration: "prefer-hardware",
    };

    private Decoder : VideoDecoder | null = null;
    private Canvas : OffscreenCanvas | null = null;
    private ctx: OffscreenCanvasRenderingContext2D | null = null;
    private waitingForKeyFrame : Boolean = false;

    constructor () {

        super();

        this.SetupMessages()

        self.addEventListener("message", async (event) => {

            this.HandleMessage(event)

        })

    }

    private async SetupMessages() {

        this.OnMessage(async (data) => {

            const infoObj = data.object;
            
            this.Canvas = infoObj.Canvas;
            if (!this.Canvas) return;

            this.ctx = this.Canvas.getContext("2d", { alpha: false, desynchronized: true });
            
            this.DecoderConfig.codec = infoObj.Codec

            const isSupported = await VideoDecoder.isConfigSupported(this.DecoderConfig)
            if (!isSupported.supported) {
                
                self.postMessage({
                    type: "error", 
                    object : {
                        message: "H.264 config unsupported",
                    }
                });

                return;
            }

            this.Decoder = new VideoDecoder({

                output : (frame) => this.DrawImage(frame),
                error : (err) => {

                    this.waitingForKeyFrame = true;
                    self.postMessage({ 
                        type: "error", 
                        object : {
                            message: err.message
                        },
                    })

                }

            })

            this.Decoder.configure(this.DecoderConfig);

        }, "Init")

        this.OnMessage((data) => {
            
            if (this.Decoder && this.Decoder.state === "configured") {
            
                const infoObj = data.object;

                const frameData : Uint8Array = infoObj.frameData
                const isKeyFrame : Boolean = infoObj.IsKeyFrame
                const timestampUs : number = infoObj.timestampUs

                if (this.Decoder.decodeQueueSize > 1) {

                    if (!isKeyFrame) {

                        this.waitingForKeyFrame = true;
                        return;

                    }

                this.waitingForKeyFrame = false;

                } else if (this.waitingForKeyFrame) {
                    
                    if (!isKeyFrame) return;
                    this.waitingForKeyFrame = false;
                
                }

                const videoChunk = new EncodedVideoChunk({
                
                    type: isKeyFrame ? "key" : "delta",
                    timestamp: timestampUs,
                    data : frameData,
                
                });

                this.Decoder.decode(videoChunk);

            }

        }, "Frame")


        
        this.OnMessage((data) => {

            if (this.Decoder && this.Decoder.state !== "closed") {

                this.Decoder.close();

            }

        }, "Close")

    }

    private DrawImage(vFrame : VideoFrame) {

        if (!this.Canvas || !this.ctx) return; // redundant check to prevent impossible error

        // maybe method for this idk
        if ( this.Canvas.width !== vFrame.displayWidth || this.Canvas.height !== vFrame.displayHeight ) {

            this.Canvas.width = vFrame.displayWidth;
            this.Canvas.height = vFrame.displayHeight;

        }

        this.ctx.drawImage(vFrame, 0, 0, this.Canvas.width, this.Canvas.height);
        vFrame.close();

    }

}