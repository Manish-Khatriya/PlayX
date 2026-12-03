package com.playx.service;

import com.playx.dto.AdminDtos.*;
import com.playx.dto.OrderDtos.OrderDto;
import com.playx.dto.ProductDtos.ProductDto;
import com.playx.entity.Order;
import com.playx.entity.User;
import com.playx.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.format.TextStyle;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class AdminService {

    private final ProductRepository productRepository;
    private final OrderRepository orderRepository;
    private final UserRepository userRepository;
    private final CartRepository cartRepository;
    private final WishlistRepository wishlistRepository;
    private final AddressRepository addressRepository;
    private final ProductReviewRepository productReviewRepository;
    private final JwtTokenRepository jwtTokenRepository;
    private final PaymentRepository paymentRepository;
    private final OtpVerificationRepository otpVerificationRepository;
    private final OrderService orderService;
    private final ProductService productService;

    @Transactional(readOnly = true)
    public AdminDashboardResponse getDashboardStats() {
        List<Order> allOrders = orderRepository.findAllByOrderByCreatedAtDesc();

        BigDecimal totalRevenue = allOrders.stream()
                .filter(o -> !"CANCELLED".equalsIgnoreCase(o.getOrderStatus())
                        && !"FAILED".equalsIgnoreCase(o.getPaymentStatus()))
                .map(Order::getGrandTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        long totalCustomers = userRepository.findAll().stream()
                .filter(u -> u.getRoles().stream().noneMatch(r -> "ROLE_ADMIN".equals(r.getName())))
                .count();

        List<OrderDto> recentOrders = allOrders.stream()
                .limit(8)
                .map(orderService::toDto)
                .toList();

        List<ProductDto> bestSellers = productRepository.findTop5ByOrderBySalesCountDesc()
                .stream()
                .map(productService::toDto)
                .toList();

        // Monthly sales overview (grouped by Month)
        Map<String, List<Order>> byMonth = allOrders.stream()
                .filter(o -> o.getCreatedAt() != null && !"FAILED".equalsIgnoreCase(o.getPaymentStatus()))
                .collect(Collectors.groupingBy(
                        o -> o.getCreatedAt().getMonth().getDisplayName(TextStyle.SHORT, Locale.ENGLISH),
                        LinkedHashMap::new,
                        Collectors.toList()
                ));

        List<MonthlySaleDto> salesOverview = byMonth.entrySet().stream()
                .map(e -> MonthlySaleDto.builder()
                        .label(e.getKey())
                        .orders((long) e.getValue().size())
                        .revenue(e.getValue().stream()
                                .map(Order::getGrandTotal)
                                .reduce(BigDecimal.ZERO, BigDecimal::add))
                        .build())
                .toList();

        return AdminDashboardResponse.builder()
                .totalProducts(productRepository.count())
                .totalOrders((long) allOrders.size())
                .totalCustomers(totalCustomers)
                .totalRevenue(totalRevenue)
                .recentOrders(recentOrders)
                .bestSellingProducts(bestSellers)
                .salesOverview(salesOverview)
                .build();
    }

    @Transactional(readOnly = true)
    public List<OrderDto> getAllOrders() {
        return orderRepository.findAllByOrderByCreatedAtDesc()
                .stream()
                .map(orderService::toDto)
                .toList();
    }

    public List<AdminCustomerDto> getAllCustomers() {
        List<User> users = userRepository.findAll();
        List<Order> orders = orderRepository.findAll();

        Map<Long, List<Order>> ordersByUser = orders.stream()
                .collect(Collectors.groupingBy(o -> o.getUser().getId()));

        return users.stream()
                .filter(u -> u.getRoles().stream().noneMatch(r -> "ROLE_ADMIN".equals(r.getName())))
                .map(u -> {
                    List<Order> userOrders = ordersByUser.getOrDefault(u.getId(), List.of());
                    BigDecimal spent = userOrders.stream()
                            .filter(o -> !"FAILED".equalsIgnoreCase(o.getPaymentStatus()))
                            .map(Order::getGrandTotal)
                            .reduce(BigDecimal.ZERO, BigDecimal::add);
                    return AdminCustomerDto.builder()
                            .id(u.getId())
                            .fullName(u.getFullName())
                            .email(u.getEmail())
                            .phone(u.getPhone())
                            .orderCount((long) userOrders.size())
                            .totalSpent(spent)
                            .createdAt(u.getCreatedAt())
                            .build();
                })
                .toList();
    }

    @Transactional
    public void deleteCustomer(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Customer not found"));

        boolean isAdmin = user.getRoles().stream().anyMatch(r -> "ROLE_ADMIN".equals(r.getName()));
        if (isAdmin) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Admin accounts cannot be deleted");
        }

        List<Order> userOrders = orderRepository.findByUserIdOrderByCreatedAtDesc(userId);
        for (Order order : userOrders) {
            paymentRepository.deleteByOrderId(order.getId());
        }
        orderRepository.deleteAll(userOrders);

        cartRepository.findByUserId(userId).ifPresent(cartRepository::delete);
        wishlistRepository.deleteByUserId(userId);
        addressRepository.deleteByUserId(userId);
        productReviewRepository.deleteByUserId(userId);
        jwtTokenRepository.deleteByUserId(userId);
        otpVerificationRepository.deleteByEmailIgnoreCase(user.getEmail());

        user.getRoles().clear();
        userRepository.save(user);
        userRepository.delete(user);
    }
}
