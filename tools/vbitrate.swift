import AVFoundation
// uso: vbitrate <in> <out.mp4> <bitrate_bps> <fps>
let a = CommandLine.arguments
let asset = AVURLAsset(url: URL(fileURLWithPath: a[1]))
let track = asset.tracks(withMediaType: .video).first!
let size = track.naturalSize
let reader = try! AVAssetReader(asset: asset)
let ro = AVAssetReaderTrackOutput(track: track, outputSettings: [kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_420YpCbCr8BiPlanarVideoRange])
reader.add(ro)
let out = URL(fileURLWithPath: a[2]); try? FileManager.default.removeItem(at: out)
let writer = try! AVAssetWriter(outputURL: out, fileType: .mp4)
writer.shouldOptimizeForNetworkUse = true
let fps = Double(a[4])!
let wi = AVAssetWriterInput(mediaType: .video, outputSettings: [
  AVVideoCodecKey: AVVideoCodecType.h264, AVVideoWidthKey: size.width, AVVideoHeightKey: size.height,
  AVVideoCompressionPropertiesKey: [AVVideoAverageBitRateKey: Int(a[3])!, AVVideoProfileLevelKey: AVVideoProfileLevelH264HighAutoLevel, AVVideoMaxKeyFrameIntervalKey: Int(fps * 2), AVVideoExpectedSourceFrameRateKey: Int(fps)]])
wi.transform = track.preferredTransform
wi.expectsMediaDataInRealTime = false
writer.add(wi)
reader.startReading(); writer.startWriting(); writer.startSession(atSourceTime: .zero)
let step = 1.0 / fps; var next = 0.0
let q = DispatchQueue(label: "w"); let sem = DispatchSemaphore(value: 0)
wi.requestMediaDataWhenReady(on: q) {
  while wi.isReadyForMoreMediaData {
    guard let sb = ro.copyNextSampleBuffer() else { wi.markAsFinished(); writer.finishWriting { sem.signal() }; return }
    let t = CMTimeGetSeconds(CMSampleBufferGetPresentationTimeStamp(sb))
    if t + 0.001 < next { continue } // riduce gli fps
    next += step
    wi.append(sb)
  }
}
sem.wait()
print(writer.status == .completed ? "ok" : "ERR \(String(describing: writer.error))")
