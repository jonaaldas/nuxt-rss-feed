import GoogleSignIn
import SwiftUI
import Capacitor

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        ReaderViewController()
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}

private final class ReaderViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(GoogleLoginPlugin())
    }
}

@objc(GoogleLoginPlugin)
final class GoogleLoginPlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "GoogleLoginPlugin"
    let jsName = "GoogleLogin"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "signIn", returnType: CAPPluginReturnPromise)
    ]

    @objc func signIn(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard let presenter = self.bridge?.viewController,
                  let clientID = Bundle.main.object(forInfoDictionaryKey: "GIDClientID") as? String,
                  !clientID.hasPrefix("unconfigured."),
                  let serverID = Bundle.main.object(forInfoDictionaryKey: "GIDServerClientID") as? String,
                  serverID.hasSuffix(".apps.googleusercontent.com") else {
                call.reject("Missing Google OAuth configuration", "NOT_CONFIGURED")
                return
            }

            GIDSignIn.sharedInstance.signIn(withPresenting: presenter) { result, error in
                if let error = error as NSError?, error.code == GIDSignInError.canceled.rawValue {
                    call.reject("Sign-in canceled", "CANCELED")
                    return
                }
                guard let token = result?.user.idToken?.tokenString else {
                    call.reject("Google did not return an ID token")
                    return
                }
                call.resolve(["idToken": token])
            }
        }
    }
}
