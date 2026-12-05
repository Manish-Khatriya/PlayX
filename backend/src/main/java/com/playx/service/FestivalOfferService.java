package com.playx.service;

import com.playx.entity.Category;
import com.playx.entity.FestivalOffer;
import com.playx.entity.Product;
import com.playx.exception.ApiException;
import com.playx.exception.ResourceNotFoundException;
import com.playx.repository.CategoryRepository;
import com.playx.repository.FestivalOfferRepository;
import com.playx.repository.ProductRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class FestivalOfferService {

    private final FestivalOfferRepository offerRepository;
    private final CategoryRepository categoryRepository;
    private final ProductRepository productRepository;

    private static final ZoneId STORE_ZONE = ZoneId.of("Asia/Kolkata");
    private static final long ACTIVE_CACHE_TTL_MS = 30_000L;

    private volatile List<FestivalOffer> cachedActiveOffers;
    private volatile long activeCacheUpdatedAt = 0L;

    public List<FestivalOffer> getActiveOffers() {
        long nowMs = System.currentTimeMillis();
        List<FestivalOffer> snapshot = cachedActiveOffers;
        if (snapshot != null && (nowMs - activeCacheUpdatedAt) < ACTIVE_CACHE_TTL_MS) {
            return snapshot;
        }
        List<FestivalOffer> fresh = offerRepository.findCurrentlyActive(LocalDateTime.now(STORE_ZONE));
        cachedActiveOffers = fresh;
        activeCacheUpdatedAt = nowMs;
        return fresh;
    }

    public void evictActiveCache() {
        cachedActiveOffers = null;
        activeCacheUpdatedAt = 0L;
    }

    public Optional<FestivalOffer> getBestOfferForProduct(Product product) {
        return getBestOfferForProduct(product, getActiveOffers());
    }

    public Optional<FestivalOffer> getBestOfferForProduct(Product product, List<FestivalOffer> activeOffers) {
        if (product == null || activeOffers == null || activeOffers.isEmpty()) return Optional.empty();

        Long productId = product.getId();
        Long categoryId = product.getCategory() != null ? product.getCategory().getId() : null;

        return activeOffers.stream()
                .filter(o -> {
                    String scope = o.getScopeType() == null ? "ALL" : o.getScopeType().toUpperCase();
                    if ("PRODUCT".equals(scope)) {
                        return productId != null && productId.equals(o.getTargetProductId());
                    }
                    if ("CATEGORY".equals(scope)) {
                        return categoryId != null && categoryId.equals(o.getTargetCategoryId());
                    }
                    return "ALL".equals(scope);
                })
                .max(Comparator.comparingInt(o -> o.getDiscountPercent() == null ? 0 : o.getDiscountPercent()));
    }

    public BigDecimal getEffectivePrice(Product product) {
        return getEffectivePrice(product, getActiveOffers());
    }

    public BigDecimal getEffectivePrice(Product product, List<FestivalOffer> activeOffers) {
        if (product == null || product.getPrice() == null) return BigDecimal.ZERO;
        Optional<FestivalOffer> bestOffer = getBestOfferForProduct(product, activeOffers);
        if (bestOffer.isEmpty() || bestOffer.get().getDiscountPercent() == null || bestOffer.get().getDiscountPercent() <= 0) {
            return product.getPrice();
        }
        int extraPct = Math.min(90, Math.max(1, bestOffer.get().getDiscountPercent()));
        BigDecimal multiplier = BigDecimal.valueOf(100 - extraPct);
        return product.getPrice()
                .multiply(multiplier)
                .divide(BigDecimal.valueOf(100), 0, RoundingMode.HALF_UP);
    }

    public List<FestivalOffer> getAllOffers() {
        return offerRepository.findAllByOrderByCreatedAtDesc();
    }

    @Transactional
    public FestivalOffer createOffer(FestivalOffer req) {
        validateAndHydrate(req);
        req.setId(null);
        FestivalOffer saved = offerRepository.save(req);
        evictActiveCache();
        return saved;
    }

    @Transactional
    public FestivalOffer updateOffer(Long id, FestivalOffer req) {
        FestivalOffer existing = offerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Offer not found"));
        validateAndHydrate(req);
        existing.setTitle(req.getTitle());
        existing.setSubtitle(req.getSubtitle());
        existing.setDiscountPercent(req.getDiscountPercent());
        existing.setScopeType(req.getScopeType());
        existing.setTargetCategoryId(req.getTargetCategoryId());
        existing.setTargetCategoryName(req.getTargetCategoryName());
        existing.setTargetProductId(req.getTargetProductId());
        existing.setTargetProductName(req.getTargetProductName());
        existing.setFestivalTheme(req.getFestivalTheme());
        existing.setStartTime(req.getStartTime());
        existing.setEndTime(req.getEndTime());
        if (req.getActive() != null) {
            existing.setActive(req.getActive());
        }
        FestivalOffer saved = offerRepository.save(existing);
        evictActiveCache();
        return saved;
    }

    @Transactional
    public FestivalOffer toggleOffer(Long id) {
        FestivalOffer existing = offerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Offer not found"));
        existing.setActive(!Boolean.TRUE.equals(existing.getActive()));
        FestivalOffer saved = offerRepository.save(existing);
        evictActiveCache();
        return saved;
    }

    @Transactional
    public void deleteOffer(Long id) {
        if (!offerRepository.existsById(id)) {
            throw new ResourceNotFoundException("Offer not found");
        }
        offerRepository.deleteById(id);
        evictActiveCache();
    }

    private void validateAndHydrate(FestivalOffer offer) {
        if (offer.getTitle() == null || offer.getTitle().trim().isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Offer title is required");
        }
        offer.setTitle(offer.getTitle().trim());
        if (offer.getSubtitle() != null) {
            offer.setSubtitle(offer.getSubtitle().trim());
        }
        if (offer.getDiscountPercent() == null || offer.getDiscountPercent() < 1 || offer.getDiscountPercent() > 90) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Discount percent must be between 1 and 90");
        }
        if (offer.getEndTime() == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Offer end time is required");
        }
        if (offer.getStartTime() == null) {
            offer.setStartTime(LocalDateTime.now(STORE_ZONE));
        }
        if (!offer.getEndTime().isAfter(offer.getStartTime())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "End time must be after start time");
        }

        String scope = offer.getScopeType() == null ? "ALL" : offer.getScopeType().toUpperCase();
        offer.setScopeType(scope);

        if ("CATEGORY".equals(scope)) {
            if (offer.getTargetCategoryId() == null) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Please select a category for this offer");
            }
            Category cat = categoryRepository.findById(offer.getTargetCategoryId())
                    .orElseThrow(() -> new ResourceNotFoundException("Selected category not found"));
            offer.setTargetCategoryName(cat.getName());
            offer.setTargetProductId(null);
            offer.setTargetProductName(null);
        } else if ("PRODUCT".equals(scope)) {
            if (offer.getTargetProductId() == null) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Please select a product for this offer");
            }
            Product prod = productRepository.findById(offer.getTargetProductId())
                    .orElseThrow(() -> new ResourceNotFoundException("Selected product not found"));
            offer.setTargetProductName(prod.getName());
            offer.setTargetCategoryId(null);
            offer.setTargetCategoryName(null);
        } else {
            offer.setScopeType("ALL");
            offer.setTargetCategoryId(null);
            offer.setTargetCategoryName(null);
            offer.setTargetProductId(null);
            offer.setTargetProductName(null);
        }

        String theme = offer.getFestivalTheme() == null ? "FLASH_SALE" : offer.getFestivalTheme().toUpperCase();
        offer.setFestivalTheme(theme);
    }
}
