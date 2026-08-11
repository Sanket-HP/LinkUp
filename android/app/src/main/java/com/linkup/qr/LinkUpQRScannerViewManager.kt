package com.linkup.qr

import com.facebook.react.uimanager.SimpleViewManager
import com.facebook.react.uimanager.ThemedReactContext
import com.facebook.react.uimanager.annotations.ReactProp

class LinkUpQRScannerViewManager : SimpleViewManager<LinkUpQRScannerView>() {

    override fun getName(): String {
        return "LinkUpQRScannerView"
    }

    override fun createViewInstance(reactContext: ThemedReactContext): LinkUpQRScannerView {
        return LinkUpQRScannerView(reactContext)
    }

    override fun getExportedCustomDirectEventTypeConstants(): MutableMap<String, Any> {
        return mutableMapOf(
            "onQRScanned" to mutableMapOf("registrationName" to "onQRScanned"),
            "onCameraError" to mutableMapOf("registrationName" to "onCameraError")
        )
    }

    @ReactProp(name = "torch")
    fun setTorch(view: LinkUpQRScannerView, torch: Boolean) {
        view.setTorch(torch)
    }

    @ReactProp(name = "active")
    fun setActive(view: LinkUpQRScannerView, active: Boolean) {
        view.setScannerActive(active)
    }
}
