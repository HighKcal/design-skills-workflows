import com.android.apksig.ApkSigner;
import com.android.apksig.ApkVerifier;
import java.io.File;
import java.security.KeyStore;
import java.security.PrivateKey;
import java.security.cert.X509Certificate;
import java.util.List;

/** Sign a freshly built local test package and verify it for API 35. */
public final class SignTrial {
    public static void main(String[] args) throws Exception {
        var password = System.getenv("TRIAL_STORE").toCharArray();
        var store = KeyStore.getInstance(new File(args[0]), password);
        var certificate = (X509Certificate) store.getCertificate("trial");
        var key = (PrivateKey) store.getKey("trial", password);
        var signer = new ApkSigner.SignerConfig.Builder("trial", key, List.of(certificate)).build();
        var destination = new File(args[2]);
        new ApkSigner.Builder(List.of(signer))
            .setInputApk(new File(args[1]))
            .setOutputApk(destination)
            .setMinSdkVersion(35)
            .setV2SigningEnabled(true)
            .setV3SigningEnabled(true)
            .setV4SigningEnabled(false)
            .build().sign();
        var result = new ApkVerifier.Builder(destination)
            .setMinCheckedPlatformVersion(35)
            .setMaxCheckedPlatformVersion(35)
            .build().verify();
        if (!result.isVerified() || !result.isVerifiedUsingV3Scheme()
                || !result.getSignerCertificates().equals(List.of(certificate))) {
            throw new IllegalStateException("Trial package verification failed: " + result.getAllErrors());
        }
        System.out.println("Verified APK signature for API 35");
    }
}
