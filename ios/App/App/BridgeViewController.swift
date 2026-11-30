import UIKit
import Capacitor

/// Controlador del puente de Capacitor que registra los plugins locales de la app.
class BridgeViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(GameServicesPlugin())
    }
}
