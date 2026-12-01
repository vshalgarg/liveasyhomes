package com.liveasyhomes.common.config;

import com.liveasyhomes.common.security.JwtService;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

/** Stops a production process that is still using local development settings. */
@Component
@Profile("prod")
public class ProductionGuard implements ApplicationRunner {

  private final AppProperties properties;
  private final String databaseUsername;
  private final String databasePassword;

  public ProductionGuard(
      AppProperties properties,
      @Value("${spring.datasource.username:}") String databaseUsername,
      @Value("${spring.datasource.password:}") String databasePassword
  ) {
    this.properties = properties;
    this.databaseUsername = databaseUsername;
    this.databasePassword = databasePassword;
  }

  @Override
  public void run(ApplicationArguments args) {
    List<String> problems = new ArrayList<>();
    String jwt = properties.getJwt().getSecret();
    if (jwt == null || jwt.getBytes(java.nio.charset.StandardCharsets.UTF_8).length < 32
        || JwtService.DEV_SECRET.equals(jwt)) {
      problems.add("Set JWT_SECRET to a unique value of at least 32 bytes.");
    }
    if (properties.getOtp().isExposeInResponse()) {
      problems.add("Set OTP_EXPOSE=false.");
    }
    if (!problems.isEmpty()) {
      throw new IllegalStateException("Refusing to start in production: " + String.join(" ", problems));
    }
  }

  private static boolean corsIsPublicHttps(String origins) {
    if (origins == null || origins.isBlank()) {
      return false;
    }
    for (String origin : origins.split(",")) {
      String value = origin.trim();
      if (value.isEmpty() || "*".equals(value) || !value.startsWith("https://")) {
        return false;
      }
      String host = value.substring("https://".length()).toLowerCase();
      if (host.startsWith("localhost") || host.startsWith("127.0.0.1")) {
        return false;
      }
    }
    return true;
  }
}
