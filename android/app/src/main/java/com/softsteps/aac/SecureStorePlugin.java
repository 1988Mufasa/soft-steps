package com.softsteps.aac;

import android.app.Activity;
import android.os.Build;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.AtomicFile;
import android.util.Base64;
import android.view.WindowManager;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.security.KeyStore;
import java.security.SecureRandom;
import java.util.Arrays;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

/**
 * Holds the 256-bit at-rest data key, wrapped by a non-exportable Android Keystore key.
 * The wrapped key lives in no-backup storage. Existing keys are never overwritten.
 */
@CapacitorPlugin(name = "SecureStore")
public class SecureStorePlugin extends Plugin {

    private static final String KEYSTORE = "AndroidKeyStore";
    private static final String ALIAS_PREFIX = "softsteps.wrap.";
    private static final int IV_BYTES = 12;
    private static final Object LOCK = new Object();
    // UI thread only.
    private boolean privacyWanted = false;
    private boolean paused = false;

    private String keyId(PluginCall call) {
        String id = call.getString("id");
        return id != null && id.matches("[a-z0-9-]{1,64}") ? id : null;
    }

    private File wrappedFile(String id) {
        return new File(getContext().getNoBackupFilesDir(), "softsteps-key-" + id + ".bin");
    }

    private KeyStore keyStore() throws Exception {
        KeyStore ks = KeyStore.getInstance(KEYSTORE);
        ks.load(null);
        return ks;
    }

    /** Returns null only when the key is definitely absent. */
    private byte[] read(String id) throws Exception {
        File file = wrappedFile(id);
        if (!file.exists()) return null;
        SecretKey wrap = (SecretKey) keyStore().getKey(ALIAS_PREFIX + id, null);
        if (wrap == null) return null;
        byte[] blob = new AtomicFile(file).readFully();
        if (blob.length <= IV_BYTES) throw new IllegalStateException("Corrupt key file");
        Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
        cipher.init(Cipher.DECRYPT_MODE, wrap, new GCMParameterSpec(128, blob, 0, IV_BYTES));
        return cipher.doFinal(blob, IV_BYTES, blob.length - IV_BYTES);
    }

    private byte[] create(String id) throws Exception {
        File file = wrappedFile(id);
        if (file.exists()) throw new IllegalStateException("Key file already exists");

        KeyGenerator gen = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, KEYSTORE);
        gen.init(
            new KeyGenParameterSpec.Builder(
                ALIAS_PREFIX + id,
                KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT
            )
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                .setKeySize(256)
                .build()
        );
        SecretKey wrap = gen.generateKey();

        byte[] dataKey = new byte[32];
        new SecureRandom().nextBytes(dataKey);
        Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
        cipher.init(Cipher.ENCRYPT_MODE, wrap);
        byte[] iv = cipher.getIV();
        if (iv.length != IV_BYTES) throw new IllegalStateException("Unexpected IV length");
        byte[] sealed = cipher.doFinal(dataKey);

        AtomicFile out = new AtomicFile(file);
        FileOutputStream stream = out.startWrite();
        try {
            stream.write(iv);
            stream.write(sealed);
            out.finishWrite(stream);
        } catch (Exception e) {
            out.failWrite(stream);
            throw e;
        }
        byte[] check = read(id);
        if (check == null || !Arrays.equals(check, dataKey)) {
            throw new IllegalStateException("Key did not persist");
        }
        return dataKey;
    }

    private void resolveKey(PluginCall call, byte[] key) {
        JSObject ret = new JSObject();
        ret.put("found", key != null);
        if (key != null) {
            ret.put("key", Base64.encodeToString(key, Base64.NO_WRAP));
            Arrays.fill(key, (byte) 0);
        }
        call.resolve(ret);
    }

    @PluginMethod
    public void getKey(PluginCall call) {
        String id = keyId(call);
        if (id == null) {
            call.reject("Invalid key id");
            return;
        }
        try {
            synchronized (LOCK) {
                resolveKey(call, read(id));
            }
        } catch (Exception e) {
            call.reject("Keystore read failed");
        }
    }

    @PluginMethod
    public void getOrCreateKey(PluginCall call) {
        String id = keyId(call);
        if (id == null) {
            call.reject("Invalid key id");
            return;
        }
        try {
            synchronized (LOCK) {
                byte[] key = read(id);
                resolveKey(call, key != null ? key : create(id));
            }
        } catch (Exception e) {
            call.reject("Keystore unavailable");
        }
    }

    /**
     * Android 13+ hides recents previews app-wide (MainActivity). Older versions have no
     * recents-only switch, so FLAG_SECURE applies while a grown-up session is open.
     */
    @PluginMethod
    public void setPrivacyScreen(PluginCall call) {
        final boolean enabled = Boolean.TRUE.equals(call.getBoolean("enabled", false));
        final Activity activity = getActivity();
        if (activity == null) {
            call.reject("No activity");
            return;
        }
        activity.runOnUiThread(() -> {
            privacyWanted = enabled;
            boolean applied = true;
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) {
                // Backgrounding ends the session; keep the flag until resume so the
                // recents snapshot is still covered.
                if (enabled || !paused) applyFlagSecure(activity);
                applied = enabled;
            }
            JSObject ret = new JSObject();
            ret.put("applied", applied);
            call.resolve(ret);
        });
    }

    private void applyFlagSecure(Activity activity) {
        if (privacyWanted) {
            activity.getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        } else {
            activity.getWindow().clearFlags(WindowManager.LayoutParams.FLAG_SECURE);
        }
    }

    @Override
    protected void handleOnPause() {
        paused = true;
    }

    @Override
    protected void handleOnResume() {
        paused = false;
        Activity activity = getActivity();
        if (activity != null && Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) {
            applyFlagSecure(activity);
        }
    }
}
