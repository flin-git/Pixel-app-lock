package com.pixel.applock.admin;

import android.accessibilityservice.AccessibilityService;
import android.content.Intent;
import android.view.accessibility.AccessibilityEvent;
import com.pixel.applock.MainActivity;
import java.util.Arrays;
import java.util.HashSet;
import java.util.Set;

public class PixelAppLockService extends AccessibilityService {

    private static final Set<String> PROTECTED_PACKAGES = new HashSet<>(Arrays.asList(
        "com.android.settings",
        "com.android.vending",
        "com.google.android.packageinstaller",
        "com.google.android.apps.walletnfcrel",
        "com.google.android.apps.photos",
        "com.google.android.apps.authenticator2",
        "com.google.android.apps.passwords",
        "com.google.android.apps.messaging"
    ));

    @Override
    public void onAccessibilityEvent(AccessibilityEvent event) {
        if (event == null || event.getEventType() != AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) return;
        CharSequence pkgName = event.getPackageName();
        if (pkgName == null) return;
        String pkg = pkgName.toString();
        if (pkg.equals(getPackageName())) return;

        if (PROTECTED_PACKAGES.contains(pkg)) {
            Intent lockIntent = new Intent(this, MainActivity.class);
            lockIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            lockIntent.putExtra("locked_package", pkg);
            startActivity(lockIntent);
        }
    }

    @Override
    public void onInterrupt() {
        // Keep service bound and ready
    }
}
