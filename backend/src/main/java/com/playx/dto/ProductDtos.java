package com.playx.dto;

import jakarta.validation.constraints.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

public class ProductDtos {

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ProductDto {
        private Long id;
        private String name;
        private String description;
        private String specifications;
        private Long brandId;
        private String brandName;
        private Long categoryId;
        private String categoryName;
        private BigDecimal price;
        private BigDecimal originalPrice;
        private Integer discountPercent;
        private Integer stockQuantity;
        private BigDecimal rating;
        private Integer reviewCount;
        private Integer salesCount;
        private String imageUrl;
        private String galleryImages;
        private String colors;
        private String connectivity;
        private Boolean inStock;
        private Boolean featured;
        private LocalDateTime createdAt;
    }

    @Data
    public static class ProductRequest {
        @NotBlank(message = "Product name is required")
        private String name;
        private String description;
        private String specifications;
        @NotNull(message = "Brand is required")
        private Long brandId;
        @NotNull(message = "Category is required")
        private Long categoryId;
        @NotNull(message = "Price is required")
        @DecimalMin(value = "1.0", message = "Price must be greater than 0")
        private BigDecimal price;
        @NotNull(message = "Original price is required")
        @DecimalMin(value = "1.0", message = "Original price must be greater than 0")
        private BigDecimal originalPrice;
        @Min(value = 0, message = "Stock cannot be negative")
        private Integer stockQuantity = 10;
        private BigDecimal rating = BigDecimal.valueOf(4.5);
        private String imageUrl;
        private String galleryImages;
        private String colors;
        private String connectivity;
        private Boolean featured = false;
    }

    @Data
    public static class CategoryRequest {
        @NotBlank(message = "Category name is required")
        private String name;
        private String description;
        private String imageUrl;
    }
}
