package com.liveasyhomes.common.security;

import com.google.auth.oauth2.GoogleCredentials;
import com.google.auth.oauth2.ServiceAccountCredentials;
import com.google.firebase.FirebaseApp;
import com.google.firebase.FirebaseOptions;
import com.google.firebase.auth.AuthErrorCode;
import com.google.firebase.auth.FirebaseAuth;
import com.google.firebase.auth.FirebaseAuthException;
import com.google.firebase.auth.FirebaseToken;
import com.liveasyhomes.common.config.AppProperties;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.util.Base64;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

@Slf4j
@Component
public class FirebaseAdminAuthProvider implements FirebaseIdTokenChecker {

  private static final String APP_NAME = "liveasyhomes";
  private static final Pattern EXP_CLAIM = Pattern.compile("\"exp\"\\s*:\\s*(\\d+)");

  private final AppProperties properties;
  private final FirebaseAuthLookup lookup;
  private volatile FirebaseAuth cached;

  @Autowired
  public FirebaseAdminAuthProvider(AppProperties properties) {
    this(properties, null);
  }

  FirebaseAdminAuthProvider(AppProperties properties, FirebaseAuthLookup lookup) {
    this.properties = properties;
    this.lookup = lookup;
  }

  @Override
  public FirebaseToken verify(String idToken) {
    try {
      if (lookup != null) {
        return lookup.verify(idToken);
      }
      return auth().verifyIdToken(idToken);
    } catch (FirebaseAuthException ex) {
      throw rejected(idToken, ex);
    } catch (IllegalArgumentException ex) {
      log.warn("Firebase ID token rejected: INVALID");
      throw new FirebaseTokenRejectedException(FirebaseTokenRejectedException.Kind.INVALID);
    }
  }

  private FirebaseTokenRejectedException rejected(String idToken, FirebaseAuthException ex) {
    AuthErrorCode code = ex.getAuthErrorCode();
    if (code == AuthErrorCode.EXPIRED_ID_TOKEN) {
      log.warn(
          "Firebase ID token rejected: EXPIRED_ID_TOKEN serverEpochSeconds={} tokenExpSeconds={}",
          Instant.now().getEpochSecond(),
          expirationSeconds(idToken)
      );
      return new FirebaseTokenRejectedException(FirebaseTokenRejectedException.Kind.EXPIRED);
    }
    if (code == AuthErrorCode.REVOKED_ID_TOKEN) {
      log.warn("Firebase ID token rejected: REVOKED_ID_TOKEN");
      return new FirebaseTokenRejectedException(FirebaseTokenRejectedException.Kind.REVOKED);
    }
    if (code == AuthErrorCode.CERTIFICATE_FETCH_FAILED) {
      log.warn("Firebase ID token rejected: CERTIFICATE_FETCH_FAILED");
      return new FirebaseTokenRejectedException(FirebaseTokenRejectedException.Kind.UNAVAILABLE);
    }
    log.warn("Firebase ID token rejected: {}", code == null ? "INVALID" : code.name());
    return new FirebaseTokenRejectedException(FirebaseTokenRejectedException.Kind.INVALID);
  }

  /** Numeric {@code exp} only. The token and the rest of its payload are never logged. */
  static Long expirationSeconds(String jwt) {
    try {
      String[] parts = jwt.split("\\.");
      if (parts.length != 3 || parts[1].length() > 8192) {
        return null;
      }
      String payload = new String(Base64.getUrlDecoder().decode(parts[1]), StandardCharsets.UTF_8);
      Matcher matcher = EXP_CLAIM.matcher(payload);
      if (!matcher.find()) {
        return null;
      }
      return Long.parseLong(matcher.group(1));
    } catch (RuntimeException ex) {
      return null;
    }
  }

  static void requireMatchingProject(String credentialProjectId, String configuredProjectId) {
    if (credentialProjectId == null || credentialProjectId.isBlank()) {
      return;
    }
    if (!credentialProjectId.equals(configuredProjectId)) {
      log.error("Firebase service account project does not match FIREBASE_PROJECT_ID");
      throw new FirebaseTokenRejectedException(FirebaseTokenRejectedException.Kind.UNAVAILABLE);
    }
  }

  @FunctionalInterface
  interface FirebaseAuthLookup {
    FirebaseToken verify(String idToken) throws FirebaseAuthException;
  }

  private FirebaseAuth auth() {
    FirebaseAuth current = cached;
    if (current != null) {
      return current;
    }
    synchronized (this) {
      if (cached != null) {
        return cached;
      }
      cached = FirebaseAuth.getInstance(initialize());
      return cached;
    }
  }

  private FirebaseApp initialize() {
    String projectId = properties.getFirebase().getProjectId();
    if (projectId == null || projectId.isBlank()) {
      log.error("Firebase initialization failed: FIREBASE_PROJECT_ID is missing");

      throw new FirebaseTokenRejectedException(FirebaseTokenRejectedException.Kind.UNAVAILABLE);
    }
    synchronized (FirebaseApp.class) {
      for (FirebaseApp app : FirebaseApp.getApps()) {
        if (APP_NAME.equals(app.getName())) {
          return app;
        }
      }
      try {
        GoogleCredentials credentials = credentials();
        requireMatchingProject(projectIdOf(credentials), projectId);
        FirebaseOptions options = FirebaseOptions.builder()
            .setProjectId(projectId)
            .setCredentials(credentials)
            .build();
        log.info("Firebase Admin initialized for project {}", projectId);
        return FirebaseApp.initializeApp(options, APP_NAME);
      } catch (IOException ex) {
        log.error("Firebase credentials could not be loaded");
        throw new FirebaseTokenRejectedException(FirebaseTokenRejectedException.Kind.UNAVAILABLE);
      }
    }
  }

  private GoogleCredentials credentials() throws IOException {
    String path = properties.getFirebase().getCredentialsPath();
    if (path != null && !path.isBlank()) {
      Path file = Path.of(path);
      if (!Files.isRegularFile(file)) {
        log.error("Firebase credentials file is missing");
        throw new FirebaseTokenRejectedException(FirebaseTokenRejectedException.Kind.UNAVAILABLE);
      }
      try (InputStream input = Files.newInputStream(file)) {
        return GoogleCredentials.fromStream(input);
      }
    }
    return GoogleCredentials.getApplicationDefault();
  }

  private static String projectIdOf(GoogleCredentials credentials) {
    if (credentials instanceof ServiceAccountCredentials account) {
      return account.getProjectId();
    }
    return null;
  }
}
