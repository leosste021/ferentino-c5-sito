import AVFoundation
for p in CommandLine.arguments.dropFirst() {
  let a = AVURLAsset(url: URL(fileURLWithPath: p))
  let d = CMTimeGetSeconds(a.duration)
  if let t = a.tracks(withMediaType: .video).first {
    let s = t.naturalSize.applying(t.preferredTransform)
    print(String(format: "%@ | %.0fx%.0f | %.1fs | %.0f fps | %.1f Mbps", (p as NSString).lastPathComponent, abs(s.width), abs(s.height), d, t.nominalFrameRate, t.estimatedDataRate/1e6))
  }
}
