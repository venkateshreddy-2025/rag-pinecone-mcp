// Draws the app icon: lines of text, with the matching one highlighted.
// Usage: icon <folder.iconset>
import AppKit

func draw(_ pixels: Int) -> Data {
    let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: pixels, pixelsHigh: pixels, bitsPerSample: 8, samplesPerPixel: 4,
                               hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
    NSGraphicsContext.saveGraphicsState()
    NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: rep)
    let scale = CGFloat(pixels) / 1024
    func box(_ x: CGFloat, _ y: CGFloat, _ w: CGFloat, _ h: CGFloat, _ radius: CGFloat, _ color: NSColor) {
        color.setFill()
        NSBezierPath(roundedRect: NSRect(x: x * scale, y: y * scale, width: w * scale, height: h * scale),
                     xRadius: radius * scale, yRadius: radius * scale).fill()
    }
    let pine = NSColor(red: 0.043, green: 0.42, blue: 0.31, alpha: 1)
    let pale = NSColor(white: 1, alpha: 0.55)
    let sun = NSColor(red: 1, green: 0.83, blue: 0.36, alpha: 1)
    box(100, 100, 824, 824, 186, pine)
    box(250, 676, 524, 68, 34, pale)
    box(250, 556, 420, 68, 34, pale)
    box(206, 392, 612, 112, 56, sun)
    box(250, 280, 470, 68, 34, pale)
    NSGraphicsContext.restoreGraphicsState()
    return rep.representation(using: .png, properties: [:])!
}

let folder = URL(fileURLWithPath: CommandLine.arguments[1])
for size in [16, 32, 128, 256, 512] {
    try draw(size).write(to: folder.appendingPathComponent("icon_\(size)x\(size).png"))
    try draw(size * 2).write(to: folder.appendingPathComponent("icon_\(size)x\(size)@2x.png"))
}
