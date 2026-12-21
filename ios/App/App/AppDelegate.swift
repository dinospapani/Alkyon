import UIKit
import Capacitor
import Sentry

@UIApplicationMain
class AppDelegate: UIResponder, UIApplicationDelegate {

    var window: UIWindow?

    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        AlkCrashPlugin.start() // m-crash: Sentry (ΕΕ), αν δεν το έκλεισε ο χρήστης
        return true
    }

    func applicationWillResignActive(_ application: UIApplication) {
        // Sent when the application is about to move from active to inactive state. This can occur for certain types of temporary interruptions (such as an incoming phone call or SMS message) or when the user quits the application and it begins the transition to the background state.
        // Use this method to pause ongoing tasks, disable timers, and invalidate graphics rendering callbacks. Games should use this method to pause the game.
    }

    func applicationDidEnterBackground(_ application: UIApplication) {
        // Use this method to release shared resources, save user data, invalidate timers, and store enough application state information to restore your application to its current state in case it is terminated later.
        // If your application supports background execution, this method is called instead of applicationWillTerminate: when the user quits.
    }

    func applicationWillEnterForeground(_ application: UIApplication) {
        // Called as part of the transition from the background to the active state; here you can undo many of the changes made on entering the background.
    }

    func applicationDidBecomeActive(_ application: UIApplication) {
        // Restart any tasks that were paused (or not yet started) while the application was inactive. If the application was previously in the background, optionally refresh the user interface.
    }

    func applicationWillTerminate(_ application: UIApplication) {
        // Called when the application is about to terminate. Save data if appropriate. See also applicationDidEnterBackground:.
    }

    // Alkyon: ειδοποιήσεις push (APNs) → πρόσθετο @capacitor/push-notifications
    func application(_ application: UIApplication, didRegisterForRemoteNotificationsWithDeviceToken deviceToken: Data) {
        NotificationCenter.default.post(name: .capacitorDidRegisterForRemoteNotifications, object: deviceToken)
    }

    func application(_ application: UIApplication, didFailToRegisterForRemoteNotificationsWithError error: Error) {
        NotificationCenter.default.post(name: .capacitorDidFailToRegisterForRemoteNotifications, object: error)
    }

    func application(_ application: UIApplication,
                     configurationForConnecting connectingSceneSession: UISceneSession,
                     options: UIScene.ConnectionOptions) -> UISceneConfiguration {
        let config = UISceneConfiguration(name: "Default Configuration",
                                          sessionRole: connectingSceneSession.role)
        config.delegateClass = SceneDelegate.self
        return config
    }
}

/* Alkyon m-crash (Dinos 15/12/2026 21:54 «Ναι»): αναφορές καταρρεύσεων (Sentry, ΕΕ: de.sentry.io), ανοιχτές από προεπιλογή, διακόπτης στο Προφίλ.
   Χωρίς IP, χωρίς χρήστη, χωρίς θέση, χωρίς στιγμιότυπα οθόνης, χωρίς sessions· μόνο κινητό, έκδοση και σημείο του κώδικα.
   JS: Capacitor.registerPlugin('AlkCrash') → get() {on}, set({on}) — κλείνει αμέσως, ανοίγει στην επόμενη εκκίνηση. Καταχωρείται στο SceneDelegate. */
@objc(AlkCrashPlugin)
public class AlkCrashPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "AlkCrashPlugin"
    public let jsName = "AlkCrash"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "get", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "set", returnType: CAPPluginReturnPromise)
    ]
    static let key = "alkyon-crash-on"
    static func isOn() -> Bool { return UserDefaults.standard.object(forKey: key) as? Bool ?? true }
    static func start() {
        guard isOn() else { return }
        let ver = (Bundle.main.infoDictionary?["CFBundleShortVersionString"] as? String) ?? "?"
        SentrySDK.start { o in
            o.dsn = "https://b6e86fda951696a71b1caa73cf991edf@o4512606667997184.ingest.de.sentry.io/4512607181733968"
            o.sendDefaultPii = false
            o.attachScreenshot = false
            o.attachViewHierarchy = false
            o.enableAutoSessionTracking = false
            o.enableAppHangTracking = false   // m-crash-dsym (21/12/2026): ψευδής συναγερμός «App Hang Fully Blocked» (ALKYON-APP-1)· οι πραγματικές καταρρεύσεις στέλνονται όπως πριν
            o.releaseName = "alkyon@" + ver
            #if DEBUG
            o.environment = "debug"
            #else
            o.environment = "production"
            #endif
            o.beforeSend = { e in e.user = nil; e.serverName = nil; return e }
        }
    }
    @objc func get(_ call: CAPPluginCall) { call.resolve(["on": AlkCrashPlugin.isOn()]) }
    @objc func set(_ call: CAPPluginCall) {
        let v = call.getBool("on") ?? true
        UserDefaults.standard.set(v, forKey: AlkCrashPlugin.key)
        if !v { SentrySDK.close() }
        call.resolve(["on": v])
    }
}
