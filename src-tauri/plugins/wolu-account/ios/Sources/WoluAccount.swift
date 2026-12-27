import AuthenticationServices
import Tauri
import UIKit

struct OpenArgs: Decodable {
  let url: String
  let scheme: String     // an address that starts with this closes the sheet
}

/// Shows Wolu's website in the phone's own sign-in sheet, which has Safari's saved logins. Answers once it's closed, by
/// the site or by the person; what came of it went to the app another way (src/lib.rs).
class WoluAccount: Plugin, ASWebAuthenticationPresentationContextProviding {
  private var sheet: ASWebAuthenticationSession?

  @objc public func open(_ invoke: Invoke) throws {
    let args = try invoke.parseArgs(OpenArgs.self)
    guard let url = URL(string: args.url) else { return invoke.reject("not an address") }
    DispatchQueue.main.async {
      let sheet = ASWebAuthenticationSession(url: url, callbackURLScheme: args.scheme) { _, _ in
        self.sheet = nil
        invoke.resolve()
      }
      sheet.presentationContextProvider = self
      self.sheet = sheet
      if !sheet.start(), self.sheet != nil {
        self.sheet = nil
        invoke.reject("no sheet")
      }
    }
  }

  func presentationAnchor(for session: ASWebAuthenticationSession) -> ASPresentationAnchor {
    manager.viewController?.view.window ?? ASPresentationAnchor()
  }
}

@_cdecl("init_plugin_wolu_account")
func initPlugin() -> Plugin { WoluAccount() }
