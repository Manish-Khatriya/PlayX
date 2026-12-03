package com.playx.payment;

import com.playx.dto.PaymentDtos.*;
import com.playx.entity.Order;
import com.playx.entity.Payment;
import com.playx.entity.User;
import com.playx.exception.ApiException;
import com.playx.exception.ResourceNotFoundException;
import com.playx.repository.OrderRepository;
import com.playx.repository.PaymentRepository;
import com.playx.security.SecurityUtils;
import com.playx.service.OrderService;
import com.razorpay.RazorpayClient;
import lombok.RequiredArgsConstructor;
import org.json.JSONObject;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.LocalDateTime;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class RazorpayPaymentService {

    @Value("${razorpay.key.id:}")
    private String razorpayKeyId;

    @Value("${razorpay.key.secret:}")
    private String razorpayKeySecret;

    @Value("${razorpay.currency:INR}")
    private String currency;

    private final OrderService orderService;
    private final OrderRepository orderRepository;
    private final PaymentRepository paymentRepository;
    private final SecurityUtils securityUtils;

    @Transactional
    public CreatePaymentOrderResponse createPaymentOrder(CreatePaymentOrderRequest req) {
        if (razorpayKeyId == null || razorpayKeyId.isBlank() ||
            razorpayKeySecret == null || razorpayKeySecret.isBlank()) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE,
                    "Razorpay Test Mode credentials are not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET environment variables.");
        }

        User user = securityUtils.getCurrentUser();
        Order order = orderService.buildOrderFromCart(
                user, req.getAddressId(), req.getDeliveryOption(), "RAZORPAY"
        );

        // Calculate trusted amount in smallest currency unit (paise for INR) on backend
        long amountInPaise = order.getGrandTotal()
                .multiply(BigDecimal.valueOf(100))
                .longValueExact();

        try {
            RazorpayClient client = new RazorpayClient(razorpayKeyId, razorpayKeySecret);
            JSONObject orderRequest = new JSONObject();
            orderRequest.put("amount", amountInPaise);
            orderRequest.put("currency", currency);
            orderRequest.put("receipt", order.getOrderNumber());
            orderRequest.put("payment_capture", 1);

            com.razorpay.Order rzpOrder = client.orders.create(orderRequest);
            String rzpOrderId = rzpOrder.get("id");

            Payment payment = Payment.builder()
                    .order(order)
                    .razorpayOrderId(rzpOrderId)
                    .amount(order.getGrandTotal())
                    .currency(currency)
                    .status("CREATED")
                    .build();
            paymentRepository.save(payment);

            return CreatePaymentOrderResponse.builder()
                    .orderId(order.getId())
                    .orderNumber(order.getOrderNumber())
                    .razorpayOrderId(rzpOrderId)
                    .amountInPaise(amountInPaise)
                    .currency(currency)
                    .razorpayKeyId(razorpayKeyId) // Public Key ID only — never secret!
                    .customerName(user.getFullName())
                    .customerEmail(user.getEmail())
                    .build();
        } catch (ApiException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new ApiException(HttpStatus.BAD_GATEWAY,
                    "Unable to create Razorpay order: " + ex.getMessage());
        }
    }

    @Transactional
    public Map<String, Object> verifyPayment(VerifyPaymentRequest req) {
        User user = securityUtils.getCurrentUser();
        Order order = orderRepository.findById(req.getOrderId())
                .orElseThrow(() -> new ResourceNotFoundException("Order not found"));

        if (!order.getUser().getId().equals(user.getId())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Unauthorized order verification attempt");
        }

        Payment payment = paymentRepository.findByOrderId(order.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Payment record not found"));

        // Prevent duplicate payment verification and duplicate order processing
        if ("PAID".equalsIgnoreCase(payment.getStatus()) || "PAID".equalsIgnoreCase(order.getPaymentStatus())) {
            return Map.of(
                    "verified", true,
                    "message", "Payment already verified",
                    "orderId", order.getId()
            );
        }

        if (paymentRepository.existsByRazorpayPaymentId(req.getRazorpayPaymentId())) {
            throw new ApiException(HttpStatus.CONFLICT, "Duplicate payment ID detected");
        }

        if (!req.getRazorpayOrderId().equals(payment.getRazorpayOrderId())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Razorpay Order ID mismatch");
        }

        // Verify HMAC-SHA256 signature on backend
        String payload = req.getRazorpayOrderId() + "|" + req.getRazorpayPaymentId();
        String expectedSignature = hmacSha256Hex(payload, razorpayKeySecret);
        boolean signatureValid = MessageDigest.isEqual(
                expectedSignature.getBytes(StandardCharsets.UTF_8),
                req.getRazorpaySignature().getBytes(StandardCharsets.UTF_8)
        );

        if (!signatureValid) {
            payment.setStatus("FAILED");
            payment.setFailureReason("Invalid Razorpay payment signature");
            payment.setUpdatedAt(LocalDateTime.now());
            paymentRepository.save(payment);

            order.setPaymentStatus("FAILED");
            order.setUpdatedAt(LocalDateTime.now());
            orderRepository.save(order);
            throw new ApiException(HttpStatus.BAD_REQUEST, "Payment signature verification failed");
        }

        // Signature verified — mark PAID, deduct stock, clear cart
        payment.setRazorpayPaymentId(req.getRazorpayPaymentId());
        payment.setRazorpaySignature(req.getRazorpaySignature());
        payment.setStatus("PAID");
        payment.setUpdatedAt(LocalDateTime.now());
        paymentRepository.save(payment);

        order.setPaymentStatus("PAID");
        order.setOrderStatus("ORDERED");
        order.setUpdatedAt(LocalDateTime.now());
        orderRepository.save(order);

        orderService.deductStockAndClearCart(order, user);
        orderService.sendOrderConfirmationEmailWithInvoice(order);

        return Map.of(
                "verified", true,
                "message", "Payment verified successfully",
                "orderId", order.getId(),
                "orderNumber", order.getOrderNumber()
        );
    }

    @Transactional
    public Map<String, Object> handlePaymentFailure(PaymentFailureRequest req) {
        Order order = orderRepository.findById(req.getOrderId())
                .orElseThrow(() -> new ResourceNotFoundException("Order not found"));

        Payment payment = paymentRepository.findByOrderId(order.getId()).orElse(null);
        if (payment != null && !"PAID".equalsIgnoreCase(payment.getStatus())) {
            payment.setStatus("FAILED");
            payment.setRazorpayPaymentId(req.getRazorpayPaymentId());
            payment.setFailureReason(req.getReason() != null ? req.getReason() : "Payment failed or cancelled");
            payment.setUpdatedAt(LocalDateTime.now());
            paymentRepository.save(payment);
        }

        if (!"PAID".equalsIgnoreCase(order.getPaymentStatus())) {
            order.setPaymentStatus("FAILED");
            order.setUpdatedAt(LocalDateTime.now());
            orderRepository.save(order);
        }

        return Map.of("recorded", true, "orderId", order.getId());
    }

    private String hmacSha256Hex(String data, String secret) {
        try {
            Mac sha256 = Mac.getInstance("HmacSHA256");
            SecretKeySpec secretKey = new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256");
            sha256.init(secretKey);
            byte[] hash = sha256.doFinal(data.getBytes(StandardCharsets.UTF_8));
            StringBuilder hex = new StringBuilder();
            for (byte b : hash) {
                hex.append(String.format("%02x", b));
            }
            return hex.toString();
        } catch (Exception e) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Error computing payment signature");
        }
    }
}
