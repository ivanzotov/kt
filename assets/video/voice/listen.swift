// Writes down what a recording says, with the time of every word. Works offline (macOS 26 or newer).
// listen a.wav b.wav  →  one JSON line per file: {"file": "a.wav", "words": [{"w": "Hello", "s": 0.1, "e": 0.4}]}
import AVFoundation
import Foundation
import Speech

struct Word: Codable { let w: String; let s: Double; let e: Double }
struct Heard: Codable { let file: String; let words: [Word] }

@main struct Listen {
    static func main() async throws {
        let locale = Locale(identifier: "en_US")
        let probe = SpeechTranscriber(locale: locale, preset: .transcription)
        if let request = try await AssetInventory.assetInstallationRequest(supporting: [probe]) {
            try await request.downloadAndInstall()
        }
        for path in CommandLine.arguments.dropFirst() {
            let transcriber = SpeechTranscriber(
                locale: locale, transcriptionOptions: [], reportingOptions: [], attributeOptions: [.audioTimeRange])
            let analyzer = SpeechAnalyzer(modules: [transcriber])
            async let words: [Word] = {
                var out: [Word] = []
                for try await result in transcriber.results {
                    for run in result.text.runs {
                        guard let range = run.audioTimeRange else { continue }
                        let text = String(result.text[run.range].characters).trimmingCharacters(in: .whitespaces)
                        if !text.isEmpty { out.append(Word(w: text, s: range.start.seconds, e: range.end.seconds)) }
                    }
                }
                return out
            }()
            let file = try AVAudioFile(forReading: URL(fileURLWithPath: path))
            if let end = try await analyzer.analyzeSequence(from: file) {
                try await analyzer.finalizeAndFinish(through: end)
            }
            let line = try JSONEncoder().encode(Heard(file: path, words: try await words))
            print(String(decoding: line, as: UTF8.self))
        }
    }
}
