package com.playx.service;

import com.playx.dto.OrderDtos.WishlistItemDto;
import com.playx.entity.Product;
import com.playx.entity.User;
import com.playx.entity.Wishlist;
import com.playx.exception.ResourceNotFoundException;
import com.playx.repository.ProductRepository;
import com.playx.repository.WishlistRepository;
import com.playx.security.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class WishlistService {

    private final WishlistRepository wishlistRepository;
    private final ProductRepository productRepository;
    private final ProductService productService;
    private final SecurityUtils securityUtils;

    public List<WishlistItemDto> getCurrentUserWishlist() {
        User user = securityUtils.getCurrentUser();
        return wishlistRepository.findByUserIdOrderByCreatedAtDesc(user.getId())
                .stream()
                .map(w -> WishlistItemDto.builder()
                        .id(w.getId())
                        .productId(w.getProduct().getId())
                        .product(productService.toDto(w.getProduct()))
                        .build())
                .toList();
    }

    @Transactional
    public List<WishlistItemDto> addToWishlist(Long productId) {
        User user = securityUtils.getCurrentUser();
        if (wishlistRepository.findByUserIdAndProductId(user.getId(), productId).isEmpty()) {
            Product product = productRepository.findById(productId)
                    .orElseThrow(() -> new ResourceNotFoundException("Product not found"));
            wishlistRepository.save(Wishlist.builder().user(user).product(product).build());
        }
        return getCurrentUserWishlist();
    }

    @Transactional
    public List<WishlistItemDto> removeFromWishlist(Long productId) {
        User user = securityUtils.getCurrentUser();
        wishlistRepository.deleteByUserIdAndProductId(user.getId(), productId);
        return getCurrentUserWishlist();
    }
}
