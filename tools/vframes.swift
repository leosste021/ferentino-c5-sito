import AVFoundation
import AppKit
let p = CommandLine.arguments[1], out = CommandLine.arguments[2]
let times = CommandLine.arguments[3].split(separator: ",").map { Double($0)! }
let a = AVURLAsset(url: URL(fileURLWithPath: p))
let g = AVAssetImageGenerator(asset: a)
g.appliesPreferredTrackTransform = true
g.maximumSize = CGSize(width: 1280, height: 1280)
g.requestedTimeToleranceBefore = CMTime(seconds: 1, preferredTimescale: 600)
g.requestedTimeToleranceAfter = CMTime(seconds: 1, preferredTimescale: 600)
for t in times {
  if let img = try? g.copyCGImage(at: CMTime(seconds: t, preferredTimescale: 600), actualTime: nil) {
    let rep = NSBitmapImageRep(cgImage: img)
    let data = rep.representation(using: .jpeg, properties: [.compressionFactor: 0.8])!
    try! data.write(to: URL(fileURLWithPath: "\(out)/f_\(String(format: "%05d", Int(t))).jpg"))
  }
}
