package com.playx.service;

import com.playx.entity.Product;
import com.playx.entity.ProductReview;
import com.playx.entity.User;
import com.playx.exception.ApiException;
import com.playx.exception.ResourceNotFoundException;
import com.playx.repository.ProductRepository;
import com.playx.repository.ProductReviewRepository;
import com.playx.security.SecurityUtils;
import lombok.*;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ReviewService {

    private final ProductReviewRepository reviewRepository;
    private final ProductRepository productRepository;
    private final SecurityUtils securityUtils;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ReviewDto {
        private Long id;
        private Long productId;
        private String productName;
        private String productImage;
        private Long userId;
        private String userName;
        private Integer rating;
        private String title;
        private String comment;
        private LocalDateTime createdAt;
    }

    public List<ReviewDto> getProductReviews(Long productId) {
        return reviewRepository.findByProductIdOrderByCreatedAtDesc(productId)
                .stream()
                .map(this::toDto)
                .toList();
    }

    public List<ReviewDto> getTopReviewsForAdmin() {
        return reviewRepository.findTop10ByOrderByRatingDescCreatedAtDesc()
                .stream()
                .map(this::toDto)
                .toList();
    }

    public List<ReviewDto> getAllReviewsForAdmin() {
        return reviewRepository.findAllByOrderByCreatedAtDesc()
                .stream()
                .map(this::toDto)
                .toList();
    }

    @Transactional
    public ReviewDto addReview(Long productId, Integer rating, String title, String comment) {
        if (rating == null || rating < 1 || rating > 5) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Rating must be between 1 and 5 stars");
        }
        if (comment == null || comment.trim().length() < 3) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Please write a short review comment");
        }

        User user = securityUtils.getCurrentUser();
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found"));

        ProductReview review = reviewRepository.save(ProductReview.builder()
                .product(product)
                .user(user)
                .rating(rating)
                .title(title != null ? title.trim() : null)
                .comment(comment.trim())
                .build());

        // Recalculate product rating & review count from database
        List<ProductReview> allForProduct = reviewRepository.findByProductIdOrderByCreatedAtDesc(productId);
        double avg = allForProduct.stream().mapToInt(ProductReview::getRating).average().orElse(4.5);
        product.setRating(BigDecimal.valueOf(avg).setScale(2, RoundingMode.HALF_UP));
        product.setReviewCount(allForProduct.size());
        productRepository.save(product);

        return toDto(review);
    }

    @Transactional
    public void deleteReview(Long reviewId) {
        ProductReview rev = reviewRepository.findById(reviewId)
                .orElseThrow(() -> new ResourceNotFoundException("Review not found"));
        reviewRepository.delete(rev);
    }

    private ReviewDto toDto(ProductReview r) {
        return ReviewDto.builder()
                .id(r.getId())
                .productId(r.getProduct().getId())
                .productName(r.getProduct().getName())
                .productImage(r.getProduct().getImageUrl())
                .userId(r.getUser().getId())
                .userName(r.getUser().getFullName())
                .rating(r.getRating())
                .title(r.getTitle())
                .comment(r.getComment())
                .createdAt(r.getCreatedAt())
                .build();
    }
}
