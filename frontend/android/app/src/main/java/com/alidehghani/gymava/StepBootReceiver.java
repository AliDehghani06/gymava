package com.alidehghani.gymava;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/**
 * Automatically restarts the StepService when the device boots up or when the app is updated.
 */
public class StepBootReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null) return;
        final Context app = context.getApplicationContext();
        final PendingResult pending = goAsync();
        new Thread(() -> {
            try {
                StepService.onBootOrPackageReplaced(app);
            } finally {
                pending.finish();
            }
        }, "gymava-step-boot").start();
    }
}
