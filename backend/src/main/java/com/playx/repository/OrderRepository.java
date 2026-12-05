package com.playx.repository;

import com.playx.entity.Order;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface OrderRepository extends JpaRepository<Order, Long> {
    List<Order> findByUserIdOrderByCreatedAtDesc(Long userId);
    List<Order> findAllByOrderByCreatedAtDesc();
    List<Order> findTop8ByOrderByCreatedAtDesc();
    long countByUserIdAndOrderStatusNot(Long userId, String orderStatus);
    boolean existsByUserIdAndCouponCodeIgnoreCaseAndOrderStatusNot(Long userId, String couponCode, String orderStatus);
}
