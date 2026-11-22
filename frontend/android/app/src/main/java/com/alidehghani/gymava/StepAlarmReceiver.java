package com.alidehghani.gymava;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.PowerManager;

/**
 * Handles midnight day rollover, watchdog heartbeat, service restart,
 * and system date/time change broadcasts for the StepService.
 */
public class StepAlarmReceiver extends BroadcastReceiver {
    public static final String ACTION_MIDNIGHT_ROLLOVER = "com.alidehghani.gymava.MIDNIGHT_ROLLOVER";
    public static final String ACTION_RESTART_STEP_SERVICE = "com.alidehghani.gymava.RESTART_STEP_SERVICE";
    public static final String ACTION_STEP_WATCHDOG = "com.alidehghani.gymava.STEP_WATCHDOG";

    @Override
    public void onReceive(Context context, Intent intent) {
        if (context == null || intent == null) return;
        String action = intent.getAction();

        final PendingResult pending = goAsync();
        final Context app = context.getApplicationContext();

        new Thread(() -> {
            PowerManager.WakeLock wakeLock = null;
            try {
                PowerManager pm = (PowerManager) app.getSystemService(Context.POWER_SERVICE);
                if (pm != null) {
                    wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "gymava:step-receiver-wake");
                    wakeLock.acquire(5000); // 5 sec max timeout
                }

                // Check calendar date change and rollover
                StepService.performDayCheck(app);

                // If user has background tracking enabled and sensor permission is granted,
                // ensure the foreground service is active
                if (StepService.isServiceEnabled(app) && StepService.hasRecognitionPermission(app)) {
                    if (!StepService.isRunning()) {
                        StepService.start(app);
                    }
                }

                // Reschedule alarms for upcoming midnight and periodic watchdog
                StepService.scheduleMidnightAlarm(app);
                StepService.scheduleWatchdogAlarm(app);

            } catch (Exception ignored) {
            } finally {
                if (wakeLock != null && wakeLock.isHeld()) {
                    try { wakeLock.release(); } catch (Exception ignored) {}
                }
                pending.finish();
            }
        }, "gymava-step-receiver").start();
    }
}
