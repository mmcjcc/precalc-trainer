import XCTest

/// Taps at these places of the screen, each `gap` seconds after the one before. XCUITest's own taps come about half a second
/// apart, because each waits for the page to rest; a person typing is quicker, and an iPhone treats quick taps in another way
/// (src/quickTaps.test.ts). This goes through XCTest's inner classes, as Appium does. Says what went wrong, nil if nothing did.
@MainActor
func tapQuickly(at places: [CGPoint], gap: Double) -> String? {
    let answers = Answers()
    let start = Date(timeIntervalSinceNow: 0.05)
    for (i, place) in places.enumerated() {
        // Each tap is an event of its own: within one event the simulator leaves out the time between two taps.
        let at = start.addingTimeInterval(Double(i) * gap)
        while Date() < at { RunLoop.current.run(until: min(at, Date(timeIntervalSinceNow: 0.005))) }
        if let trouble = send([(place, 0, 0.06)], to: answers) { return trouble }
    }
    return answers.wait(for: places.count)
}

/// Two thumbs: the second comes down while the first is still there.
@MainActor
func tapWithTwoThumbs(_ a: CGPoint, _ b: CGPoint) -> String? {
    let answers = Answers()
    if let trouble = send([(a, 0, 0.12), (b, 0.07, 0.19)], to: answers) { return trouble }
    return answers.wait(for: 1)
}

@MainActor
private func send(_ touches: [(CGPoint, Double, Double)], to answers: Answers) -> String? {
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
    // A device on its side and its screen have the same numbers here: 1 upright, 3 and 4 on a side.
    let way = max(XCUIDevice.shared.orientation.rawValue, 1)
    guard let empty = (recordType as AnyObject).perform(alloc)?.takeUnretainedValue(),
          let record = unsafeBitCast(class_getMethodImplementation(recordType, named)!, to: MakeRecord.self)(empty, named, "a quick tap" as NSString, way) else { return "no record" }
    for (place, down, up) in touches {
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
