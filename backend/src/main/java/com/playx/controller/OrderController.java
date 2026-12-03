package com.playx.controller;

import com.playx.dto.OrderDtos.CreateOrderRequest;
import com.playx.dto.OrderDtos.OrderActionRequest;
import com.playx.dto.OrderDtos.OrderDto;
import com.playx.entity.Order;
import com.playx.service.OrderService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/orders")
@RequiredArgsConstructor
public class OrderController {

    private final OrderService orderService;

    @PostMapping
    public ResponseEntity<OrderDto> createOrder(@Valid @RequestBody CreateOrderRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(orderService.createCodOrder(req));
    }

    @GetMapping
    public ResponseEntity<List<OrderDto>> getMyOrders() {
        return ResponseEntity.ok(orderService.getCurrentUserOrders());
    }

    @GetMapping("/{id}")
    public ResponseEntity<OrderDto> getOrder(@PathVariable Long id) {
        return ResponseEntity.ok(orderService.getOrderById(id));
    }

    @GetMapping("/{id}/invoice")
    public ResponseEntity<byte[]> downloadInvoice(@PathVariable Long id) {
        Order order = orderService.getAuthorizedOrder(id);
        byte[] pdfBytes = orderService.generateOrderInvoicePdf(id);
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_PDF);
        headers.setContentDisposition(ContentDisposition.attachment()
                .filename("PlayX-Invoice-" + order.getOrderNumber() + ".pdf")
                .build());
        return new ResponseEntity<>(pdfBytes, headers, HttpStatus.OK);
    }

    @PostMapping("/{id}/cancel")
    public ResponseEntity<OrderDto> cancelOrder(
            @PathVariable Long id,
            @RequestBody(required = false) OrderActionRequest req) {
        return ResponseEntity.ok(orderService.cancelOrder(id, req != null ? req.getReason() : null));
    }

    @PostMapping("/{id}/return")
    public ResponseEntity<OrderDto> returnOrder(
            @PathVariable Long id,
            @RequestBody(required = false) OrderActionRequest req) {
        return ResponseEntity.ok(orderService.requestReturn(id, req != null ? req.getReason() : null));
    }

    @PostMapping("/{id}/replace")
    public ResponseEntity<OrderDto> replaceOrder(
            @PathVariable Long id,
            @RequestBody(required = false) OrderActionRequest req) {
        return ResponseEntity.ok(orderService.requestReplacement(
                id,
                req != null ? req.getReason() : null,
                req != null ? req.getReplacementProductId() : null,
                req != null ? req.getReplacementPaymentMethod() : null));
    }
}
