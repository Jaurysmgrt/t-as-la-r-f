import { describe, expect, it } from "vitest";
import { detectProvider } from "../src/server/embeds";

describe("liens de plateformes", () => {
  it.each([
    ["https://www.youtube.com/watch?v=dQw4w9WgXcQ", "youtube", "dQw4w9WgXcQ"],
    ["https://youtu.be/dQw4w9WgXcQ?t=3", "youtube", "dQw4w9WgXcQ"],
    ["https://www.youtube.com/shorts/abcdefghijk", "youtube", "abcdefghijk"],
    ["https://giphy.com/gifs/this-is-fine-QMHoU66sBXqqLqYvGO", "giphy", "QMHoU66sBXqqLqYvGO"],
    ["https://tenor.com/view/this-is-fine-dog-fire-gif-14615212", "tenor", "14615212"],
    ["https://www.tiktok.com/@someone/video/7234567890123456789", "tiktok", "7234567890123456789"],
    ["https://commons.wikimedia.org/wiki/File:Example.jpg", "wikimedia", "File:Example.jpg"],
    ["https://vimeo.com/76979871", "vimeo", "76979871"],
  ])("%s", (url, provider, id) => {
    expect(detectProvider(url)).toEqual({ provider, id });
  });
  it("refuse les autres sites", () => {
    expect(detectProvider("https://exemple.com/x.jpg")).toBeNull();
    expect(detectProvider("pas une url")).toBeNull();
  });
});

import { parseFfmpegInfo } from "../src/server/media/tools";
describe("lecture des infos ffmpeg", () => {
  it("dimensions et durée", () => {
    const out = `  Duration: 00:01:03.69, start: 0.000000, bitrate: 82 kb/s
  Stream #0:0[0x1](und): Video: h264 (High) (avc1 / 0x31637661), yuv420p(progressive), 320x240 [SAR 1:1 DAR 4:3], 25 fps`;
    expect(parseFfmpegInfo(out)).toEqual({ width: 320, height: 240, durationMs: 63690 });
  });
  it("fichier sans vidéo", () => expect(parseFfmpegInfo("Stream #0:0: Audio: aac")).toBeNull());
});
