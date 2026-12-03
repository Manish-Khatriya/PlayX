package com.playx.controller;

import com.playx.dto.PaymentDtos.*;
import com.playx.payment.RazorpayPaymentService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/payments")
@RequiredArgsConstructor
public class PaymentController {

    private final RazorpayPaymentService razorpayPaymentService;

    @PostMapping("/create-order")
    public ResponseEntity<CreatePaymentOrderResponse> createOrder(
            @Valid @RequestBody CreatePaymentOrderRequest req
    ) {
        return ResponseEntity.ok(razorpayPaymentService.createPaymentOrder(req));
    }

    @PostMapping("/verify")
    public ResponseEntity<Map<String, Object>> verifyPayment(
            @Valid @RequestBody VerifyPaymentRequest req
    ) {
        return ResponseEntity.ok(razorpayPaymentService.verifyPayment(req));
    }

    @PostMapping("/failure")
    public ResponseEntity<Map<String, Object>> handleFailure(
            @Valid @RequestBody PaymentFailureRequest req
    ) {
        return ResponseEntity.ok(razorpayPaymentService.handlePaymentFailure(req));
    }
}
