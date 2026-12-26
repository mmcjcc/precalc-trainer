import UIKit
import XCTest

/// Uses the site in Safari with a finger: the math keypad, Apple's own keyboard and back, Safari's bars coming and going, the
/// device turned, the swipe back. run.py has opened a problem; the names are the ones a screen reader gets. Pictures go to
/// the folder in CHECK_PICTURES, lines with "CHECK" into the log.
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
        safari.activate()
        // Upright from the start as a rule; a slow Mac answered this so late that the test was over before it began.
        if safari.frame.width > safari.frame.height { XCUIDevice.shared.orientation = .portrait }

        step("the problem is open") {
            // A new Safari may have something to say first.
            if !box.waitForExistence(timeout: 25) {
                for name in ["Continue", "Not Now", "Done", "Close"] where safari.buttons[name].firstMatch.exists { safari.buttons[name].firstMatch.tap() }
            }
            try see(box, "the box for the next line", 20)
            pause(2)
            picture("01-open")
            // A new Safari shows a tip in a bubble, and a tap anywhere only closes that; on a slow Mac it took two.
            let tip = safari.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS 'View Bookmarks'")).firstMatch
            for _ in 0..<4 {
                page.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.12)).tap()
                pause(2)
                if !tip.exists { break }
            }
        }

        step("the math keypad") {
            box.tap()
            if !button("abc keyboard").waitForExistence(timeout: 5) {
                say("note the first tap on the box brought nothing")
                picture("01b-first-tap")
                box.tap()
            }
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
            try overTheBox()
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
            try overTheKeyboard()
            box.typeText("e^(2x) = 6")
            try wrote("e^(2x)=6")
            box.typeText("\n")
            skipTheReason()
            pause(2)
            picture("05-abc-kept")
            try overTheBox()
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

        step("two thumbs, in several ways") {
            func middle(_ name: String) -> CGPoint { let f = button(name).frame; return CGPoint(x: f.midX, y: f.midY) }
            let ways: [(String, String, String, (Double, Double), (Double, Double))] = [
                ("together, the first lifts first", "4", "5", (0, 0.1), (0, 0.18)),
                ("together, the second lifts first", "4", "5", (0, 0.18), (0, 0.1)),
                ("together, lifted together", "4", "5", (0, 0.12), (0, 0.12)),
                ("one after the other", "4", "5", (0, 0.12), (0.07, 0.19)),
                ("one inside the other", "4", "5", (0, 0.24), (0.07, 0.15)),
                ("far apart, the first lifts first", "1", "9", (0, 0.1), (0, 0.18)),
                ("slower, the first lifts first", "4", "5", (0, 0.25), (0, 0.45)),
            ]
            for (what, one, other, a, b) in ways {
                let p = middle(one), q = middle(other)
                for _ in 0..<2 {
                    let trouble = tapThumbs([(p, a.0, a.1), (q, b.0, b.1)], in: safari)
                    pause(1.2)
                    say("note thumbs \(what): \(box.value as? String ?? "nothing") \(trouble ?? "")")
                    button("delete").press(forDuration: 1.5)
                    pause(0.8)
                }
            }
        }

        step("quick taps on neighbouring keys") {
            try quickTaps("4", "5")
            try quickTaps("5", "2")
            try swipeOverTheKeys()
        }

        step("on its side") {
            XCUIDevice.shared.orientation = .landscapeLeft
            pause(3.5)
            try see(button("abc keyboard"), "the math keypad after the turn")
            picture("11-side")
            try overTheBox()
            try titled()
            button("abc keyboard").tap()
            try see(safari.keyboards.firstMatch, "Apple's keyboard")
            pause(2)
            picture("12-side-abc")
            try overTheKeyboard()
            button("show math keypad").tap()
            pause(3)
            picture("12b-side-keypad-again")
            // The keypad leaves her work little room here, on an iPhone none.
            try titled()
            if onPad { try quickTaps("5", "2") } else { try quickTaps("equals", "7") }
            for key in ["e to a power", "2", "x", "right", "equals", "5"] { button(key).tap() }
            try wrote("e^(2x)=5")
            button(onPad ? "Check this line" : "check").tap()
            pause(2)
            picture("12c-side-wrong-line")
            try overTheBox()
            // An iPad has the message under her line, an iPhone in the row above the box, with Why? in it.
            let about = onPad ? "label CONTAINS 'Not accepted'" : "label BEGINSWITH 'Why?'"
            let verdict = page.descendants(matching: .any).matching(NSPredicate(format: about)).firstMatch
            try see(verdict, "the message about a wrong line")
            let top = strip.exists ? strip.frame.maxY : 60
            say("note the message about her line \(verdict.frame), from \(top) to the box \(box.frame)")
            if verdict.frame.minY < top - 1 || verdict.frame.minY > box.frame.minY { throw Trouble("the message about her line is not in sight") }
            XCUIDevice.shared.orientation = .portrait
            pause(3.5)
            picture("13-upright")
            try overTheBox()
        }

        // Which finger does it here, the app's own test wants to know: there, too, a swipe from the edge goes back.
        step("the swipe back") {
            if button("hide keypad").exists { button("hide keypad").tap() }
            for _ in 0..<3 { page.swipeDown(velocity: .fast) }
            pause(1.5)
            page.links.matching(NSPredicate(format: "label BEGINSWITH 'Close, back to'")).firstMatch.tap()
            if button("Leave").waitForExistence(timeout: 3) { button("Leave").tap() }
            pause(2.5)
            if box.exists { throw Trouble("the problem is still open") }
            picture("14-another-page")
            if let way = swipeBack(to: box) {
                say("note swipe \(way) went back")
                picture("15-swiped-back")
                return
            }
            // Two pages without any code: do these swipes go back there? (`safari.open` waited for ever: run.py opens it.)
            say("open /bare")
            let next = page.links["The next page"].firstMatch
            try see(next, "the bare page", 20)
            next.tap()
            try see(page.staticTexts["bare-next"].firstMatch, "the next bare page")
            pause(1)
            picture("16-bare")
            let bare = swipeBack(to: next)
            picture("17-bare")
            if let bare { throw Trouble("swipe \(bare) goes back on a bare page, but not on ours") }
            say("note no swipe of this test goes back on a bare page either: only a finger can try it")
        }

        // Its box is in a card of the page, and the message about an answer comes under it, where the keypad was.
        step("a problem in parts, on its side") {
            if onPad { return }
            XCUIDevice.shared.orientation = .landscapeLeft
            pause(3)
            say("open /#/p/redox/ox.number/2")
            if button("Leave").waitForExistence(timeout: 10) { button("Leave").tap() }
            try see(page.staticTexts.matching(NSPredicate(format: "label CONTAINS 'oxidation number'")).firstMatch, "the problem about oxidation numbers", 20)
            pause(1.5)
            let part = page.textFields.firstMatch
            part.tap()
            if !button("abc keyboard").waitForExistence(timeout: 5) { part.tap() }
            try see(button("abc keyboard"), "the math keypad")
            pause(1.5)
            picture("18-part")
            let keys = button("7").frame
            say("note the box \(part.frame), the strip \(strip.exists ? strip.frame : .zero), the key 7 \(keys)")
            if part.frame.maxY > keys.minY || (strip.exists && part.frame.minY < strip.frame.maxY) { throw Trouble("the box is not between the strip and the keypad") }
            button("7").tap()
            button("check").tap()
            pause(2.5)
            picture("19-part-wrong")
            let verdict = page.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS 'Not quite'")).firstMatch
            try see(verdict, "the message about a wrong answer")
            say("note the message \(verdict.frame), the page \(page.frame), keypad \(button("abc keyboard").exists)")
            if button("abc keyboard").exists || verdict.frame.minY < strip.frame.maxY || verdict.frame.maxY > page.frame.maxY { throw Trouble("the message about her answer is not in sight") }
        }

        // The rows left, the plane right with its four buttons, which go while she types.
        step("the graph, on its side") {
            if onPad { return }
            if button("hide keypad").exists { button("hide keypad").tap() }
            say("open /#/graph")
            if button("Leave").waitForExistence(timeout: 8) { button("Leave").tap() }
            let row = page.textFields["Row 1"].firstMatch
            try see(row, "the first row", 20)
            pause(1.5)
            picture("20-graph")
            let zoom = ["Zoom in", "Zoom out", "Zoom to fit", "Standard window"].map { button($0).frame }
            say("note the buttons of the plane \(zoom)")
            for (i, one) in zoom.enumerated() {
                if one.minY < 0 || one.maxY > page.frame.maxY || one.maxX > safari.frame.maxX || one.height < 30 { throw Trouble("a button of the plane is cut off") }
                if zoom[..<i].contains(where: { $0.intersects(one.insetBy(dx: 1, dy: 1)) }) { throw Trouble("two buttons of the plane lie on each other") }
            }
            row.tap()
            if !button("abc keyboard").waitForExistence(timeout: 5) { row.tap() }
            try see(button("abc keyboard"), "the math keypad")
            for key in ["x", "squared"] { button(key).tap() }
            pause(1.5)
            picture("21-graph-row")
            let top = button("x").frame.minY
            say("note the row \(row.frame), the keys from \(top)")
            if button("Zoom in").exists { throw Trouble("the buttons of the plane are in the way") }
            if row.frame.maxY > top { throw Trouble("the row is under the keypad") }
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

    private var onPad: Bool { UIDevice.current.userInterfaceIdiom == .pad }

    /// The strip at the top of a phone's screen: the problem, or her newest line where that has no other room.
    private var strip: XCUIElement {
        page.buttons.matching(NSPredicate(format: "label BEGINSWITH 'Your last line' OR label BEGINSWITH 'Show the problem'")).firstMatch
    }

    /// The tablet layout is as high as the window: nothing of it may be scrolled away, above all not the problem's title.
    private func titled() throws {
        if !onPad { return }
        let title = page.staticTexts["Solve an exponential equation"].firstMatch
        try see(title, "the problem's title")
        say("note the title \(title.frame)")
        if title.frame.minY < 60 { throw Trouble("the problem's title is cut off") }
    }

    /// The box stands above our bar with 123, and that above Apple's keyboard. (`isHittable` says yes to a box under the bar.)
    private func overTheKeyboard() throws {
        let bar = button("show math keypad").frame
        let keys = safari.keyboards.firstMatch.frame
        say("note the box \(box.frame), the key 123 \(bar), Apple's keyboard \(keys)")
        if box.frame.maxY > bar.minY || bar.maxY > keys.minY { throw Trouble("the box is not above the bar and Apple's keyboard") }
        if strip.exists && strip.frame.maxY > box.frame.minY { throw Trouble("the strip \(strip.frame) covers the box") }
    }

    /// Her newest line, by its "accepted", stands above the composer, whose top row has Stuck? in it. Where there is no room
    /// for it (an iPhone on its side), the strip at the top shows that line.
    private func overTheBox() throws {
        if strip.exists && strip.label.hasPrefix("Your last line") {
            say("note the strip: \(strip.label) \(strip.frame)")
            if strip.frame.minY < -1 || strip.frame.maxY > box.frame.minY { throw Trouble("the strip with her line is not in sight") }
            return
        }
        let rows = page.descendants(matching: .any).matching(NSPredicate(format: "label == 'accepted'"))
        guard rows.count > 0 else { throw Trouble("no line was kept") }
        let line = rows.element(boundBy: rows.count - 1).frame
        let stuck = button("Stuck?")
        let top = stuck.exists ? stuck.frame.minY : box.frame.minY
        say("note her newest line \(line), the composer from \(top)")
        if line.maxY > top || line.minY < 60 { throw Trouble("her newest line is not in sight") }
    }

    /// Two neighbouring keys as a fast typist uses them: in turn, near the edge they share, then with two thumbs at once. Every touch
    /// has to type its own key. An iPhone made a double click on the first key of two quick taps ("= 7" gave "= ="), and no click at
    /// all of two touches that overlap (docs/progress/phone-keypad.md).
    private func quickTaps(_ first: String, _ second: String) throws {
        let a = button(first).frame, b = button(second).frame
        let beside = abs(a.midY - b.midY) < 5
        let from = beside ? CGPoint(x: a.midX < b.midX ? a.maxX - 9 : a.minX + 9, y: a.midY) : CGPoint(x: a.midX, y: a.midY < b.midY ? a.maxY - 9 : a.minY + 9)
        let to = beside ? CGPoint(x: a.midX < b.midX ? b.minX + 9 : b.maxX - 9, y: b.midY) : CGPoint(x: b.midX, y: a.midY < b.midY ? b.minY + 9 : b.maxY - 9)
        let both = (first + second).replacingOccurrences(of: "equals", with: "=")
        try types("quick taps on \(both)", { $0 == both + both + both + both }) { tapQuickly(at: [from, to, from, to, from, to, from, to], in: safari) }
        // Which of the two lifts first is the simulator's affair.
        try types("two thumbs on \(both)", { Set($0) == Set(both) }) { tapWithTwoThumbs(CGPoint(x: a.midX, y: a.midY), CGPoint(x: b.midX, y: b.midY), in: safari) }
    }

    /// A finger that scrolls the row of extra keys, or slides from one key to another, types nothing.
    private func swipeOverTheKeys() throws {
        button("4").tap()
        let key = button("natural log").frame
        let corner = safari.coordinate(withNormalizedOffset: .zero)
        let start = corner.withOffset(CGVector(dx: key.midX, dy: key.midY))
        for dx in [-120.0, 120.0] {
            start.press(forDuration: 0, thenDragTo: corner.withOffset(CGVector(dx: key.midX + dx, dy: key.midY)), withVelocity: .fast, thenHoldForDuration: 0)
            pause(1)
        }
        try wrote("4")
        button("delete").tap()
    }

    /// These taps write into the empty box what is right. It is empty again afterwards, whatever came. A slow simulator loses a tap
    /// now and then, so there are three tries: a page that takes quick taps wrongly does so each time.
    private func types(_ what: String, _ right: (String) -> Bool, _ taps: () -> String?) throws {
        var came: [String] = []
        for _ in 0..<3 {
            if let trouble = taps() { throw Trouble("\(what): \(trouble)") }
            let end = Date(timeIntervalSinceNow: 3)
            while !right(box.value as? String ?? "") && Date() < end { pause(0.2) }
            came.append(box.value as? String ?? "nothing")
            button("delete").press(forDuration: 2)
            pause(0.5)
            if right(came.last!) { break }
        }
        say("note \(what): \(came.joined(separator: " / "))")
        if !right(came.last!) { throw Trouble("\(what) came out as \(came.joined(separator: " / "))") }
    }

    /// Tries the swipes until one brings this back; says which.
    private func swipeBack(to element: XCUIElement) -> Int? {
        for way in 0..<6 {
            swipeFromTheEdge(way)
            if element.waitForExistence(timeout: 3) { return way }
        }
        return nil
    }

    /// One finger from the left edge across most of the screen, faster or slower.
    private func swipeFromTheEdge(_ way: Int) {
        let size = safari.frame.size
        let corner = safari.coordinate(withNormalizedOffset: .zero)
        let y = size.height * 0.45
        let to = corner.withOffset(CGVector(dx: size.width * 0.85, dy: y))
        switch way {
        case 0: corner.withOffset(CGVector(dx: 0, dy: y)).press(forDuration: 0.05, thenDragTo: to)
        case 1: corner.withOffset(CGVector(dx: 2, dy: y)).press(forDuration: 0, thenDragTo: to, withVelocity: .fast, thenHoldForDuration: 0)
        case 2: corner.withOffset(CGVector(dx: 2, dy: y)).press(forDuration: 0.1, thenDragTo: to, withVelocity: .slow, thenHoldForDuration: 0.2)
        case 3: corner.withOffset(CGVector(dx: -1, dy: y)).press(forDuration: 0, thenDragTo: to, withVelocity: 600, thenHoldForDuration: 0)
        case 4: corner.withOffset(CGVector(dx: 0.5, dy: y)).press(forDuration: 0, thenDragTo: to, withVelocity: 250, thenHoldForDuration: 0)
        default: corner.withOffset(CGVector(dx: 8, dy: y)).press(forDuration: 0, thenDragTo: to, withVelocity: .default, thenHoldForDuration: 0.1)
        }
    }

    /// This is in the box, once the letters have arrived: a Mac with much to do lets them come one by one.
    private func wrote(_ line: String) throws {
        let end = Date(timeIntervalSinceNow: 6)
        while true {
            let found = (box.value as? String ?? "").replacingOccurrences(of: " ", with: "")
            if found == line { return }
            if Date() > end { throw Trouble("in the box is \(found), not \(line)") }
            pause(0.3)
        }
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
