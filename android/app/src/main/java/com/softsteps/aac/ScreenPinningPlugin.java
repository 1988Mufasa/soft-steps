package com.softsteps.aac;

import android.app.Activity;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Best-effort Android screen pinning via startLockTask / stopLockTask.
 * Requires the user (or Device Owner policy) to allow App Pinning.
 * No new permissions. Not MDM kiosk by itself.
 */
@CapacitorPlugin(name = "ScreenPinning")
public class ScreenPinningPlugin extends Plugin {

    @PluginMethod
    public void startLockTask(PluginCall call) {
        Activity activity = getActivity();
        if (activity == null) {
            call.reject("No activity");
            return;
        }
        try {
            activity.startLockTask();
            JSObject ret = new JSObject();
            ret.put("ok", true);
            call.resolve(ret);
        } catch (Exception e) {
            JSObject ret = new JSObject();
            ret.put("ok", false);
            ret.put("message", e.getMessage() != null ? e.getMessage() : "startLockTask failed");
            call.resolve(ret);
        }
    }

    @PluginMethod
    public void stopLockTask(PluginCall call) {
        Activity activity = getActivity();
        if (activity == null) {
            call.reject("No activity");
            return;
        }
        try {
            activity.stopLockTask();
            JSObject ret = new JSObject();
            ret.put("ok", true);
            call.resolve(ret);
        } catch (Exception e) {
            JSObject ret = new JSObject();
            ret.put("ok", false);
            ret.put("message", e.getMessage() != null ? e.getMessage() : "stopLockTask failed");
            call.resolve(ret);
        }
    }

    @PluginMethod
    public void requestGuidedAccessSession(PluginCall call) {
        // iOS-only API — Android uses startLockTask instead.
        JSObject ret = new JSObject();
        ret.put("ok", false);
        ret.put("supported", false);
        ret.put("message", "Guided Access is iOS-only. Use startLockTask on Android.");
        call.resolve(ret);
    }
}
