package com.softsteps.aac;

import android.app.Activity;
import android.app.ActivityManager;
import android.content.Context;
import android.os.Build;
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
            boolean pinned = isLockTaskActive(activity);
            JSObject ret = new JSObject();
            ret.put("ok", pinned);
            if (!pinned) {
                ret.put(
                    "message",
                    "Android did not enter lock-task / screen pin. Turn on App pinning, then pin Soft Steps. In-app strict lock stays on."
                );
            }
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

    /** True only when the OS reports pinned or locked — startLockTask() not throwing is not enough. */
    private boolean isLockTaskActive(Activity activity) {
        ActivityManager am = (ActivityManager) activity.getSystemService(Context.ACTIVITY_SERVICE);
        if (am == null) return false;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            int state = am.getLockTaskModeState();
            return state == ActivityManager.LOCK_TASK_MODE_LOCKED
                || state == ActivityManager.LOCK_TASK_MODE_PINNED;
        }
        return am.isInLockTaskMode();
    }
}
