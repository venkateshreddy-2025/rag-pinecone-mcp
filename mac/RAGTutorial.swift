// The RAG Tutorial app: runs setup.sh, shows its progress, opens the browser.
import AppKit
import SwiftUI

let steps = [
    "Download the tutorial from GitHub",
    "Install a private copy of Python",
    "Install the Python packages",
    "Download the embedding model",
    "Start the tutorial",
]

@MainActor
final class Setup: ObservableObject {
    @Published var step = 0
    @Published var detail = ""
    @Published var problem: String?
    @Published var address: URL?

    private var process: Process?
    private var log: FileHandle?
    private var unfinished = Data()
    let logFile = FileManager.default.temporaryDirectory.appendingPathComponent("rag-tutorial.log")
    let folder = URL(fileURLWithPath: ProcessInfo.processInfo.environment["RAG_TUTORIAL_HOME"] ?? NSHomeDirectory() + "/RAG-Tutorial")

    func start() {
        step = 0
        detail = ""
        problem = nil
        address = nil
        FileManager.default.createFile(atPath: logFile.path, contents: nil)
        log = try? FileHandle(forWritingTo: logFile)

        let process = Process()
        process.executableURL = URL(fileURLWithPath: "/bin/bash")
        process.arguments = [Bundle.main.path(forResource: "setup", ofType: "sh")!]
        let pipe = Pipe()
        process.standardOutput = pipe
        process.standardError = pipe

        unfinished = Data()
        pipe.fileHandleForReading.readabilityHandler = { handle in
            let data = handle.availableData
            if data.isEmpty { handle.readabilityHandler = nil; return }
            DispatchQueue.main.async { self.receive(data) }
        }
        process.terminationHandler = { ended in
            DispatchQueue.main.async {
                guard self.process === ended else { return }
                self.address = nil
                if self.problem == nil { self.problem = "The tutorial stopped. Click Try Again to start it." }
            }
        }
        self.process = process
        do { try process.run() } catch { problem = "Setup could not start: \(error.localizedDescription)" }
    }

    /// Output arrives in pieces, so keep the last unfinished line for the next piece.
    private func receive(_ data: Data) {
        unfinished.append(data)
        while let end = unfinished.firstIndex(of: 10) {
            read(String(decoding: unfinished[unfinished.startIndex..<end], as: UTF8.self))
            unfinished = Data(unfinished[unfinished.index(after: end)...])
        }
    }

    private func read(_ line: String) {
        log?.write(Data((line + "\n").utf8))
        if line.hasPrefix("@@STEP ") {
            step = Int(line.dropFirst(7)) ?? step
            detail = ""
        } else if line.hasPrefix("@@FAIL ") {
            problem = String(line.dropFirst(7))
        } else if line.hasPrefix("@@READY ") {
            address = URL(string: String(line.dropFirst(8)))
            openTutorial()
        } else if address == nil {
            detail = line.trimmingCharacters(in: .whitespaces)
        }
    }

    func openTutorial() {
        if let address, ProcessInfo.processInfo.environment["RAG_TUTORIAL_NO_BROWSER"] == nil { NSWorkspace.shared.open(address) }
    }

    func stop() {
        guard let process, process.isRunning else { return }
        self.process = nil
        // First the download or install that setup.sh is running, then setup.sh itself.
        let children = Process()
        children.executableURL = URL(fileURLWithPath: "/usr/bin/pkill")
        children.arguments = ["-TERM", "-P", String(process.processIdentifier)]
        try? children.run()
        children.waitUntilExit()
        process.terminate()
        process.waitUntilExit()
    }
}

struct StepRow: View {
    let title: String
    let state: Int  // -1 waiting, 0 running, 1 done, 2 failed

    var body: some View {
        HStack(spacing: 12) {
            Group {
                switch state {
                case 0: ProgressView().controlSize(.small)
                case 1: Image(systemName: "checkmark.circle.fill").foregroundStyle(.green)
                case 2: Image(systemName: "exclamationmark.circle.fill").foregroundStyle(.red)
                default: Image(systemName: "circle").foregroundStyle(.tertiary)
                }
            }
            .frame(width: 20)
            Text(title).foregroundStyle(state == -1 ? .secondary : .primary)
        }
        .font(.title3)
        .accessibilityElement(children: .combine)
        .accessibilityValue(["waiting", "running", "done", "failed"][state + 1])
    }
}

struct ContentView: View {
    @ObservedObject var setup: Setup

    func state(_ n: Int) -> Int {
        if setup.address != nil || n < setup.step { return 1 }
        if n > setup.step { return -1 }
        return setup.problem == nil ? 0 : 2
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 18) {
            Text(setup.address == nil ? "Setting up your tutorial" : "Your tutorial is running")
                .font(.largeTitle.bold())
            Text(setup.address == nil
                 ? "The first time takes a few minutes. It downloads about 350 MB and uses 1 GB of space. After that it starts in seconds."
                 : "It is open in your browser. Keep this window open while you learn. Closing it stops the tutorial.")
                .foregroundStyle(.secondary)
                .fixedSize(horizontal: false, vertical: true)

            VStack(alignment: .leading, spacing: 12) {
                ForEach(1...steps.count, id: \.self) { StepRow(title: steps[$0 - 1], state: state($0)) }
            }
            .padding(.vertical, 4)

            if let problem = setup.problem {
                Text(problem).foregroundStyle(.red).fixedSize(horizontal: false, vertical: true)
            } else {
                Text(setup.address?.absoluteString ?? setup.detail)
                    .font(.callout.monospaced()).foregroundStyle(.secondary).lineLimit(1).truncationMode(.middle)
                    .textSelection(.enabled)
            }
            Spacer(minLength: 0)

            HStack {
                if FileManager.default.fileExists(atPath: setup.folder.path) {
                    Button("Show Files") { NSWorkspace.shared.open(setup.folder) }
                }
                Spacer()
                if setup.problem != nil {
                    Button("Show Log") { NSWorkspace.shared.open(setup.logFile) }
                    Button("Try Again") { setup.stop(); setup.start() }.keyboardShortcut(.defaultAction)
                } else if setup.address != nil {
                    Button("Open Tutorial") { setup.openTutorial() }.keyboardShortcut(.defaultAction)
                }
            }
            .controlSize(.large)
        }
        .padding(28)
        .frame(width: 520, height: 430)
    }
}

@MainActor
final class AppDelegate: NSObject, NSApplicationDelegate {
    static let setup = Setup()
    func applicationDidFinishLaunching(_ notification: Notification) { Self.setup.start() }
    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { true }
    func applicationWillTerminate(_ notification: Notification) { Self.setup.stop() }
}

@main
struct RAGTutorialApp: App {
    @NSApplicationDelegateAdaptor(AppDelegate.self) var delegate

    var body: some Scene {
        Window("RAG Tutorial", id: "main") { ContentView(setup: AppDelegate.setup) }
            .windowResizability(.contentSize)
    }
}
