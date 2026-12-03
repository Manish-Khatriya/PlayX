package com.playx.dto;

import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public class AdminDtos {

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class MonthlySaleDto {
        private String label;
        private BigDecimal revenue;
        private Long orders;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class AdminDashboardResponse {
        private Long totalProducts;
        private Long totalOrders;
        private Long totalCustomers;
        private BigDecimal totalRevenue;
        private List<OrderDtos.OrderDto> recentOrders;
        private List<ProductDtos.ProductDto> bestSellingProducts;
        private List<MonthlySaleDto> salesOverview;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class AdminCustomerDto {
        private Long id;
        private String fullName;
        private String email;
        private String phone;
        private Long orderCount;
        private BigDecimal totalSpent;
        private LocalDateTime createdAt;
    }
}
