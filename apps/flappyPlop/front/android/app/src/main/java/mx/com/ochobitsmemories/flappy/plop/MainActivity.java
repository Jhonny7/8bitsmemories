package mx.com.ochobitsmemories.flappy.plop;

import com.getcapacitor.BridgeActivity;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.ViewGroup;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowCompat;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        View content = findViewById(android.R.id.content);
        ViewCompat.setOnApplyWindowInsetsListener(content, (view, windowInsets) -> {
            Insets safe = windowInsets.getInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout());
            Insets keyboard = windowInsets.getInsets(WindowInsetsCompat.Type.ime());
            int bottom = Math.max(safe.bottom, keyboard.bottom);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.VANILLA_ICE_CREAM) {
                View webView = getBridge().getWebView();
                ViewGroup.MarginLayoutParams layout = (ViewGroup.MarginLayoutParams) webView.getLayoutParams();
                if (layout.leftMargin != safe.left || layout.topMargin != safe.top || layout.rightMargin != safe.right || layout.bottomMargin != bottom) {
                    layout.setMargins(safe.left, safe.top, safe.right, bottom);
                    webView.setLayoutParams(layout);
                }
            } else {
                view.setPadding(safe.left, safe.top, safe.right, bottom);
            }
            return WindowInsetsCompat.CONSUMED;
        });
        ViewCompat.requestApplyInsets(content);
    }
}
