package com.pixel.applock.admin;

import android.app.admin.DeviceAdminReceiver;
import android.app.admin.DevicePolicyManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.os.UserManager;

public class PixelDeviceAdminReceiver extends DeviceAdminReceiver {

    @Override
    public void onEnabled(Context context, Intent intent) {
        super.onEnabled(context, intent);
        enforceHardenedPolicies(context);
    }

    public static void enforceHardenedPolicies(Context context) {
        DevicePolicyManager dpm = context.getSystemService(DevicePolicyManager.class);
        if (dpm == null) return;
        ComponentName admin = new ComponentName(context, PixelDeviceAdminReceiver.class);

        if (!dpm.isDeviceOwnerApp(context.getPackageName())) return;

        // Block uninstalling Pixel App Lock and clearing app data
        dpm.setUninstallBlocked(admin, context.getPackageName(), true);
        dpm.addUserRestriction(admin, UserManager.DISALLOW_UNINSTALL_APPS);
        dpm.addUserRestriction(admin, UserManager.DISALLOW_APPS_CONTROL);

        // Block common Android bypass routes (Safe Mode, ADB, Factory Reset, extra users)
        dpm.addUserRestriction(admin, UserManager.DISALLOW_SAFE_BOOT);
        dpm.addUserRestriction(admin, UserManager.DISALLOW_DEBUGGING_FEATURES);
        dpm.addUserRestriction(admin, UserManager.DISALLOW_FACTORY_RESET);
        dpm.addUserRestriction(admin, UserManager.DISALLOW_ADD_USER);
    }
}
