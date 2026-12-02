package com.liveasyhomes.common.security;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.google.firebase.auth.AuthErrorCode;
import com.google.firebase.auth.FirebaseAuth;
import com.google.firebase.auth.FirebaseAuthException;
import com.google.firebase.auth.FirebaseToken;
import com.liveasyhomes.common.config.AppProperties;
import java.util.Base64;
import org.junit.jupiter.api.Test;

class FirebaseAdminAuthProviderTest {

  @Test
  void mapsAnExpiredFirebaseToken() throws Exception {
    FirebaseAuth auth = mock(FirebaseAuth.class);
    FirebaseAuthException expired = mock(FirebaseAuthException.class);
    when(expired.getAuthErrorCode()).thenReturn(AuthErrorCode.EXPIRED_ID_TOKEN);
    when(auth.verifyIdToken("expired-token")).thenThrow(expired);

    FirebaseAdminAuthProvider provider = provider(auth);

    FirebaseTokenRejectedException error = assertThrows(
        FirebaseTokenRejectedException.class,
        () -> provider.verify("expired-token")
    );
    assertEquals(FirebaseTokenRejectedException.Kind.EXPIRED, error.kind());
  }

  @Test
  void mapsAnInvalidFirebaseToken() throws Exception {
    FirebaseAuth auth = mock(FirebaseAuth.class);
    FirebaseAuthException invalid = mock(FirebaseAuthException.class);
    when(invalid.getAuthErrorCode()).thenReturn(AuthErrorCode.INVALID_ID_TOKEN);
    when(auth.verifyIdToken("bad-token")).thenThrow(invalid);

    FirebaseTokenRejectedException error = assertThrows(
        FirebaseTokenRejectedException.class,
        () -> provider(auth).verify("bad-token")
    );
    assertEquals(FirebaseTokenRejectedException.Kind.INVALID, error.kind());
  }

  @Test
  void returnsTheDecodedTokenWhenFirebaseAcceptsIt() throws Exception {
    FirebaseAuth auth = mock(FirebaseAuth.class);
    FirebaseToken decoded = mock(FirebaseToken.class);
    when(auth.verifyIdToken("good-token")).thenReturn(decoded);

    assertEquals(decoded, provider(auth).verify("good-token"));
  }

  @Test
  void reportsThatVerificationIsUnavailableWithoutAProject() {
    FirebaseAdminAuthProvider provider = new FirebaseAdminAuthProvider(new AppProperties(), null);

    FirebaseTokenRejectedException error = assertThrows(
        FirebaseTokenRejectedException.class,
        () -> provider.verify("any-token")
    );
    assertEquals(FirebaseTokenRejectedException.Kind.UNAVAILABLE, error.kind());
  }

  @Test
  void mapsARevokedFirebaseTokenSeparatelyFromExpiry() throws Exception {
    FirebaseAuth auth = mock(FirebaseAuth.class);
    FirebaseAuthException revoked = mock(FirebaseAuthException.class);
    when(revoked.getAuthErrorCode()).thenReturn(AuthErrorCode.REVOKED_ID_TOKEN);
    when(auth.verifyIdToken("revoked-token")).thenThrow(revoked);

    FirebaseTokenRejectedException error = assertThrows(
        FirebaseTokenRejectedException.class,
        () -> provider(auth).verify("revoked-token")
    );
    assertEquals(FirebaseTokenRejectedException.Kind.REVOKED, error.kind());
  }

  @Test
  void doesNotTreatAnUnknownFirebaseFailureAsExpiry() throws Exception {
    FirebaseAuth auth = mock(FirebaseAuth.class);
    FirebaseAuthException unknown = mock(FirebaseAuthException.class);
    when(unknown.getAuthErrorCode()).thenReturn(null);
    when(unknown.getMessage()).thenReturn("Authentication token has expired.");
    when(auth.verifyIdToken("odd-token")).thenThrow(unknown);

    FirebaseTokenRejectedException error = assertThrows(
        FirebaseTokenRejectedException.class,
        () -> provider(auth).verify("odd-token")
    );
    assertEquals(FirebaseTokenRejectedException.Kind.INVALID, error.kind());
  }

  @Test
  void reportsCertificateFetchFailureAsUnavailable() throws Exception {
    FirebaseAuth auth = mock(FirebaseAuth.class);
    FirebaseAuthException failure = mock(FirebaseAuthException.class);
    when(failure.getAuthErrorCode()).thenReturn(AuthErrorCode.CERTIFICATE_FETCH_FAILED);
    when(auth.verifyIdToken("any-token")).thenThrow(failure);

    FirebaseTokenRejectedException error = assertThrows(
        FirebaseTokenRejectedException.class,
        () -> provider(auth).verify("any-token")
    );
    assertEquals(FirebaseTokenRejectedException.Kind.UNAVAILABLE, error.kind());
  }

  @Test
  void rejectsAServiceAccountFromAnotherProject() {
    FirebaseTokenRejectedException error = assertThrows(
        FirebaseTokenRejectedException.class,
        () -> FirebaseAdminAuthProvider.requireMatchingProject("other-project", "liveasyhomes")
    );
    assertEquals(FirebaseTokenRejectedException.Kind.UNAVAILABLE, error.kind());
  }

  @Test
  void readsOnlyTheExpiryClaimFromAToken() {
    String payload = Base64.getUrlEncoder().withoutPadding().encodeToString(
        "{\"sub\":\"uid\",\"phone_number\":\"+919876543210\",\"exp\":1893456000}".getBytes()
    );
    String jwt = "header." + payload + ".signature";

    assertEquals(1893456000L, FirebaseAdminAuthProvider.expirationSeconds(jwt));
  }

  private static FirebaseAdminAuthProvider provider(FirebaseAuth auth) {
    AppProperties properties = new AppProperties();
    properties.getFirebase().setProjectId("liveasyhomes");
    return new FirebaseAdminAuthProvider(properties, token -> auth.verifyIdToken(token));
  }
}
