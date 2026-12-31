import UIKit
import Capacitor

/// Registers the app-local Capacitor plugins, which Capacitor does not discover on its own.
class MainViewController: CAPBridgeViewController {
    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(SecureStorePlugin())
        bridge?.registerPluginInstance(GuidedAccessPlugin())
        bridge?.registerPluginInstance(ScreenPinningPlugin())
    }
}
