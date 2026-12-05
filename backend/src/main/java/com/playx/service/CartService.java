package com.playx.service;

import com.playx.dto.CartDtos.*;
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
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class CartService {

    private static final BigDecimal FREE_SHIPPING_THRESHOLD = BigDecimal.valueOf(999);
    private static final BigDecimal STANDARD_SHIPPING_FEE = BigDecimal.valueOf(99);

    private final CartRepository cartRepository;
    private final ProductRepository productRepository;
    private final CouponRepository couponRepository;
    private final OrderRepository orderRepository;
    private final FestivalOfferService festivalOfferService;
    private final SecurityUtils securityUtils;

    @Transactional
    public Cart getOrCreateCart(User user) {
        return cartRepository.findByUser(user).orElseGet(() ->
                cartRepository.save(Cart.builder().user(user).build())
        );
    }

    @Transactional
    public CartResponse getCurrentUserCart() {
        User user = securityUtils.getCurrentUser();
        return buildCartResponse(getOrCreateCart(user));
    }

    @Transactional
    public CartResponse addItem(AddToCartRequest req) {
        User user = securityUtils.getCurrentUser();
        Cart cart = getOrCreateCart(user);

        Product product = productRepository.findById(req.getProductId())
                .orElseThrow(() -> new ResourceNotFoundException("Product not found"));

        if (!Boolean.TRUE.equals(product.getInStock()) || product.getStockQuantity() <= 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Product is currently out of stock");
        }

        Optional<CartItem> existing = cart.getItems().stream()
                .filter(i -> i.getProduct().getId().equals(product.getId()))
                .findFirst();

        int newQty = req.getQuantity() != null ? req.getQuantity() : 1;
        if (existing.isPresent()) {
            CartItem item = existing.get();
            int totalQty = item.getQuantity() + newQty;
            if (totalQty > product.getStockQuantity()) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Only " + product.getStockQuantity() + " unit(s) available");
            }
            item.setQuantity(totalQty);
            if (req.getSelectedColor() != null) {
                item.setSelectedColor(req.getSelectedColor());
            }
        } else {
            if (newQty > product.getStockQuantity()) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Only " + product.getStockQuantity() + " unit(s) available");
            }
            CartItem item = CartItem.builder()
                    .cart(cart)
                    .product(product)
                    .quantity(newQty)
                    .selectedColor(req.getSelectedColor())
                    .build();
            cart.getItems().add(item);
        }

        cart.setUpdatedAt(LocalDateTime.now());
        Cart saved = cartRepository.save(cart);
        return buildCartResponse(saved);
    }

    @Transactional
    public CartResponse updateItemQuantity(Long cartItemId, Integer quantity) {
        User user = securityUtils.getCurrentUser();
        Cart cart = getOrCreateCart(user);

        CartItem item = cart.getItems().stream()
                .filter(i -> i.getId().equals(cartItemId))
                .findFirst()
                .orElseThrow(() -> new ResourceNotFoundException("Cart item not found"));

        if (quantity > item.getProduct().getStockQuantity()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Only " + item.getProduct().getStockQuantity() + " unit(s) available");
        }

        item.setQuantity(quantity);
        cart.setUpdatedAt(LocalDateTime.now());
        return buildCartResponse(cartRepository.save(cart));
    }

    @Transactional
    public CartResponse removeItem(Long cartItemId) {
        User user = securityUtils.getCurrentUser();
        Cart cart = getOrCreateCart(user);

        boolean removed = cart.getItems().removeIf(i -> i.getId().equals(cartItemId));
        if (!removed) {
            throw new ResourceNotFoundException("Cart item not found");
        }
        if (cart.getItems().isEmpty()) {
            cart.setCoupon(null);
        }
        cart.setUpdatedAt(LocalDateTime.now());
        return buildCartResponse(cartRepository.save(cart));
    }

    @Transactional
    public CartResponse applyCoupon(String code) {
        User user = securityUtils.getCurrentUser();
        Cart cart = getOrCreateCart(user);

        Coupon coupon = couponRepository.findByCodeIgnoreCase(code.trim())
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Invalid coupon code"));

        if (!Boolean.TRUE.equals(coupon.getActive())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "This coupon is no longer active");
        }
        if (coupon.getExpiryDate() != null && coupon.getExpiryDate().isBefore(LocalDateTime.now())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "This coupon has expired");
        }

        if (Boolean.TRUE.equals(coupon.getNewUsersOnly())) {
            long previousOrders = orderRepository.countByUserIdAndOrderStatusNot(user.getId(), "CANCELLED");
            if (previousOrders > 0) {
                throw new ApiException(
                        HttpStatus.BAD_REQUEST,
                        "This promo code is only valid for new users on their first order!"
                );
            }
        }

        if (Boolean.TRUE.equals(coupon.getOneTimePerUser()) || Boolean.TRUE.equals(coupon.getNewUsersOnly())) {
            boolean alreadyUsed = orderRepository.existsByUserIdAndCouponCodeIgnoreCaseAndOrderStatusNot(
                    user.getId(), coupon.getCode(), "CANCELLED"
            );
            if (alreadyUsed) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "You have already used this promo code!");
            }
        }

        BigDecimal subtotal = calculateSubtotal(cart);
        if (coupon.getMinOrderAmount() != null && subtotal.compareTo(coupon.getMinOrderAmount()) < 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Minimum order amount of ₹" + coupon.getMinOrderAmount() + " required");
        }

        cart.setCoupon(coupon);
        return buildCartResponse(cartRepository.save(cart));
    }

    @Transactional
    public CartResponse removeCoupon() {
        User user = securityUtils.getCurrentUser();
        Cart cart = getOrCreateCart(user);
        cart.setCoupon(null);
        return buildCartResponse(cartRepository.save(cart));
    }

    @Transactional
    public void clearCart(Cart cart) {
        cart.getItems().clear();
        cart.setCoupon(null);
        cart.setUpdatedAt(LocalDateTime.now());
        cartRepository.save(cart);
    }

    public BigDecimal calculateSubtotal(Cart cart) {
        return cart.getItems().stream()
                .map(i -> festivalOfferService.getEffectivePrice(i.getProduct())
                        .multiply(BigDecimal.valueOf(i.getQuantity())))
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    public BigDecimal calculateDiscount(Cart cart, BigDecimal subtotal) {
        Coupon coupon = cart.getCoupon();
        if (coupon == null || !Boolean.TRUE.equals(coupon.getActive())) {
            return BigDecimal.ZERO;
        }
        if (coupon.getMinOrderAmount() != null && subtotal.compareTo(coupon.getMinOrderAmount()) < 0) {
            return BigDecimal.ZERO;
        }
        BigDecimal discount;
        if ("PERCENTAGE".equalsIgnoreCase(coupon.getDiscountType())) {
            discount = subtotal.multiply(coupon.getDiscountValue())
                    .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
            if (coupon.getMaxDiscount() != null && discount.compareTo(coupon.getMaxDiscount()) > 0) {
                discount = coupon.getMaxDiscount();
            }
        } else {
            discount = coupon.getDiscountValue();
        }
        return discount.min(subtotal);
    }

    public BigDecimal calculateShipping(BigDecimal subtotal) {
        if (subtotal.compareTo(BigDecimal.ZERO) <= 0) return BigDecimal.ZERO;
        return subtotal.compareTo(FREE_SHIPPING_THRESHOLD) >= 0 ? BigDecimal.ZERO : STANDARD_SHIPPING_FEE;
    }

    public CartResponse buildCartResponse(Cart cart) {
        List<CartItemDto> itemDtos = cart.getItems().stream()
                .map(i -> {
                    BigDecimal unitPrice = festivalOfferService.getEffectivePrice(i.getProduct());
                    return CartItemDto.builder()
                            .id(i.getId())
                            .productId(i.getProduct().getId())
                            .productName(i.getProduct().getName())
                            .brandName(i.getProduct().getBrand().getName())
                            .productImage(i.getProduct().getImageUrl())
                            .unitPrice(unitPrice)
                            .quantity(i.getQuantity())
                            .lineTotal(unitPrice.multiply(BigDecimal.valueOf(i.getQuantity())))
                            .selectedColor(i.getSelectedColor())
                            .availableStock(i.getProduct().getStockQuantity())
                            .build();
                })
                .toList();

        BigDecimal subtotal = calculateSubtotal(cart);
        BigDecimal shipping = calculateShipping(subtotal);
        BigDecimal discount = calculateDiscount(cart, subtotal);
        BigDecimal grandTotal = subtotal.add(shipping).subtract(discount).max(BigDecimal.ZERO);
        int totalItems = cart.getItems().stream().mapToInt(CartItem::getQuantity).sum();

        BigDecimal festivalSavings = BigDecimal.ZERO;
        String festivalOfferTitle = null;
        for (CartItem ci : cart.getItems()) {
            Product prod = ci.getProduct();
            BigDecimal basePrice = prod.getPrice() != null ? prod.getPrice() : BigDecimal.ZERO;
            BigDecimal effPrice = festivalOfferService.getEffectivePrice(prod);
            if (basePrice.compareTo(effPrice) > 0) {
                festivalSavings = festivalSavings.add(
                        basePrice.subtract(effPrice).multiply(BigDecimal.valueOf(ci.getQuantity()))
                );
                if (festivalOfferTitle == null) {
                    festivalOfferTitle = festivalOfferService.getBestOfferForProduct(prod)
                            .map(FestivalOffer::getTitle)
                            .orElse("Festival Offer");
                }
            }
        }

        return CartResponse.builder()
                .items(itemDtos)
                .subtotal(subtotal)
                .shippingCharge(shipping)
                .discount(discount)
                .grandTotal(grandTotal)
                .couponCode(cart.getCoupon() != null ? cart.getCoupon().getCode() : null)
                .festivalSavings(festivalSavings)
                .festivalOfferTitle(festivalOfferTitle)
                .totalItems(totalItems)
                .build();
    }
}
