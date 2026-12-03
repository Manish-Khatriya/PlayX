package com.playx.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public class OrderDtos {

    @Data
    public static class AddressRequest {
        @NotBlank(message = "Full name is required")
        private String fullName;
        @NotBlank(message = "Phone is required")
        private String phone;
        @NotBlank(message = "Street address is required")
        private String street;
        @NotBlank(message = "City is required")
        private String city;
        @NotBlank(message = "State is required")
        private String state;
        @NotBlank(message = "Postal code is required")
        private String postalCode;
        private String country = "India";
        private Boolean isDefault = false;
    }

    @Data
    public static class CreateOrderRequest {
        @NotNull(message = "Address ID is required")
        private Long addressId;
        private String deliveryOption = "STANDARD";
        private String paymentMethod = "COD";
    }

    @Data
    public static class UpdateOrderStatusRequest {
        @NotBlank(message = "Order status is required")
        private String orderStatus;
    }

    @Data
    public static class UpdatePaymentStatusRequest {
        @NotBlank(message = "Payment status is required")
        private String paymentStatus;
    }

    @Data
    public static class OrderActionRequest {
        private String reason;
        private Long replacementProductId;
        private String replacementPaymentMethod; // RAZORPAY, COD, WALLET_REFUND
    }

    @Data
    public static class WishlistRequest {
        @NotNull(message = "Product ID is required")
        private Long productId;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class WishlistItemDto {
        private Long id;
        private Long productId;
        private ProductDtos.ProductDto product;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class OrderItemDto {
        private Long id;
        private Long productId;
        private String productName;
        private String productImage;
        private String categoryName;
        private BigDecimal unitPrice;
        private Integer quantity;
        private BigDecimal lineTotal;
        private String selectedColor;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class OrderDto {
        private Long id;
        private String orderNumber;
        private Long userId;
        private String customerName;
        private String customerEmail;
        private List<OrderItemDto> items;
        private BigDecimal subtotal;
        private BigDecimal shippingCharge;
        private BigDecimal discount;
        private BigDecimal grandTotal;
        private String couponCode;
        private String orderStatus;
        private String paymentStatus;
        private String paymentMethod;
        private String deliveryOption;
        private String shippingFullName;
        private String shippingPhone;
        private String shippingAddress;
        private String actionReason;
        private LocalDateTime deliveredAt;
        private Boolean returnEligible;
        private Long daysLeftForReturn;
        private Long replacementProductId;
        private String replacementProductName;
        private String replacementProductImage;
        private BigDecimal replacementPriceDiff;
        private String replacementPaymentStatus;
        private String razorpayOrderId;
        private String razorpayPaymentId;
        private LocalDateTime createdAt;
    }
}
