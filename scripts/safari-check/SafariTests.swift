import UIKit
import XCTest

/// Uses the site in Safari with a finger: the math keypad, Apple's own keyboard and back, Safari's bars coming and going, the
/// device turned. run.py has opened a problem; the names are the ones a screen reader gets. Pictures go to the folder in
/// CHECK_PICTURES, lines with "CHECK" into the log.
@MainActor
final class SafariTests: XCTestCase {

    private struct Trouble: Error, CustomStringConvertible {
        let description: String
        init(_ description: String) { self.description = description }
    }

    private var safari: XCUIApplication!
    private let folder = ProcessInfo.processInfo.environment["CHECK_PICTURES"] ?? NSTemporaryDirectory()
    private var page: XCUIElement { safari.webViews.firstMatch }
    private var box: XCUIElement { page.textFields["Next line"].firstMatch }

    func testWithAFinger() {
        continueAfterFailure = true
        safari = XCUIApplication(bundleIdentifier: "com.apple.mobilesafari")
        XCUIDevice.shared.orientation = .portrait
        safari.activate()

        step("the problem is open") {
            // A new Safari may have something to say first.
            if !box.waitForExistence(timeout: 25) {
                for name in ["Continue", "Not Now", "Done", "Close"] where safari.buttons[name].firstMatch.exists { safari.buttons[name].firstMatch.tap() }
            }
            try see(box, "the box for the next line", 20)
            pause(2)
            picture("01-open")
        }

        step("the math keypad") {
            box.tap()
            try see(button("abc keyboard"), "the math keypad")
            pause(0.8)
            if safari.keyboards.count > 0 { throw Trouble("Apple's keyboard is there, too") }
            for key in ["5", "e to a power", "2", "x", "right", "equals", "3", "0"] { button(key).tap() }
            try wrote("5e^(2x)=30")
            picture("02-keypad")
            button("Check this line").tap()
            skipTheReason()
            pause(1.5)
            picture("03-kept")
        }

        step("Apple's keyboard") {
            if !button("abc keyboard").exists { box.tap() }
            try see(button("abc keyboard"), "the math keypad")
            button("abc keyboard").tap()
            try see(safari.keyboards.firstMatch, "Apple's keyboard")
            pause(1)
            // Shown once on a new device: how to write by sliding over the letters.
            let intro = safari.buttons["Continue"].firstMatch
            if intro.exists { intro.tap(); pause(1) }
            pause(2)
            picture("04-abc")
            if !box.isHittable { throw Trouble("Apple's keyboard covers the box") }
            box.typeText("e^(2x) = 6")
            try wrote("e^(2x)=6")
            box.typeText("\n")
            skipTheReason()
            pause(2)
            picture("05-abc-kept")
        }

        step("the math keypad again") {
            try see(button("show math keypad"), "the key 123")
            button("show math keypad").tap()
            pause(2)
            if safari.keyboards.count > 0 { throw Trouble("Apple's keyboard stays after 123") }
            picture("06-keypad-again")
            button("hide keypad").tap()
            pause(1.5)
            picture("07-no-keys")
        }

        step("Safari's bars go and come") {
            page.swipeUp(velocity: .slow)
            pause(1.5)
            picture("08-further-down")
            page.swipeDown(velocity: .slow)
            pause(1.5)
            picture("09-back-up")
            box.tap()
            try see(button("abc keyboard"), "the math keypad")
            pause(1)
            picture("10-keypad")
        }

        step("on its side") {
            XCUIDevice.shared.orientation = .landscapeLeft
            pause(2.5)
            try see(button("abc keyboard"), "the math keypad after the turn")
            picture("11-side")
            button("abc keyboard").tap()
            try see(safari.keyboards.firstMatch, "Apple's keyboard")
            pause(2)
            picture("12-side-abc")
            if !box.isHittable { throw Trouble("Apple's keyboard covers the box") }
            button("show math keypad").tap()
            pause(2)
            XCUIDevice.shared.orientation = .portrait
            pause(2.5)
            picture("13-upright")
        }

        say("done")
    }

    // MARK: the parts

    private func step(_ name: String, _ work: () throws -> Void) {
        let begun = Date()
        do {
            try work()
            say("ok \(name) (\(String(format: "%.0f", -begun.timeIntervalSinceNow)) s)")
        } catch {
            say("FAILED \(name): \(error)")
            picture("FAILED-" + name.replacingOccurrences(of: " ", with: "-"))
            try? safari.debugDescription.write(toFile: folder + "/FAILED-\(name).txt", atomically: true, encoding: .utf8)
            XCTFail("\(name): \(error)")
        }
    }

    private func button(_ name: String) -> XCUIElement { page.buttons[name].firstMatch }

    private func wrote(_ line: String) throws {
        let found = (box.value as? String ?? "").replacingOccurrences(of: " ", with: "")
        if found != line { throw Trouble("in the box is \(found), not \(line)") }
    }

    /// "Which property justified that step?" is a question that may be skipped.
    private func skipTheReason() {
        let skip = page.buttons.matching(NSPredicate(format: "label BEGINSWITH 'Skip' AND NOT label CONTAINS 'content'")).firstMatch
        if skip.waitForExistence(timeout: 2) { skip.tap() }
    }

    private func see(_ element: XCUIElement, _ what: String, _ seconds: TimeInterval = 10) throws {
        if !element.waitForExistence(timeout: seconds) { throw Trouble("no sign of " + what) }
    }

    private func pause(_ seconds: TimeInterval) {
        RunLoop.current.run(until: Date(timeIntervalSinceNow: seconds))
    }

    /// At once, for run.py is listening.
    private func say(_ words: String) {
        print("CHECK \(words)")
        fflush(stdout)
    }

    private func picture(_ name: String) {
        let clock = DateFormatter()
        clock.timeZone = TimeZone(identifier: "UTC")
        clock.dateFormat = "HH:mm:ss.S"
        say("note picture \(name) at \(clock.string(from: Date()))")
        do {
            try XCUIScreen.main.screenshot().pngRepresentation.write(to: URL(fileURLWithPath: "\(folder)/\(name).png"))
        } catch {
            say("note no picture \(name): \(error)")
        }
    }
}
