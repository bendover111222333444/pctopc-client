import * as Common from "./common.ts"

class Decoder {

    constructor () {

        self.addEventListener("message", async (event) => {

        })

        

    }



}

// let decoder = null;
// let canvas = null;
// let ctx = null;
// let waitingForKeyFrame = false;

// self.onmessage = async (event) => {
//   const msg = event.data;

//   if (msg.type === "init") {
//     canvas = msg.canvas;
//     // desynchronized: true allows lower-latency compositor paths where supported
//     ctx = canvas.getContext("2d", { alpha: false, desynchronized: true });

//     const config = {
//       codec: msg.codec || "avc1.42E01E",
//       optimizeForLatency: true,
//       hardwareAcceleration: "prefer-hardware",
//     };

//     const support = await VideoDecoder.isConfigSupported(config);
//     if (!support.supported) {
//       self.postMessage({ type: "error", message: "H.264 config unsupported" });
//       return;
//     }

//     decoder = new VideoDecoder({
//       output: (frame) => {
//         if (
//           canvas.width !== frame.displayWidth ||
//           canvas.height !== frame.displayHeight
//         ) {
//           canvas.width = frame.displayWidth;
//           canvas.height = frame.displayHeight;
//         }

//         // Immediate draw avoids up to one vsync wait (at risk of tearing)
//         ctx.drawImage(frame, 0, 0, canvas.width, canvas.height);
//         frame.close();
//       },
//       error: (err) => {
//         waitingForKeyFrame = true;
//         self.postMessage({ type: "error", message: err.message });
//       },
//     });

//     decoder.configure(config);
//     return;
//   }

//   if (msg.type === "frame" && decoder && decoder.state === "configured") {
//     const { data, isKey, timestampUs } = msg;

//     // If the decoder queue is backing up, drop non-key frames and resync on next keyframe
//     if (decoder.decodeQueueSize > 1) {
//       if (!isKey) {
//         waitingForKeyFrame = true;
//         return;
//       }
//       waitingForKeyFrame = false;
//     } else if (waitingForKeyFrame) {
//       if (!isKey) return;
//       waitingForKeyFrame = false;
//     }

//     const chunk = new EncodedVideoChunk({
//       type: isKey ? "key" : "delta",
//       timestamp: timestampUs,
//       data,
//     });

//     decoder.decode(chunk);
//     return;
//   }

//   if (msg.type === "close") {
//     if (decoder && decoder.state !== "closed") {
//       decoder.close();
//     }
//   }
};