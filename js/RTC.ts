import * as Common from "./common.ts" 

export class RTCRoom {

    private RTCConnection: RTCPeerConnection;
    public RTCRoomId: String =;

    constructor() {
    
        this.RTCConnection = this.CreateConnection()
        this.RTCRoomId = 

    }

    private CreateConnection() : RTCPeerConnection {

        this.RTCConnection = new RTCPeerConnection(Common.Utils.CredConfig)

        serverSocket = new WebSocket(`wss://${signalingWorker}?room=${roomId}`);
        
        await new Promise(resolve => serverSocket.onopen = resolve);

        pConn.onicecandidate = iceCandidate => {

            if (iceCandidate.candidate) {
                
                serverSocket.send(JSON.stringify({type: "ICE", actualData: iceCandidate.candidate}));

            }

        };

    }

        serverSocket.onerror = (err) => errorEle.value += `WS Error: ${JSON.stringify(err)}\n`

        pConn.ontrack = evt => {

            if (evt.track.kind === 'audio') {

                audioEle = new Audio()
                audioEle.srcObject = new MediaStream([evt.track])
                audioEle.volume = screenVolume
                audioEle.play()

            }

        }

        pConn.ondatachannel = event => {
            
           if (event.channel.label === 'video') {

            videoChannel = event.channel
            videoChannel.binaryType = 'arraybuffer'

            lastFrameTime = Date.now()
            restartDecoder();

            videoChannel.onmessage = msg => {

                if (msg.data instanceof ArrayBuffer) {
                    
                    if (!pendingHeader) {

                        if (msg.data.byteLength !== 13) {

                            return

                        }

                        const view = new DataView(msg.data)
                        const totalSize = view.getUint32(9)
                        
                        if (totalSize === 0 || totalSize > maxHeaderSize) {

                            return

                        }

                        pendingHeader = {

                            isKey: view.getUint8(0) === 1,
                            timestamp: frameCount++ * (1_000_000 / 60),
                            totalSize

                        }

                        frameBuffer = new Uint8Array(totalSize)
                        frameOffset = 0
                    
                    } else {
                        
                        const chunk = new Uint8Array(msg.data)
                        
                        if (frameOffset + chunk.byteLength > frameBuffer.byteLength) {
                            
                            pendingHeader = null
                            frameBuffer = null
                            frameOffset = 0
                            return
                        
                        }
                        
                        frameBuffer.set(chunk, frameOffset)
                        frameOffset += chunk.byteLength
                        
                        if (frameOffset === pendingHeader.totalSize) {

                            if (!pendingHeader.isKey && !gotKeyframe) {

                                pendingHeader = null; frameBuffer = null; frameOffset = 0; return

                            }

                            if (decoder.decodeQueueSize > maxDecodeQueue && !pendingHeader.isKey) {

                                pendingHeader = null; frameBuffer = null; frameOffset = 0; return

                            }
                            
                            if (pendingHeader.isKey) gotKeyframe = true
                            
                            try {
                            
                                decoder.decode(new EncodedVideoChunk({
                            
                                    type: pendingHeader.isKey ? 'key' : 'delta',
                                    timestamp: pendingHeader.timestamp,
                                    data: frameBuffer
                            
                                }))
                            
                            } catch(err) {
                            
                                errorEle.value += err + '\n'
                            
                            }
                            
                            pendingHeader = null
                            frameBuffer = null
                            frameOffset = 0
                        
                        }
                    
                    }
                
                }
            
            }

        } else if (event.channel.label === 'input') {

                inputChannel = event.channel;
                
                inputChannel.onmessage = msg => {
                    
                    const data = JSON.parse(msg.data);

                    if (data.type == "screen-size") {
                        
                        screenSizeX = data.width;
                        screenSizeY = data.height;
                        
                        videoAspect = screenSizeX / screenSizeY

                    } else {

                        errorEle.value += "Wrong data type\n";

                    }

                }

            }

        }

        serverSocket.onmessage = async msg => {
            
            const data = JSON.parse(msg.data);

            if (data.type && data.actualData) {

                if ( data.type == "offer") {

                    await pConn.setRemoteDescription(data.actualData);

                    remoteDescSet = true;

                    for (const cand of iceCandidateQueue) {

                        try { await pConn.addIceCandidate(cand) } catch(err) {}

                    }

                    iceCandidateQueue = [];

                    const answer = await pConn.createAnswer();
                    await pConn.setLocalDescription(answer);

                    await new Promise(resolve => {

                        if (pConn.iceGatheringState === 'complete') return resolve()

                        pConn.onicegatheringstatechange = () => {

                            if (pConn.iceGatheringState === 'complete') resolve()

                        }

                        setTimeout(resolve, 2000)

                    })


                    serverSocket.send(JSON.stringify({type: "answer", actualData: answer}));

                } else if (data.type == "ICE") {

                    if (remoteDescSet) {

                        try { await pConn.addIceCandidate(data.actualData) } catch(err) {}

                    } else {

                        iceCandidateQueue.push(data.actualData)

                    }
                
                }

            } else {

                errorEle.value += "Wrong data types and actual data\n";

            }

        };

        healthInterval = setInterval(() => {

            if (decoder && decoder.state === 'closed') {

                errorEle.value += 'Decoder died, restarting...\n'
                restartDecoder()

            }

            if (decoder && decoder.state === 'configured') {

                const stalledMs = Date.now() - lastFrameTime

                if (stalledMs > stalledInterval) {
                    errorEle.value += `Decoder stalled (${stalledMs}ms), restarting...\n`
                    restartDecoder()
                    lastFrameTime = Date.now()
                }

            }

        }, stalledInterval)

        serverSocket.onclose = async(err) => {
            
            errorEle.value += `WS Closed: ${err.code} ${err.reason}\n`
            await stopCapture();

        }

    } catch (err) {

        errorEle.value += err + "\n";
    
    }

}

}