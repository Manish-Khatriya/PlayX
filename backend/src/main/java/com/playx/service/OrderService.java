package com.playx.service;

import com.playx.dto.OrderDtos.*;
import com.playx.entity.*;
import com.playx.exception.ApiException;
import com.playx.exception.ResourceNotFoundException;
import com.playx.repository.*;
import com.playx.security.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class OrderService {

    private static final BigDecimal EXPRESS_FEE = BigDecimal.valueOf(149);

    private final OrderRepository orderRepository;
    private final AddressRepository addressRepository;
    private final ProductRepository productRepository;
    private final PaymentRepository paymentRepository;
    private final CartService cartService;
    private final FestivalOfferService festivalOfferService;
    private final InvoicePdfService invoicePdfService;
    private final EmailService emailService;
    private final SecurityUtils securityUtils;

    @Transactional
    public Order buildOrderFromCart(User user, Long addressId, String deliveryOption, String paymentMethod) {
        Cart cart = cartService.getOrCreateCart(user);
        if (cart.getItems().isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Your cart is empty");
        }

        Address address = addressRepository.findById(addressId)
                .orElseThrow(() -> new ResourceNotFoundException("Shipping address not found"));
        if (!address.getUser().getId().equals(user.getId())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Invalid shipping address");
        }

        // Validate stock for every cart item on backend
        for (CartItem ci : cart.getItems()) {
            Product product = ci.getProduct();
            if (!Boolean.TRUE.equals(product.getInStock()) || product.getStockQuantity() < ci.getQuantity()) {
                throw new ApiException(HttpStatus.BAD_REQUEST,
                        "Insufficient stock for " + product.getName());
            }
        }

        BigDecimal subtotal = cartService.calculateSubtotal(cart);
        BigDecimal shipping = cartService.calculateShipping(subtotal);
        if ("EXPRESS".equalsIgnoreCase(deliveryOption)) {
            shipping = shipping.add(EXPRESS_FEE);
        }
        BigDecimal discount = cartService.calculateDiscount(cart, subtotal);
        BigDecimal grandTotal = subtotal.add(shipping).subtract(discount).max(BigDecimal.ZERO);

        String orderNumber = "PLX-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        String fullAddr = String.format("%s, %s, %s - %s, %s",
                address.getStreet(), address.getCity(), address.getState(),
                address.getPostalCode(), address.getCountry());

        Order order = Order.builder()
                .orderNumber(orderNumber)
                .user(user)
                .subtotal(subtotal)
                .shippingCharge(shipping)
                .discount(discount)
                .grandTotal(grandTotal)
                .couponCode(cart.getCoupon() != null ? cart.getCoupon().getCode() : null)
                .orderStatus("ORDERED")
                .paymentStatus("PENDING")
                .paymentMethod(paymentMethod)
                .deliveryOption(deliveryOption != null ? deliveryOption : "STANDARD")
                .shippingFullName(address.getFullName())
                .shippingPhone(address.getPhone())
                .shippingAddress(fullAddr)
                .build();

        for (CartItem ci : cart.getItems()) {
            Product p = ci.getProduct();
            BigDecimal unitPrice = festivalOfferService.getEffectivePrice(p);
            OrderItem oi = OrderItem.builder()
                    .order(order)
                    .product(p)
                    .productName(p.getName())
                    .productImage(p.getImageUrl())
                    .unitPrice(unitPrice)
                    .quantity(ci.getQuantity())
                    .lineTotal(unitPrice.multiply(BigDecimal.valueOf(ci.getQuantity())))
                    .selectedColor(ci.getSelectedColor())
                    .build();
            order.getItems().add(oi);
        }

        return orderRepository.save(order);
    }

    @Transactional
    public OrderDto createCodOrder(CreateOrderRequest req) {
        User user = securityUtils.getCurrentUser();
        Order order = buildOrderFromCart(user, req.getAddressId(), req.getDeliveryOption(), "COD");
        deductStockAndClearCart(order, user);
        sendOrderConfirmationEmailWithInvoice(order);
        return toDto(order);
    }

    public void sendOrderConfirmationEmailWithInvoice(Order order) {
        try {
            byte[] pdf = invoicePdfService.generateInvoicePdf(order);
            java.util.concurrent.CompletableFuture.runAsync(() -> {
                try {
                    emailService.sendOrderConfirmationEmail(order, pdf);
                } catch (Exception ignored) {
                    // Do not fail order placement if email delivery encounters transient issue
                }
            });
        } catch (Exception ignored) {
            // Do not fail order placement if PDF/email encounters transient issue
        }
    }

    public byte[] generateOrderInvoicePdf(Long orderId) {
        Order order = getAuthorizedOrder(orderId);
        return invoicePdfService.generateInvoicePdf(order);
    }

    public Order getAuthorizedOrder(Long orderId) {
        User user = securityUtils.getCurrentUser();
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found"));
        boolean isAdmin = user.getRoles().stream().anyMatch(r -> "ROLE_ADMIN".equals(r.getName()));
        if (!isAdmin && !order.getUser().getId().equals(user.getId())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "You cannot access this order");
        }
        return order;
    }

    @Transactional
    public OrderDto cancelOrder(Long orderId, String reason) {
        Order order = getAuthorizedOrder(orderId);
        String st = order.getOrderStatus().toUpperCase();
        if (!"ORDERED".equals(st) && !"SHIPPED".equals(st)) {
            throw new ApiException(HttpStatus.BAD_REQUEST,
                    "Order cannot be cancelled once it is " + st.replace("_", " "));
        }
        order.setOrderStatus("CANCELLED");
        order.setActionReason(reason != null && !reason.isBlank() ? reason.trim() : "Cancelled by customer");
        order.setUpdatedAt(LocalDateTime.now());

        // Restore product stock
        for (OrderItem oi : order.getItems()) {
            Product p = oi.getProduct();
            p.setStockQuantity(p.getStockQuantity() + oi.getQuantity());
            p.setInStock(true);
            productRepository.save(p);
        }
        return toDto(orderRepository.save(order));
    }

    private LocalDateTime resolveDeliveredAt(Order order) {
        if (order.getDeliveredAt() != null) return order.getDeliveredAt();
        if (order.getUpdatedAt() != null) return order.getUpdatedAt();
        return order.getCreatedAt();
    }

    private void assertWithin7DayWindow(Order order, String actionName) {
        if (!"DELIVERED".equalsIgnoreCase(order.getOrderStatus())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Only delivered orders can be " + actionName);
        }
        LocalDateTime deliveredAt = resolveDeliveredAt(order);
        long daysSinceDelivery = java.time.temporal.ChronoUnit.DAYS.between(deliveredAt, LocalDateTime.now());
        if (daysSinceDelivery > 7) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "The 7-day " + actionName + " window has expired (" + daysSinceDelivery + " days since delivery)."
            );
        }
    }

    @Transactional
    public OrderDto requestReturn(Long orderId, String reason) {
        Order order = getAuthorizedOrder(orderId);
        assertWithin7DayWindow(order, "returned");
        if (reason == null || reason.trim().length() < 3) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Please select or enter a valid return reason");
        }
        order.setOrderStatus("RETURN_REQUESTED");
        order.setActionReason(reason.trim());
        order.setUpdatedAt(LocalDateTime.now());
        return toDto(orderRepository.save(order));
    }

    @Transactional
    public OrderDto requestReplacement(Long orderId, String reason, Long replacementProductId, String replacementPaymentMethod) {
        Order order = getAuthorizedOrder(orderId);
        assertWithin7DayWindow(order, "replaced");
        if (reason == null || reason.trim().length() < 3) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Please select or enter a valid replacement reason");
        }

        // Determine original primary item & its category
        OrderItem primaryItem = order.getItems().isEmpty() ? null : order.getItems().get(0);
        Product originalProduct = primaryItem != null ? primaryItem.getProduct() : null;
        Product chosenProduct = originalProduct;

        if (replacementProductId != null) {
            chosenProduct = productRepository.findById(replacementProductId)
                    .orElseThrow(() -> new ResourceNotFoundException("Selected replacement product not found"));
            // Enforce strict Same-Category rule!
            if (originalProduct != null && originalProduct.getCategory() != null && chosenProduct.getCategory() != null
                    && !originalProduct.getCategory().getId().equals(chosenProduct.getCategory().getId())) {
                throw new ApiException(
                        HttpStatus.BAD_REQUEST,
                        "Replacement product must belong to the same category (" + originalProduct.getCategory().getName() + ")"
                );
            }
            if (chosenProduct.getStockQuantity() != null && chosenProduct.getStockQuantity() <= 0) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Selected replacement product is out of stock");
            }
        }

        BigDecimal originalUnit = primaryItem != null ? primaryItem.getUnitPrice() : order.getGrandTotal();
        BigDecimal newUnit = chosenProduct != null ? chosenProduct.getPrice() : originalUnit;
        BigDecimal priceDiff = newUnit.subtract(originalUnit);

        order.setOrderStatus("REPLACEMENT_REQUESTED");
        order.setActionReason(reason.trim());
        if (chosenProduct != null) {
            order.setReplacementProductId(chosenProduct.getId());
            order.setReplacementProductName(chosenProduct.getName());
            order.setReplacementProductImage(chosenProduct.getImageUrl());
        }
        order.setReplacementPriceDiff(priceDiff);

        if (priceDiff.compareTo(BigDecimal.ZERO) > 0) {
            // Higher-priced replacement: user pays difference via Online/Razorpay or COD on delivery
            boolean paidOnline = "ONLINE".equalsIgnoreCase(replacementPaymentMethod)
                    || "RAZORPAY".equalsIgnoreCase(replacementPaymentMethod);
            order.setReplacementPaymentStatus(paidOnline ? "EXTRA_PAID" : "EXTRA_DUE");
        } else if (priceDiff.compareTo(BigDecimal.ZERO) < 0) {
            // Lower-priced replacement: balance refund due back to customer
            order.setReplacementPaymentStatus("REFUND_DUE");
        } else {
            order.setReplacementPaymentStatus("NONE");
        }

        order.setUpdatedAt(LocalDateTime.now());
        return toDto(orderRepository.save(order));
    }

    @Transactional
    public void deductStockAndClearCart(Order order, User user) {
        for (OrderItem oi : order.getItems()) {
            Product p = oi.getProduct();
            int updatedStock = Math.max(0, p.getStockQuantity() - oi.getQuantity());
            p.setStockQuantity(updatedStock);
            p.setInStock(updatedStock > 0);
            p.setSalesCount((p.getSalesCount() != null ? p.getSalesCount() : 0) + oi.getQuantity());
            productRepository.save(p);
        }
        Cart cart = cartService.getOrCreateCart(user);
        cartService.clearCart(cart);
    }

    public List<OrderDto> getCurrentUserOrders() {
        User user = securityUtils.getCurrentUser();
        return orderRepository.findByUserIdOrderByCreatedAtDesc(user.getId())
                .stream()
                .map(this::toDto)
                .toList();
    }

    public OrderDto getOrderById(Long id) {
        User user = securityUtils.getCurrentUser();
        Order order = orderRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found"));

        boolean isAdmin = user.getRoles().stream().anyMatch(r -> "ROLE_ADMIN".equals(r.getName()));
        if (!isAdmin && !order.getUser().getId().equals(user.getId())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "You cannot access this order");
        }
        return toDto(order);
    }

    @Transactional
    public OrderDto updateOrderStatus(Long orderId, String newStatus) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found"));
        String target = newStatus.toUpperCase();

        // Enforce Payment-First rule before final delivery (especially for COD orders)
        if ("DELIVERED".equals(target) && !"PAID".equalsIgnoreCase(order.getPaymentStatus())) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "Please update Payment Status to PAID before marking this order as DELIVERED."
            );
        }

        order.setOrderStatus(target);
        if ("DELIVERED".equals(target) && order.getDeliveredAt() == null) {
            order.setDeliveredAt(LocalDateTime.now());
        }
        // Auto-settle Return completion: refund payment & restore stock
        if ("RETURNED".equals(target)) {
            order.setPaymentStatus("REFUNDED");
            paymentRepository.findByOrderId(order.getId()).ifPresent(p -> {
                p.setStatus("REFUNDED");
                p.setUpdatedAt(LocalDateTime.now());
                paymentRepository.save(p);
            });
            for (OrderItem oi : order.getItems()) {
                Product p = oi.getProduct();
                p.setStockQuantity(p.getStockQuantity() + oi.getQuantity());
                p.setInStock(true);
                productRepository.save(p);
            }
        }
        // Auto-settle Replacement completion: settle extra due / refund due
        if ("REPLACED".equals(target)) {
            if ("EXTRA_DUE".equalsIgnoreCase(order.getReplacementPaymentStatus())) {
                order.setReplacementPaymentStatus("EXTRA_PAID");
            } else if ("REFUND_DUE".equalsIgnoreCase(order.getReplacementPaymentStatus())) {
                order.setReplacementPaymentStatus("REFUNDED");
            }
        }
        order.setUpdatedAt(LocalDateTime.now());
        return toDto(orderRepository.save(order));
    }

    @Transactional
    public OrderDto updatePaymentStatus(Long orderId, String newPaymentStatus) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found"));
        String target = newPaymentStatus.toUpperCase();
        if (!List.of("PENDING", "PAID", "FAILED", "REFUNDED").contains(target)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid payment status: " + target);
        }

        order.setPaymentStatus(target);
        order.setUpdatedAt(LocalDateTime.now());
        orderRepository.save(order);

        // Sync payment table record if present (or create one for COD cash collection)
        Optional<Payment> paymentOpt = paymentRepository.findByOrderId(order.getId());
        if (paymentOpt.isPresent()) {
            Payment payment = paymentOpt.get();
            payment.setStatus(target);
            payment.setUpdatedAt(LocalDateTime.now());
            paymentRepository.save(payment);
        } else if ("PAID".equals(target)) {
            Payment codPayment = Payment.builder()
                    .order(order)
                    .amount(order.getGrandTotal())
                    .currency("INR")
                    .status("PAID")
                    .createdAt(LocalDateTime.now())
                    .updatedAt(LocalDateTime.now())
                    .build();
            paymentRepository.save(codPayment);
        }

        return toDto(order);
    }

    public OrderDto toDto(Order o) {
        Optional<Payment> paymentOpt = paymentRepository.findByOrderId(o.getId());
        List<OrderItemDto> itemDtos = o.getItems().stream()
                .map(i -> OrderItemDto.builder()
                        .id(i.getId())
                        .productId(i.getProduct().getId())
                        .productName(i.getProductName())
                        .productImage(i.getProductImage())
                        .categoryName(i.getProduct().getCategory() != null ? i.getProduct().getCategory().getName() : null)
                        .unitPrice(i.getUnitPrice())
                        .quantity(i.getQuantity())
                        .lineTotal(i.getLineTotal())
                        .selectedColor(i.getSelectedColor())
                        .build())
                .toList();

        LocalDateTime deliveredTime = resolveDeliveredAt(o);
        long daysSince = java.time.temporal.ChronoUnit.DAYS.between(deliveredTime, LocalDateTime.now());
        boolean isDelivered = "DELIVERED".equalsIgnoreCase(o.getOrderStatus());
        boolean eligible = isDelivered && daysSince <= 7;
        long daysLeft = eligible ? Math.max(0, 7 - daysSince) : 0;

        return OrderDto.builder()
                .id(o.getId())
                .orderNumber(o.getOrderNumber())
                .userId(o.getUser().getId())
                .customerName(o.getUser().getFullName())
                .customerEmail(o.getUser().getEmail())
                .items(itemDtos)
                .subtotal(o.getSubtotal())
                .shippingCharge(o.getShippingCharge())
                .discount(o.getDiscount())
                .grandTotal(o.getGrandTotal())
                .couponCode(o.getCouponCode())
                .orderStatus(o.getOrderStatus())
                .paymentStatus(o.getPaymentStatus())
                .paymentMethod(o.getPaymentMethod())
                .deliveryOption(o.getDeliveryOption())
                .shippingFullName(o.getShippingFullName())
                .shippingPhone(o.getShippingPhone())
                .shippingAddress(o.getShippingAddress())
                .actionReason(o.getActionReason())
                .deliveredAt(o.getDeliveredAt())
                .returnEligible(eligible)
                .daysLeftForReturn(daysLeft)
                .replacementProductId(o.getReplacementProductId())
                .replacementProductName(o.getReplacementProductName())
                .replacementProductImage(o.getReplacementProductImage())
                .replacementPriceDiff(o.getReplacementPriceDiff())
                .replacementPaymentStatus(o.getReplacementPaymentStatus())
                .razorpayOrderId(paymentOpt.map(Payment::getRazorpayOrderId).orElse(null))
                .razorpayPaymentId(paymentOpt.map(Payment::getRazorpayPaymentId).orElse(null))
                .createdAt(o.getCreatedAt())
                .build();
    }
}
