package com.playx.controller;

import com.playx.dto.OrderDtos.WishlistItemDto;
import com.playx.dto.OrderDtos.WishlistRequest;
import com.playx.service.WishlistService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/wishlist")
@RequiredArgsConstructor
public class WishlistController {

    private final WishlistService wishlistService;

    @GetMapping
    public ResponseEntity<List<WishlistItemDto>> getWishlist() {
        return ResponseEntity.ok(wishlistService.getCurrentUserWishlist());
    }

    @PostMapping
    public ResponseEntity<List<WishlistItemDto>> add(@Valid @RequestBody WishlistRequest req) {
        return ResponseEntity.ok(wishlistService.addToWishlist(req.getProductId()));
    }

    @DeleteMapping("/{productId}")
    public ResponseEntity<List<WishlistItemDto>> remove(@PathVariable Long productId) {
        return ResponseEntity.ok(wishlistService.removeFromWishlist(productId));
    }
}
