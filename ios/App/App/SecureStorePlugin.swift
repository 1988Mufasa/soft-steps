import Foundation
import Capacitor
import Security

/**
 * Keeps the 256-bit at-rest data key in the iOS Keychain.
 * ThisDeviceOnly: the key never syncs to iCloud and does not move to another device.
 * AfterFirstUnlock: Talk can load whenever the app runs after the device was unlocked once.
 * Existing keys are never overwritten.
 */
@objc(SecureStorePlugin)
public class SecureStorePlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "SecureStorePlugin"
    public let jsName = "SecureStore"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "getKey", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "getOrCreateKey", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setPrivacyScreen", returnType: CAPPluginReturnPromise)
    ]

    private let service = "com.softsteps.aac.securestore"
    private let queue = DispatchQueue(label: "com.softsteps.aac.securestore")

    private func keyId(_ call: CAPPluginCall) -> String? {
        guard let id = call.getString("id"),
              id.range(of: "^[a-z0-9-]{1,64}$", options: .regularExpression) != nil else {
            return nil
        }
        return id
    }

    private func baseQuery(_ id: String) -> [String: Any] {
        return [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: service,
            kSecAttrAccount as String: id
        ]
    }

    private func read(_ id: String) -> (OSStatus, Data?) {
        var query = baseQuery(id)
        query[kSecReturnData as String] = true
        query[kSecMatchLimit as String] = kSecMatchLimitOne
        var item: CFTypeRef?
        let status = SecItemCopyMatching(query as CFDictionary, &item)
        return (status, item as? Data)
    }

    @objc func getKey(_ call: CAPPluginCall) {
        guard let id = keyId(call) else {
            call.reject("Invalid key id")
            return
        }
        queue.async {
            let (status, data) = self.read(id)
            if status == errSecItemNotFound {
                call.resolve(["found": false])
            } else if status == errSecSuccess, let data = data {
                call.resolve(["found": true, "key": data.base64EncodedString()])
            } else {
                call.reject("Keychain read failed (\(status))")
            }
        }
    }

    @objc func getOrCreateKey(_ call: CAPPluginCall) {
        guard let id = keyId(call) else {
            call.reject("Invalid key id")
            return
        }
        queue.async {
            let (status, existing) = self.read(id)
            if status == errSecSuccess, let existing = existing {
                call.resolve(["found": true, "key": existing.base64EncodedString()])
                return
            }
            guard status == errSecItemNotFound else {
                call.reject("Keychain read failed (\(status))")
                return
            }
            var bytes = [UInt8](repeating: 0, count: 32)
            guard SecRandomCopyBytes(kSecRandomDefault, bytes.count, &bytes) == errSecSuccess else {
                call.reject("Random generation failed")
                return
            }
            let data = Data(bytes)
            var query = self.baseQuery(id)
            query[kSecValueData as String] = data
            query[kSecAttrAccessible as String] = kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly
            let added = SecItemAdd(query as CFDictionary, nil)
            guard added == errSecSuccess else {
                call.reject("Keychain write failed (\(added))")
                return
            }
            call.resolve(["found": true, "key": data.base64EncodedString()])
        }
    }

    /// iOS always covers the app switcher (see SceneDelegate); nothing to toggle.
    @objc func setPrivacyScreen(_ call: CAPPluginCall) {
        call.resolve(["applied": true])
    }
}
