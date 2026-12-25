package gr.tradebot.app;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.hardware.biometrics.BiometricManager;
import android.hardware.biometrics.BiometricPrompt;
import android.os.Build;
import android.os.Bundle;
import android.os.CancellationSignal;

import org.json.JSONObject;

/** Gives the Lab app on the same phone the read-only connection and the PAPER keys, after his yes (and his fingerprint, if the lock is on).
 *  The manifest lets only apps signed with the same key open this. Nothing goes over the internet. */
public class Share extends Activity {
    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        setResult(RESULT_CANCELED);
        if (!"gr.tradebot.lab".equals(getCallingPackage())) {
            finish();
            return;
        }
        if (Vault.load(this).optString("token").isEmpty()) {
            new AlertDialog.Builder(this).setTitle("Nothing to share yet").setMessage("Open the Trading Bot app once, then try again in the Lab.")
                    .setPositiveButton("OK", null).setOnDismissListener(d -> finish()).show();
            return;
        }
        if (Vault.prefs(this).getBoolean("lock", false)) unlock();
        else question();
    }

    private void question() {
        new AlertDialog.Builder(this).setTitle("Connect the Lab app?")
                .setMessage("It gets the read-only GitHub access and the paper keys of this app. The Lab only reads. It cannot place an order.")
                .setPositiveButton("Connect", (d, w) -> give()).setNegativeButton("No", null).setOnDismissListener(d -> finish()).show();
    }

    private void unlock() {
        BiometricPrompt.Builder p = new BiometricPrompt.Builder(this).setTitle("Unlock Trading Bot");
        if (Build.VERSION.SDK_INT >= 30) p.setAllowedAuthenticators(BiometricManager.Authenticators.BIOMETRIC_STRONG | BiometricManager.Authenticators.DEVICE_CREDENTIAL);
        else p.setDeviceCredentialAllowed(true);
        p.build().authenticate(new CancellationSignal(), getMainExecutor(), new BiometricPrompt.AuthenticationCallback() {
            @Override
            public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult r) {
                question();
            }

            @Override
            public void onAuthenticationError(int code, CharSequence msg) {
                finish();
            }
        });
    }

    private void give() {
        try {
            JSONObject v = Vault.load(this), o = new JSONObject();
            boolean paper = v.optString("akid").startsWith("PK");
            o.put("tb_token", v.optString("token")).put("tb_repo", v.optString("repo")).put("tb_akid", paper ? v.optString("akid") : "").put("tb_asec", paper ? v.optString("asec") : "");
            setResult(RESULT_OK, new Intent().putExtra("settings", o.toString()));
        } catch (Exception ignored) {
            // the Lab says that nothing arrived
        }
    }
}
