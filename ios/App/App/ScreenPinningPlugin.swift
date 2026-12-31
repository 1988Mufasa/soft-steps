import Foundation
import Capacitor
import UIKit

/**
 * Best-effort OS pinning for Soft Steps.
 * - requestGuidedAccessSession: UIAccessibility.requestGuidedAccessSession
 *   (typically only succeeds under MDM Single App Mode / supervised Guided Access).
 * - startLockTask / stopLockTask: Android-only; resolve with supported:false here.
 */
@objc(ScreenPinningPlugin)
public class ScreenPinningPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "ScreenPinningPlugin"
    public let jsName = "ScreenPinning"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "startLockTask", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "stopLockTask", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "requestGuidedAccessSession", returnType: CAPPluginReturnPromise)
    ]

    @objc func startLockTask(_ call: CAPPluginCall) {
        call.resolve([
            "ok": false,
            "message": "startLockTask is Android-only. Use Guided Access on iOS."
        ])
    }

    @objc func stopLockTask(_ call: CAPPluginCall) {
        call.resolve([
            "ok": false,
            "message": "stopLockTask is Android-only."
        ])
    }

    @objc func requestGuidedAccessSession(_ call: CAPPluginCall) {
        let enabled = call.getBool("enabled") ?? true
        // Only succeeds when the system allows the app to toggle Guided Access
        // (commonly MDM Single App Mode). Otherwise caregivers use the manual kit.
        DispatchQueue.main.async {
            UIAccessibility.requestGuidedAccessSession(enabled: enabled) { success in
                call.resolve([
                    "ok": success,
                    "supported": true,
                    "message": success
                        ? (enabled ? "Guided Access session started." : "Guided Access session ended.")
                        : "Request denied. Enable Guided Access manually (Settings → Accessibility) or use MDM Single App Mode."
                ])
            }
        }
    }
}
