import UIKit
import Capacitor
import CoreMotion
import AVFoundation
import MediaPlayer

/* 1.13.8: δικά μας πρόσθετα Capacitor καταχωρούνται εδώ (το Capacitor δεν τα βρίσκει μόνο του μέσα στο target της εφαρμογής).
   ΑΥΤΗ είναι η οθόνη που δείχνει πραγματικά η εφαρμογή: τη φτιάχνει ο SceneDelegate πιο κάτω (window.rootViewController). Ό,τι πρόσθετο δεν καταχωρηθεί ΕΔΩ δεν υπάρχει για τη σελίδα.
   1.14.94: το AlkTrip (GPS εξόδου με κλειδωμένη οθόνη) είχε καταχωρηθεί από την 1.14.83 μόνο στο MainViewController, που δεν εμφανίζεται ποτέ. Έτσι στο iPhone η καταγραφή
   στο παρασκήνιο δεν ξεκινούσε καθόλου: κάθε κλήση start / fixes απέτυχε σιωπηλά (διάγνωση εξόδου 20/11/2026: 0 σημεία παρασκηνίου, 4 σφάλματα ανάγνωσης, κενό 7,5 ωρών). */
class AlkBridgeViewController: CAPBridgeViewController {
    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(AlkCrashPlugin()) /* m-crash: διακόπτης αναφορών καταρρεύσεων (AppDelegate.swift) */
        bridge?.registerPluginInstance(AlkBaroPlugin())
        bridge?.registerPluginInstance(AlkTripPlugin())
        /* 1.14.96: και το AlkWatch (αυτόματη αποστολή του κωδικού σύνδεσης στο Apple Watch). Ήταν στο MainViewController, που δεν εμφανίζεται,
           και η οθόνη «Ρολόι» έμενε στο «Ψάχνω ρολόι…» ενώ ο κωδικός δεν έφευγε ποτέ (ίδιο λάθος με το AlkTrip πριν την 1.14.94). */
        bridge?.registerPluginInstance(AlkWatchPlugin())
        bridge?.registerPluginInstance(AlkKeyPlugin()) /* 1.14.213 rod-key: κουμπιά έντασης / τηλεχειριστήριο κάμερας = ψάρι σε έξοδο */
        /* fix-1214 4α (Dinos 14/12): όχι zoom σε όλη τη σελίδα (κουμπιά και ✕ έβγαιναν εκτός οθόνης). Ο χάρτης κάνει το δικό του zoom (Leaflet, με JS). */
        if let sv = webView?.scrollView { sv.minimumZoomScale = 1; sv.maximumZoomScale = 1; sv.bouncesZoom = false }
    }
}

/* Βαρόμετρο του iPhone (CMAltimeter). Η ιστοσελίδα δεν έχει πρόσβαση· η εφαρμογή έχει.
   JS: Capacitor.registerPlugin('AlkBaro') → available() {ok}, read() {hpa, n, t} (μέσος όρος ~3″). */
@objc(AlkBaroPlugin)
public class AlkBaroPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "AlkBaroPlugin"
    public let jsName = "AlkBaro"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "available", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "read", returnType: CAPPluginReturnPromise)
    ]
    private let alt = CMAltimeter()
    private var busy = false

    @objc func available(_ call: CAPPluginCall) {
        call.resolve(["ok": CMAltimeter.isRelativeAltitudeAvailable()])
    }

    @objc func read(_ call: CAPPluginCall) {
        if !CMAltimeter.isRelativeAltitudeAvailable() { call.reject("no-sensor"); return }
        if busy { call.reject("busy"); return }
        busy = true
        var sum = 0.0, n = 0, done = false
        let finish: () -> Void = { [weak self] in
            if done { return }
            done = true
            self?.alt.stopRelativeAltitudeUpdates()
            self?.busy = false
            if n < 1 { call.reject("no-data"); return }
            call.resolve(["hpa": sum / Double(n), "n": n, "t": Date().timeIntervalSince1970 * 1000])
        }
        alt.startRelativeAltitudeUpdates(to: OperationQueue.main) { data, err in
            if let d = data {
                let hpa = d.pressure.doubleValue * 10.0 /* kPa → hPa */
                if hpa > 300 && hpa < 1200 { sum += hpa; n += 1 }
                if n >= 3 { finish() }
            } else if err != nil { finish() }
        }
        DispatchQueue.main.asyncAfter(deadline: .now() + 4.0) { finish() }
    }
}

/* 1.14.213 rod-key (Κ6.4, επιλογή Α): «Κουμπί Bluetooth = ψάρι». Τα κουμπιά έντασης του iPhone και τα τηλεχειριστήρια κάμερας Bluetooth
   (στέλνουν «ένταση +») αλλάζουν την ένταση· την παρακολουθούμε (outputVolume) ΜΟΝΟ όσο είναι ενεργό (έξοδος ή δοκιμή) και την
   επαναφέρουμε, ώστε να ξαναπιάνεται και στο μέγιστο. Μόνο με ανοιχτή οθόνη. Το Enter του τηλεχειριστηρίου το πιάνει η σελίδα (keydown).
   JS: Capacitor.registerPlugin('AlkKey') → setEnabled({on}) · event 'key' {k:'vol'} */
@objc(AlkKeyPlugin)
public class AlkKeyPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "AlkKeyPlugin"
    public let jsName = "AlkKey"
    public let pluginMethods: [CAPPluginMethod] = [CAPPluginMethod(name: "setEnabled", returnType: CAPPluginReturnPromise)]
    private var obs: NSKeyValueObservation? = nil
    private let vv = MPVolumeView(frame: CGRect(x: -2000, y: -2000, width: 1, height: 1))
    private var base: Float = 0.5
    private var resetting = false

    @objc func setEnabled(_ call: CAPPluginCall) {
        let on = call.getBool("on") ?? false
        DispatchQueue.main.async { [weak self] in
            guard let self = self else { return }
            if on { self.start() } else { self.stop() }
            call.resolve(["on": on])
        }
    }
    private func slider() -> UISlider? { vv.subviews.compactMap { $0 as? UISlider }.first }
    private func start() {
        if obs != nil { return }
        let s = AVAudioSession.sharedInstance()
        try? s.setCategory(.ambient, options: [.mixWithOthers]); try? s.setActive(true)
        if vv.superview == nil, let v = bridge?.viewController?.view { vv.alpha = 0.01; v.addSubview(vv) }
        base = min(0.85, max(0.15, s.outputVolume))
        if s.outputVolume != base { setVol(base) }
        obs = s.observe(\.outputVolume, options: [.new]) { [weak self] _, ch in
            DispatchQueue.main.async {
                guard let self = self, !self.resetting, let v = ch.newValue, abs(v - self.base) > 0.001 else { return }
                self.notifyListeners("key", data: ["k": "vol"])
                self.setVol(self.base)
            }
        }
    }
    private func setVol(_ v: Float) {
        resetting = true
        slider()?.value = v
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.35) { [weak self] in self?.resetting = false }
    }
    private func stop() { obs?.invalidate(); obs = nil; vv.removeFromSuperview() }
}

class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
        guard let windowScene = scene as? UIWindowScene else { return }

        window = UIWindow(windowScene: windowScene)
        window?.rootViewController = AlkBridgeViewController()
        window?.makeKeyAndVisible()

        SceneDelegateProxy.shared.scene(scene, willConnectTo: session, options: connectionOptions)
    }

    func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
        SceneDelegateProxy.shared.scene(scene, openURLContexts: URLContexts)
    }

    func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
        SceneDelegateProxy.shared.scene(scene, continue: userActivity)
    }
}
