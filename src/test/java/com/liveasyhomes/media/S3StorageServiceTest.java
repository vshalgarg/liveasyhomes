package com.liveasyhomes.media;

import static org.junit.jupiter.api.Assertions.assertEquals;

import org.junit.jupiter.api.Test;

class S3StorageServiceTest {

  @Test
  void usesTheEndpointAndBucketWhenThePublicBaseIsLocal() {
    String url = S3StorageService.objectUrl(
        "http://localhost:8080",
        "https://objectstore.e2enetworks.net",
        "liveasy-homes-prod",
        "ap-south-1",
        "properties/f78d8c99-2e1b-47fe-8e16-7df324e91176/e7db1300-01a2-47f2-92b0-60973cad280d.jpg"
    );

    assertEquals(
        "https://objectstore.e2enetworks.net/liveasy-homes-prod/properties/f78d8c99-2e1b-47fe-8e16-7df324e91176/e7db1300-01a2-47f2-92b0-60973cad280d.jpg",
        url
    );
  }

  @Test
  void usesAnExplicitPublicBaseWhenItIsNotLocal() {
    String url = S3StorageService.objectUrl(
        "https://objectstore.e2enetworks.net/liveasy-homes-prod/",
        "https://objectstore.e2enetworks.net",
        "liveasy-homes-prod",
        "ap-south-1",
        "properties/home/photo.jpg"
    );

    assertEquals("https://objectstore.e2enetworks.net/liveasy-homes-prod/properties/home/photo.jpg", url);
  }

  @Test
  void usesTheAmazonHostOnlyWhenNoEndpointIsConfigured() {
    String url = S3StorageService.objectUrl(
        "",
        "",
        "liveasy-homes-prod",
        "ap-south-1",
        "properties/home/photo.jpg"
    );

    assertEquals(
        "https://liveasy-homes-prod.s3.ap-south-1.amazonaws.com/properties/home/photo.jpg",
        url
    );
  }
}
