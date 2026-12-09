package com.liveasyhomes.property;

import com.liveasyhomes.common.config.AppProperties;
import com.liveasyhomes.media.S3StorageService;
import com.liveasyhomes.property.dto.AmenityResponse;
import com.liveasyhomes.property.dto.PhotoResponse;
import com.liveasyhomes.property.dto.PropertyResponse;
import java.util.Comparator;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class PropertyMapper {

  private final AppProperties properties;

  public PropertyResponse toResponse(Property property) {
    List<PhotoResponse> photos = property.getPhotos().stream()
        .sorted(Comparator.comparingInt(PropertyPhoto::getSortOrder))
        .map(photo -> new PhotoResponse(photo.getId(), photoUrl(photo), photo.getSortOrder()))
        .toList();
    List<AmenityResponse> amenities = property.getAmenities().stream()
        .map(amenity -> new AmenityResponse(amenity.getKey(), amenity.getLabel()))
        .toList();
    return new PropertyResponse(
        property.getSlug(),
        property.getTitle(),
        property.getLocation(),
        property.getCity(),
        property.getLat(),
        property.getLng(),
        PriceFormat.format(property.getPriceAmount()),
        property.getPriceAmount(),
        property.getBeds(),
        property.getBaths(),
        property.getArea(),
        property.getTag(),
        property.getSection().value(),
        property.getPropertyType(),
        property.getFloorPlan() == null || property.getFloorPlan().isBlank() ? "1 BHK" : property.getFloorPlan(),
        property.getFurnished(),
        property.getAvailableFrom(),
        property.getOnboardingCharge() == null ? 0L : property.getOnboardingCharge(),
        property.getDeposit(),
        property.getMaintenance(),
        photos.stream().map(PhotoResponse::url).toList(),
        property.getDescription(),
        List.copyOf(property.getHighlights()),
        List.copyOf(property.getRentExcludes()),
        List.copyOf(property.getLiveasyManages()),
        List.copyOf(property.getOwnerResponsibilities()),
        property.getTermsAndConditions() == null ? "" : property.getTermsAndConditions(),
        amenities,
        property.getStatus(),
        property.isActive(),
        property.isSoldOut(),
        property.getOwner() != null,
        photos,
        property.getCreatedAt(),
        property.getUpdatedAt()
    );
  }

  /**
   * Listings already saved may still contain an Amazon URL. The object key is what was uploaded,
   * so S3-compatible storage rebuilds the public link from the current endpoint.
   */
  private String photoUrl(PropertyPhoto photo) {
    if (!"s3".equalsIgnoreCase(properties.getStorage().getType())
        || photo.getStorageKey() == null
        || photo.getStorageKey().isBlank()) {
      return photo.getUrl();
    }
    AppProperties.S3 s3 = properties.getStorage().getS3();
    String resolved = S3StorageService.objectUrl(
        properties.getStorage().getPublicBaseUrl(),
        s3.getEndpoint(),
        s3.getBucket(),
        s3.getRegion(),
        photo.getStorageKey()
    );
    return resolved.isBlank() ? photo.getUrl() : resolved;
  }
}
