package com.playx.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.*;
import java.math.BigDecimal;
import java.util.List;

public class CartDtos {

    @Data
    public static class AddToCartRequest {
        @NotNull(message = "Product ID is required")
        private Long productId;

        @Min(value = 1, message = "Quantity must be at least 1")
        private Integer quantity = 1;

        private String selectedColor;
    }

    @Data
    public static class UpdateCartItemRequest {
        @NotNull
        @Min(value = 1, message = "Quantity must be at least 1")
        private Integer quantity;
    }

    @Data
    public static class ApplyCouponRequest {
        @NotBlank(message = "Coupon code is required")
        private String code;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class CartItemDto {
        private Long id;
        private Long productId;
        private String productName;
        private String brandName;
        private String productImage;
        private BigDecimal unitPrice;
        private Integer quantity;
        private BigDecimal lineTotal;
        private String selectedColor;
        private Integer availableStock;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class CartResponse {
        private List<CartItemDto> items;
        private BigDecimal subtotal;
        private BigDecimal shippingCharge;
        private BigDecimal discount;
        private BigDecimal grandTotal;
        private String couponCode;
        private BigDecimal festivalSavings;
        private String festivalOfferTitle;
        private Integer totalItems;
    }
}
