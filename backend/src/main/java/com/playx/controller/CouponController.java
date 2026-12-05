package com.playx.controller;

import com.playx.entity.Coupon;
import com.playx.exception.ApiException;
import com.playx.exception.ResourceNotFoundException;
import com.playx.repository.CouponRepository;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.http.HttpStatus;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@RestController
@RequiredArgsConstructor
public class CouponController {

    private final CouponRepository couponRepository;

    @EventListener(ApplicationReadyEvent.class)
    public void ensureNewUserPromoExists() {
        try {
            if (couponRepository.findByCodeIgnoreCase("PLAYXNEW20").isEmpty()) {
                couponRepository.save(Coupon.builder()
                        .code("PLAYXNEW20")
                        .discountType("PERCENTAGE")
                        .discountValue(BigDecimal.valueOf(20))
                        .minOrderAmount(BigDecimal.ZERO)
                        .maxDiscount(BigDecimal.valueOf(5000))
                        .active(true)
                        .newUsersOnly(true)
                        .oneTimePerUser(true)
                        .description("New User Special: Flat 20% OFF on your first PlayX order (One-time use)")
                        .build());
            }
        } catch (Exception ignored) {
            // Table may still be initializing on first boot
        }
    }

    @GetMapping("/api/coupons/active")
    public ResponseEntity<List<Coupon>> getActiveCoupons() {
        LocalDateTime now = LocalDateTime.now();
        List<Coupon> active = couponRepository.findByActiveTrueOrderByIdDesc().stream()
                .filter(c -> c.getExpiryDate() == null || c.getExpiryDate().isAfter(now))
                .toList();
        return ResponseEntity.ok(active);
    }

    @GetMapping("/api/admin/coupons")
    public ResponseEntity<List<Coupon>> getAllCoupons() {
        return ResponseEntity.ok(couponRepository.findAllByOrderByIdDesc());
    }

    @PostMapping("/api/admin/coupons")
    public ResponseEntity<Coupon> createCoupon(@RequestBody Coupon req) {
        validateCoupon(req, null);
        req.setId(null);
        return ResponseEntity.ok(couponRepository.save(req));
    }

    @PutMapping("/api/admin/coupons/{id}")
    public ResponseEntity<Coupon> updateCoupon(@PathVariable Long id, @RequestBody Coupon req) {
        Coupon existing = couponRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Coupon not found"));
        validateCoupon(req, id);
        existing.setCode(req.getCode());
        existing.setDiscountType(req.getDiscountType());
        existing.setDiscountValue(req.getDiscountValue());
        existing.setMinOrderAmount(req.getMinOrderAmount());
        existing.setMaxDiscount(req.getMaxDiscount());
        existing.setNewUsersOnly(req.getNewUsersOnly());
        existing.setOneTimePerUser(req.getOneTimePerUser());
        existing.setDescription(req.getDescription());
        existing.setExpiryDate(req.getExpiryDate());
        if (req.getActive() != null) {
            existing.setActive(req.getActive());
        }
        return ResponseEntity.ok(couponRepository.save(existing));
    }

    @PatchMapping("/api/admin/coupons/{id}/toggle")
    public ResponseEntity<Coupon> toggleCoupon(@PathVariable Long id) {
        Coupon existing = couponRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Coupon not found"));
        existing.setActive(!Boolean.TRUE.equals(existing.getActive()));
        return ResponseEntity.ok(couponRepository.save(existing));
    }

    @DeleteMapping("/api/admin/coupons/{id}")
    public ResponseEntity<Map<String, String>> deleteCoupon(@PathVariable Long id) {
        if (!couponRepository.existsById(id)) {
            throw new ResourceNotFoundException("Coupon not found");
        }
        couponRepository.deleteById(id);
        return ResponseEntity.ok(Map.of("message", "Coupon deleted successfully"));
    }

    private void validateCoupon(Coupon c, Long currentId) {
        if (c.getCode() == null || c.getCode().trim().isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Promo code is required");
        }
        String normalizedCode = c.getCode().trim().toUpperCase().replaceAll("\\s+", "");
        c.setCode(normalizedCode);

        couponRepository.findByCodeIgnoreCase(normalizedCode).ifPresent(other -> {
            if (currentId == null || !other.getId().equals(currentId)) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Promo code '" + normalizedCode + "' already exists");
            }
        });

        String type = c.getDiscountType() == null ? "PERCENTAGE" : c.getDiscountType().toUpperCase();
        if (!"PERCENTAGE".equals(type) && !"FLAT".equals(type)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Discount type must be PERCENTAGE or FLAT");
        }
        c.setDiscountType(type);

        if (c.getDiscountValue() == null || c.getDiscountValue().compareTo(BigDecimal.ZERO) <= 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Discount value must be greater than 0");
        }
        if ("PERCENTAGE".equals(type) && c.getDiscountValue().compareTo(BigDecimal.valueOf(90)) > 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Percentage discount cannot exceed 90%");
        }
        if (c.getMinOrderAmount() == null) {
            c.setMinOrderAmount(BigDecimal.ZERO);
        }
        if (c.getActive() == null) c.setActive(true);
        if (c.getNewUsersOnly() == null) c.setNewUsersOnly(false);
        if (c.getOneTimePerUser() == null) c.setOneTimePerUser(false);
    }
}
