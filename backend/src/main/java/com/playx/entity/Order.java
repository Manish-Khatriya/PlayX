package com.playx.entity;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "orders")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Order {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "order_number", nullable = false, unique = true, length = 50)
    private String orderNumber;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.EAGER)
    @Builder.Default
    private List<OrderItem> items = new ArrayList<>();

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal subtotal;

    @Column(name = "shipping_charge", nullable = false, precision = 10, scale = 2)
    @Builder.Default
    private BigDecimal shippingCharge = BigDecimal.ZERO;

    @Column(nullable = false, precision = 10, scale = 2)
    @Builder.Default
    private BigDecimal discount = BigDecimal.ZERO;

    @Column(name = "grand_total", nullable = false, precision = 10, scale = 2)
    private BigDecimal grandTotal;

    @Column(name = "coupon_code", length = 50)
    private String couponCode;

    @Column(name = "order_status", nullable = false, length = 40)
    @Builder.Default
    private String orderStatus = "ORDERED"; // ORDERED, SHIPPED, OUT_FOR_DELIVERY, DELIVERED, CANCELLED

    @Column(name = "payment_status", nullable = false, length = 40)
    @Builder.Default
    private String paymentStatus = "PENDING"; // PENDING, PAID, FAILED

    @Column(name = "payment_method", nullable = false, length = 40)
    @Builder.Default
    private String paymentMethod = "RAZORPAY";

    @Column(name = "delivery_option", nullable = false, length = 40)
    @Builder.Default
    private String deliveryOption = "STANDARD";

    @Column(name = "shipping_full_name", length = 120)
    private String shippingFullName;

    @Column(name = "shipping_phone", length = 30)
    private String shippingPhone;

    @Column(name = "shipping_address", length = 500)
    private String shippingAddress;

    @Column(name = "action_reason", length = 500)
    private String actionReason;

    @Column(name = "delivered_at")
    private LocalDateTime deliveredAt;

    @Column(name = "replacement_product_id")
    private Long replacementProductId;

    @Column(name = "replacement_product_name", length = 200)
    private String replacementProductName;

    @Column(name = "replacement_product_image", length = 500)
    private String replacementProductImage;

    @Column(name = "replacement_price_diff", precision = 10, scale = 2)
    @Builder.Default
    private BigDecimal replacementPriceDiff = BigDecimal.ZERO;

    @Column(name = "replacement_payment_status", length = 40)
    private String replacementPaymentStatus; // NONE, EXTRA_DUE, EXTRA_PAID, REFUND_DUE, REFUNDED

    @Column(name = "created_at", nullable = false, updatable = false)
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();

    @Column(name = "updated_at")
    @Builder.Default
    private LocalDateTime updatedAt = LocalDateTime.now();
}
