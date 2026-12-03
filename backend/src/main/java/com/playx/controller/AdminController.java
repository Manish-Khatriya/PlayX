package com.playx.controller;

import com.playx.dto.AdminDtos.*;
import com.playx.dto.OrderDtos.OrderDto;
import com.playx.dto.OrderDtos.UpdateOrderStatusRequest;
import com.playx.dto.OrderDtos.UpdatePaymentStatusRequest;
import com.playx.service.AdminService;
import com.playx.service.OrderService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
@RequiredArgsConstructor
public class AdminController {

    private final AdminService adminService;
    private final OrderService orderService;

    @GetMapping("/dashboard")
    public ResponseEntity<AdminDashboardResponse> getDashboard() {
        return ResponseEntity.ok(adminService.getDashboardStats());
    }

    @GetMapping("/orders")
    public ResponseEntity<List<OrderDto>> getAllOrders() {
        return ResponseEntity.ok(adminService.getAllOrders());
    }

    @PutMapping("/orders/{id}/status")
    public ResponseEntity<OrderDto> updateOrderStatus(
            @PathVariable Long id,
            @Valid @RequestBody UpdateOrderStatusRequest req
    ) {
        return ResponseEntity.ok(orderService.updateOrderStatus(id, req.getOrderStatus()));
    }

    @PutMapping("/orders/{id}/payment-status")
    public ResponseEntity<OrderDto> updatePaymentStatus(
            @PathVariable Long id,
            @Valid @RequestBody UpdatePaymentStatusRequest req
    ) {
        return ResponseEntity.ok(orderService.updatePaymentStatus(id, req.getPaymentStatus()));
    }

    @GetMapping("/customers")
    public ResponseEntity<List<AdminCustomerDto>> getAllCustomers() {
        return ResponseEntity.ok(adminService.getAllCustomers());
    }

    @DeleteMapping("/customers/{id}")
    public ResponseEntity<Void> deleteCustomer(@PathVariable Long id) {
        adminService.deleteCustomer(id);
        return ResponseEntity.noContent().build();
    }
}
