import Foundation
import UIKit
import GameKit
import Capacitor

/// Game Center: sesión del jugador, envío de puntuaciones y panel de clasificaciones.
/// Interfaz JS: src/core/gameServices.js.
@objc(GameServicesPlugin)
public class GameServicesPlugin: CAPPlugin, CAPBridgedPlugin, GKGameCenterControllerDelegate {
    public let identifier = "GameServicesPlugin"
    public let jsName = "GameServices"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "signIn", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "submitScore", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "showLeaderboards", returnType: CAPPluginReturnPromise)
    ]

    private var handlerSet = false
    private var pendingSignIn: [CAPPluginCall] = []

    /// Autentica en silencio; Apple solo muestra su pantalla si hace falta (la presentamos nosotros).
    @objc func signIn(_ call: CAPPluginCall) {
        let player = GKLocalPlayer.local
        if handlerSet {
            call.resolve(["authenticated": player.isAuthenticated])
            return
        }
        handlerSet = true
        pendingSignIn.append(call)
        player.authenticateHandler = { [weak self] viewController, error in
            DispatchQueue.main.async {
                guard let self = self else { return }
                if let viewController = viewController {
                    self.bridge?.viewController?.present(viewController, animated: true)
                    return // el handler se vuelve a llamar al terminar
                }
                let ok = GKLocalPlayer.local.isAuthenticated && error == nil
                let calls = self.pendingSignIn
                self.pendingSignIn = []
                calls.forEach { $0.resolve(["authenticated": ok]) }
            }
        }
    }

    /// submitScore({ ids: [String], value: Int })
    @objc func submitScore(_ call: CAPPluginCall) {
        guard GKLocalPlayer.local.isAuthenticated else {
            call.reject("Not signed in to Game Center")
            return
        }
        guard let ids = call.getArray("ids", String.self), !ids.isEmpty, let value = call.getInt("value") else {
            call.reject("ids and value are required")
            return
        }
        Task {
            do {
                try await GKLeaderboard.submitScore(value, context: 0, player: GKLocalPlayer.local, leaderboardIDs: ids)
                call.resolve()
            } catch {
                call.reject(error.localizedDescription)
            }
        }
    }

    @objc func showLeaderboards(_ call: CAPPluginCall) {
        guard GKLocalPlayer.local.isAuthenticated else {
            call.reject("Not signed in to Game Center")
            return
        }
        DispatchQueue.main.async {
            let vc = GKGameCenterViewController(state: .leaderboards)
            vc.gameCenterDelegate = self
            self.bridge?.viewController?.present(vc, animated: true)
            call.resolve()
        }
    }

    public func gameCenterViewControllerDidFinish(_ gameCenterViewController: GKGameCenterViewController) {
        gameCenterViewController.dismiss(animated: true)
    }
}
