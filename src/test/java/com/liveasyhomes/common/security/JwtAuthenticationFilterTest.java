package com.liveasyhomes.common.security;

import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.liveasyhomes.auth.UserAccountRepository;
import jakarta.servlet.ServletException;
import java.io.IOException;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

class JwtAuthenticationFilterTest {

  @Test
  void visitRequestDoesNotParseTheApplicationJwt() throws ServletException, IOException {
    JwtService jwt = mock(JwtService.class);
    JwtAuthenticationFilter filter = new JwtAuthenticationFilter(jwt, mock(UserAccountRepository.class));
    MockHttpServletRequest request = new MockHttpServletRequest("POST", "/api/visits/request");
    request.setContextPath("/liveasyhomes");
    request.setRequestURI("/liveasyhomes/api/visits/request");
    request.addHeader("Authorization", "Bearer firebase-id-token");

    MockFilterChain chain = new MockFilterChain();
    filter.doFilter(request, new MockHttpServletResponse(), chain);

    verify(jwt, never()).parse(anyString());
    assertNotNull(chain.getRequest());
  }

  @Test
  void adminRequestStillParsesTheApplicationJwt() throws ServletException, IOException {
    JwtService jwt = mock(JwtService.class);
    when(jwt.parse(anyString())).thenThrow(new IllegalArgumentException("not an application token"));
    JwtAuthenticationFilter filter = new JwtAuthenticationFilter(jwt, mock(UserAccountRepository.class));
    MockHttpServletRequest request = new MockHttpServletRequest("POST", "/api/properties");
    request.addHeader("Authorization", "Bearer application-jwt");

    MockFilterChain chain = new MockFilterChain();
    filter.doFilter(request, new MockHttpServletResponse(), chain);

    verify(jwt).parse("application-jwt");
    assertNotNull(chain.getRequest());
  }
}
