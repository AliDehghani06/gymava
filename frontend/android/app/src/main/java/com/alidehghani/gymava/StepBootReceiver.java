package com.alidehghani.gymava;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.PowerManager;

/**
 * Automatically restarts the StepService when the device boots up or when the app is updated.
 */
public class StepBootReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        if (context == null || intent == null) return;
        final Context app = context.getApplicationContext();
        final PendingResult pending = goAsync();

        new Thread(() -> {
            PowerManager.WakeLock wakeLock = null;
            try {
                PowerManager pm = (PowerManager) app.getSystemService(Context.POWER_SERVICE);
                if (pm != null) {
                    wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "gymava:step-boot-wake");
                    wakeLock.acquire(5000);
                }
                StepService.onBootOrPackageReplaced(app);
                StepService.scheduleMidnightAlarm(app);
                StepService.scheduleWatchdogAlarm(app);
            } catch (Exception ignored) {
            } finally {
                if (wakeLock != null && wakeLock.isHeld()) {
                    try { wakeLock.release(); } catch (Exception ignored) {}
                }
                pending.finish();
            }
        }, "gymava-step-boot").start();
    }
}
