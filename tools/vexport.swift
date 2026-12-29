import AVFoundation
// uso: vexport <in> <out.mp4> <start> <dur> <preset>
let a = CommandLine.arguments
let src = AVURLAsset(url: URL(fileURLWithPath: a[1]))
let start = Double(a[3])!, dur = Double(a[4])!
let comp = AVMutableComposition()
let vt = src.tracks(withMediaType: .video).first!
let ct = comp.addMutableTrack(withMediaType: .video, preferredTrackID: kCMPersistentTrackID_Invalid)!
let range = CMTimeRange(start: CMTime(seconds: start, preferredTimescale: 600), duration: CMTime(seconds: dur, preferredTimescale: 600))
try! ct.insertTimeRange(range, of: vt, at: .zero)
ct.preferredTransform = vt.preferredTransform
let ex = AVAssetExportSession(asset: comp, presetName: a[5])!
let out = URL(fileURLWithPath: a[2]); try? FileManager.default.removeItem(at: out)
ex.outputURL = out; ex.outputFileType = .mp4; ex.shouldOptimizeForNetworkUse = true
let sem = DispatchSemaphore(value: 0)
ex.exportAsynchronously { sem.signal() }
sem.wait()
print(ex.status == .completed ? "ok \(a[2])" : "ERR \(String(describing: ex.error))")
