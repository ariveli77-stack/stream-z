package app.streams.player;

import android.app.PictureInPictureParams;
import android.content.Intent;
import android.content.res.Configuration;
import android.os.Build;
import android.os.Bundle;
import android.util.Rational;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    static volatile MainActivity instance;
    private volatile boolean pipWanted = false;

    public class Native {
        @JavascriptInterface
        public void setPip(boolean v) { pipWanted = v; }

        @JavascriptInterface
        public void enter() { runOnUiThread(new Runnable() { public void run() { enterPip(); } }); }

        /* état du lecteur (JSON) : alimente la notification, l'écran verrouillé, le Now Bar Samsung et les widgets */
        @JavascriptInterface
        public void state(String json) { PlayService.update(getApplicationContext(), json); }

        /* rafraîchissement adaptatif : 120 Hz pendant les gestes, 60 Hz au repos */
        @JavascriptInterface
        public void hz(final boolean high) {
            runOnUiThread(new Runnable() {
                public void run() {
                    try {
                        WindowManager.LayoutParams lp = getWindow().getAttributes();
                        lp.preferredRefreshRate = high ? 120f : 60f;
                        getWindow().setAttributes(lp);
                    } catch (Exception e) { }
                }
            });
        }

        @JavascriptInterface
        public void bg(boolean on, String title) { }
    }

    void js(final String code) {
        runOnUiThread(new Runnable() {
            public void run() {
                try {
                    if (getBridge() != null && getBridge().getWebView() != null) {
                        getBridge().getWebView().evaluateJavascript(code, null);
                    }
                } catch (Exception e) { }
            }
        });
    }

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        instance = this;
        getBridge().getWebView().addJavascriptInterface(new Native(), "StreamzNative");
        getBridge().getWebView().getSettings().setMediaPlaybackRequiresUserGesture(false);
        if (Build.VERSION.SDK_INT >= 33) {
            try { requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, 7); } catch (Exception e) { }
        }
    }

    private void enterPip() {
        if (Build.VERSION.SDK_INT >= 26) {
            try {
                enterPictureInPictureMode(new PictureInPictureParams.Builder().setAspectRatio(new Rational(16, 9)).build());
            } catch (Exception e) { }
        }
    }

    @Override
    public void onUserLeaveHint() {
        super.onUserLeaveHint();
        if (pipWanted) enterPip();
    }

    /* la lecture continue quand l'application passe en arrière-plan ou que l'écran s'éteint */
    private void keepAlive() {
        try {
            if (PlayService.playing && getBridge() != null && getBridge().getWebView() != null) {
                getBridge().getWebView().onResume();
                getBridge().getWebView().resumeTimers();
            }
        } catch (Exception e) { }
    }

    @Override
    public void onPause() {
        super.onPause();
        keepAlive();
    }

    @Override
    public void onStop() {
        super.onStop();
        keepAlive();
    }

    @Override
    public void onDestroy() {
        if (instance == this) instance = null;
        super.onDestroy();
    }

    @Override
    public void onPictureInPictureModeChanged(boolean isInPictureInPictureMode, Configuration newConfig) {
        super.onPictureInPictureModeChanged(isInPictureInPictureMode, newConfig);
        js("document.body.classList.toggle('pip'," + isInPictureInPictureMode + ")");
    }
}
