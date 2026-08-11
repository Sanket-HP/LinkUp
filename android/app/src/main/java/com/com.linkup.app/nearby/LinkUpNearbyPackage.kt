package com.linkup.app.nearby

import com.facebook.react.ReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.uimanager.ViewManager
import com.linkup.auth.LinkUpAuthModule
import com.linkup.calls.LinkUpCallModule
import com.linkup.notifications.LinkUpNotificationModule
import com.linkup.qr.LinkUpQRScannerViewManager
import com.linkup.storage.LinkUpCryptoModule
import com.linkup.storage.LinkUpSQLiteModule
import com.linkup.storage.LinkUpStorageModule
import com.linkup.transfer.LinkUpFileTransferModule
import java.util.ArrayList

class LinkUpNearbyPackage : ReactPackage {
    override fun createNativeModules(reactContext: ReactApplicationContext): List<NativeModule> {
        val modules = ArrayList<NativeModule>()
        modules.add(LinkUpNearbyModule(reactContext))
        modules.add(LinkUpNotificationModule(reactContext))
        modules.add(LinkUpAuthModule(reactContext))
        modules.add(LinkUpCallModule(reactContext))
        modules.add(LinkUpFileTransferModule(reactContext))
        modules.add(LinkUpStorageModule(reactContext))
        modules.add(LinkUpSQLiteModule(reactContext))
        modules.add(LinkUpCryptoModule(reactContext))
        return modules
    }

    override fun createViewManagers(reactContext: ReactApplicationContext): List<ViewManager<*, *>> {
        val managers = ArrayList<ViewManager<*, *>>()
        managers.add(LinkUpQRScannerViewManager())
        return managers
    }
}
