package com.playx.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.*;

public class PaymentDtos {

    @Data
    public static class CreatePaymentOrderRequest {
        @NotNull(message = "Shipping address is required")
        private Long addressId;
        private String deliveryOption = "STANDARD";
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class CreatePaymentOrderResponse {
        private Long orderId;
        private String orderNumber;
        private String razorpayOrderId;
        private Long amountInPaise;
        private String currency;
        private String razorpayKeyId;
        private String customerName;
        private String customerEmail;
    }

    @Data
    public static class VerifyPaymentRequest {
        @NotNull(message = "Order ID is required")
        private Long orderId;
        @NotBlank(message = "Razorpay Order ID is required")
        private String razorpayOrderId;
        @NotBlank(message = "Razorpay Payment ID is required")
        private String razorpayPaymentId;
        @NotBlank(message = "Razorpay Signature is required")
        private String razorpaySignature;
    }

    @Data
    public static class PaymentFailureRequest {
        @NotNull(message = "Order ID is required")
        private Long orderId;
        private String razorpayOrderId;
        private String razorpayPaymentId;
        private String reason;
    }
}
