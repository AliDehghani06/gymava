package com.alidehghani.gymava;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/**
 * Handles midnight day rollover and system date/time change alarms for the StepService.
 */
public class StepAlarmReceiver extends BroadcastReceiver {
    public static final String ACTION_MIDNIGHT_ROLLOVER = "com.alidehghani.gymava.MIDNIGHT_ROLLOVER";

    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null) return;
        String action = intent.getAction();
        if (ACTION_MIDNIGHT_ROLLOVER.equals(action)
                || Intent.ACTION_TIME_CHANGED.equals(action)
                || Intent.ACTION_DATE_CHANGED.equals(action)
                || Intent.ACTION_TIMEZONE_CHANGED.equals(action)) {
            final PendingResult pending = goAsync();
            final Context app = context.getApplicationContext();
            new Thread(() -> {
                try {
                    StepService.performDayCheck(app);
                    StepService.scheduleMidnightAlarm(app);
                } finally {
                    pending.finish();
                }
            }, "gymava-step-rollover").start();
        }
    }
}
