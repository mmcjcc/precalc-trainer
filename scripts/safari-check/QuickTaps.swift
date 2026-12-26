import XCTest

/// Taps at these places of the screen, one straight after the other: about 0.3 s from touch to touch. XCUITest's own taps come
/// about half a second apart, because each waits for the page to rest; a person typing is quicker, and an iPhone treats quick taps
/// in another way (src/quickTaps.test.ts). This goes through XCTest's inner classes, as Appium does. Says what went wrong, nil if
/// nothing did.
@MainActor
func tapQuickly(at places: [CGPoint], in app: XCUIApplication) -> String? {
    let screen = app.frame.size
    for place in places {
        // Each tap is an event of its own, and the simulator takes one event at a time. (Several taps in one event come about
        // 0.07 s apart, whatever times they are given, and every second one is lost.)
        let answers = Answers()
        if let trouble = send([(place, 0, 0.05)], on: screen, to: answers) ?? answers.wait(for: 1) { return trouble }
    }
    return nil
}

/// Two thumbs that come down together, and one lifts before the other. (A thumb that comes down later touches twice in the
/// simulator: once for a moment at the start, too.)
@MainActor
func tapWithTwoThumbs(_ a: CGPoint, _ b: CGPoint, in app: XCUIApplication) -> String? {
    let answers = Answers()
    return send([(a, 0, 0.1), (b, 0, 0.18)], on: app.frame.size, to: answers) ?? answers.wait(for: 1)
}

@MainActor
func tapThumbs(_ touches: [(CGPoint, Double, Double)], in app: XCUIApplication) -> String? {
    let answers = Answers()
    return send(touches, on: app.frame.size, to: answers) ?? answers.wait(for: 1)
}

@MainActor
private func send(_ touches: [(CGPoint, Double, Double)], on screen: CGSize, to answers: Answers) -> String? {
    guard let recordType: AnyClass = NSClassFromString("XCSynthesizedEventRecord"), let pathType: AnyClass = NSClassFromString("XCPointerEventPath") else {
        return "this XCTest has no such classes"
    }
    typealias MakeRecord = @convention(c) (AnyObject, Selector, NSString, Int) -> AnyObject?
    typealias MakePath = @convention(c) (AnyObject, Selector, CGPoint, Double) -> AnyObject?
    typealias Lift = @convention(c) (AnyObject, Selector, Double) -> Void
    typealias Add = @convention(c) (AnyObject, Selector, AnyObject) -> Void
    typealias Go = @convention(c) (AnyObject, Selector, AnyObject, AnyObject) -> Void
    let alloc = NSSelectorFromString("alloc")
    let named = NSSelectorFromString("initWithName:interfaceOrientation:")
    let touch = NSSelectorFromString("initForTouchAtPoint:offset:")
    let lift = NSSelectorFromString("liftUpAtOffset:")
    let add = NSSelectorFromString("addPointerEventPath:")
    let ask = NSSelectorFromString("eventSynthesizer")
    let go = NSSelectorFromString("synthesizeEvent:completion:")
    guard class_respondsToSelector(recordType, named), class_respondsToSelector(recordType, add), class_respondsToSelector(pathType, touch), class_respondsToSelector(pathType, lift) else {
        return "XCTest's classes have other methods: \(methods(recordType)) / \(methods(pathType))"
    }
    guard let empty = (recordType as AnyObject).perform(alloc)?.takeUnretainedValue(),
          let record = unsafeBitCast(class_getMethodImplementation(recordType, named)!, to: MakeRecord.self)(empty, named, "a quick tap" as NSString, 1) else { return "no record" }
    for (place, down, up) in touches {
        // The event counts on the device as it is upright. On its side it is turned to the left (.landscapeLeft) in these tests:
        // the screen's top edge is the device's right one.
        let place = screen.width > screen.height ? CGPoint(x: screen.height - place.y, y: place.x) : place
        guard let empty = (pathType as AnyObject).perform(alloc)?.takeUnretainedValue(),
              let path = unsafeBitCast(class_getMethodImplementation(pathType, touch)!, to: MakePath.self)(empty, touch, place, down) else { return "no path" }
        unsafeBitCast(class_getMethodImplementation(pathType, lift)!, to: Lift.self)(path, lift, up)
        unsafeBitCast(class_getMethodImplementation(recordType, add)!, to: Add.self)(record, add, path)
    }
    let device = XCUIDevice.shared as NSObject
    guard device.responds(to: ask), let synthesizer = device.perform(ask)?.takeUnretainedValue() else { return "the device has no eventSynthesizer" }
    guard let kind = object_getClass(synthesizer), class_respondsToSelector(kind, go) else {
        return "the synthesizer has other methods: \(object_getClass(synthesizer).map { methods($0) } ?? "none")"
    }
    unsafeBitCast(class_getMethodImplementation(kind, go)!, to: Go.self)(synthesizer, go, record, answers.block())
    return nil
}

/// What the simulator answers to each event, from a thread of its own.
private final class Answers: @unchecked Sendable {
    private let lock = NSLock()
    private var came = 0
    private var words: [String] = []

    func block() -> AnyObject {
        let done: @convention(block) (Bool, NSError?) -> Void = { ok, error in
            self.lock.lock()
            self.came += 1
            if let error { self.words.append(error.localizedDescription) } else if !ok { self.words.append("refused") }
            self.lock.unlock()
        }
        return unsafeBitCast(done, to: AnyObject.self)
    }

    private func now() -> (Int, [String]) {
        lock.lock()
        defer { lock.unlock() }
        return (came, words)
    }

    func wait(for count: Int) -> String? {
        let end = Date(timeIntervalSinceNow: 15)
        while now().0 < count && Date() < end { RunLoop.current.run(until: Date(timeIntervalSinceNow: 0.02)) }
        let (came, words) = now()
        if came < count { return "\(count - came) of \(count) taps were not answered" }
        return words.first
    }
}

private func methods(_ type: AnyClass) -> String {
    var count: UInt32 = 0
    guard let list = class_copyMethodList(type, &count) else { return "none" }
    defer { free(list) }
    return (0..<Int(count)).map { NSStringFromSelector(method_getName(list[$0])) }.joined(separator: " ")
}
