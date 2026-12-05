package com.playx.service;

import com.playx.dto.ProductDtos.*;
import com.playx.entity.Brand;
import com.playx.entity.Category;
import com.playx.entity.FestivalOffer;
import com.playx.entity.Product;
import com.playx.exception.ResourceNotFoundException;
import com.playx.repository.BrandRepository;
import com.playx.repository.CategoryRepository;
import com.playx.repository.ProductRepository;
import com.playx.repository.ProductSpecification;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.*;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Arrays;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ProductService {

    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;
    private final BrandRepository brandRepository;
    private final FestivalOfferService festivalOfferService;

    public Page<ProductDto> getProducts(
            String search,
            String category,
            String brand,
            BigDecimal minPrice,
            BigDecimal maxPrice,
            BigDecimal minRating,
            Boolean inStock,
            Integer minDiscount,
            String connectivity,
            Boolean featured,
            String sortBy,
            int page,
            int size
    ) {
        List<String> categories = parseCsv(category);
        List<String> brands = parseCsv(brand);
        List<String> connectivities = parseCsv(connectivity);

        Specification<Product> spec = ProductSpecification.withFilters(
                search, categories, brands, minPrice, maxPrice,
                minRating, inStock, minDiscount, connectivities, featured
        );

        Sort sort = resolveSort(sortBy);
        Pageable pageable = PageRequest.of(Math.max(0, page), Math.min(Math.max(1, size), 50), sort);

        List<FestivalOffer> activeOffers = festivalOfferService.getActiveOffers();
        return productRepository.findAll(spec, pageable).map(p -> toDto(p, activeOffers));
    }

    public ProductDto getProductById(Long id) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found with id: " + id));
        return toDto(product);
    }

    @Transactional
    public ProductDto createProduct(ProductRequest req) {
        Brand brand = brandRepository.findById(req.getBrandId())
                .orElseThrow(() -> new ResourceNotFoundException("Brand not found"));
        Category category = categoryRepository.findById(req.getCategoryId())
                .orElseThrow(() -> new ResourceNotFoundException("Category not found"));

        int discountPercent = calculateDiscount(req.getPrice(), req.getOriginalPrice());

        Product product = Product.builder()
                .name(req.getName().trim())
                .description(req.getDescription())
                .specifications(req.getSpecifications())
                .brand(brand)
                .category(category)
                .price(req.getPrice())
                .originalPrice(req.getOriginalPrice())
                .discountPercent(discountPercent)
                .stockQuantity(req.getStockQuantity() != null ? req.getStockQuantity() : 0)
                .inStock(req.getStockQuantity() != null && req.getStockQuantity() > 0)
                .rating(req.getRating() != null ? req.getRating() : BigDecimal.valueOf(4.5))
                .imageUrl(req.getImageUrl())
                .galleryImages(req.getGalleryImages())
                .colors(req.getColors())
                .connectivity(req.getConnectivity())
                .featured(Boolean.TRUE.equals(req.getFeatured()))
                .build();

        return toDto(productRepository.save(product));
    }

    @Transactional
    public ProductDto updateProduct(Long id, ProductRequest req) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found with id: " + id));
        Brand brand = brandRepository.findById(req.getBrandId())
                .orElseThrow(() -> new ResourceNotFoundException("Brand not found"));
        Category category = categoryRepository.findById(req.getCategoryId())
                .orElseThrow(() -> new ResourceNotFoundException("Category not found"));

        product.setName(req.getName().trim());
        product.setDescription(req.getDescription());
        product.setSpecifications(req.getSpecifications());
        product.setBrand(brand);
        product.setCategory(category);
        product.setPrice(req.getPrice());
        product.setOriginalPrice(req.getOriginalPrice());
        product.setDiscountPercent(calculateDiscount(req.getPrice(), req.getOriginalPrice()));
        product.setStockQuantity(req.getStockQuantity() != null ? req.getStockQuantity() : 0);
        product.setInStock(product.getStockQuantity() > 0);
        if (req.getRating() != null) product.setRating(req.getRating());
        product.setImageUrl(req.getImageUrl());
        product.setGalleryImages(req.getGalleryImages());
        product.setColors(req.getColors());
        product.setConnectivity(req.getConnectivity());
        product.setFeatured(Boolean.TRUE.equals(req.getFeatured()));

        return toDto(productRepository.save(product));
    }

    @Transactional
    public void deleteProduct(Long id) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found with id: " + id));
        productRepository.delete(product);
    }

    public ProductDto toDto(Product p) {
        return toDto(p, festivalOfferService.getActiveOffers());
    }

    public ProductDto toDto(Product p, List<FestivalOffer> activeOffers) {
        BigDecimal effectivePrice = festivalOfferService.getEffectivePrice(p, activeOffers);
        BigDecimal displayOriginal = (p.getOriginalPrice() != null && p.getOriginalPrice().compareTo(p.getPrice()) > 0)
                ? p.getOriginalPrice()
                : p.getPrice();
        int effectiveDiscount = calculateDiscount(effectivePrice, displayOriginal);

        return ProductDto.builder()
                .id(p.getId())
                .name(p.getName())
                .description(p.getDescription())
                .specifications(p.getSpecifications())
                .brandId(p.getBrand().getId())
                .brandName(p.getBrand().getName())
                .categoryId(p.getCategory().getId())
                .categoryName(p.getCategory().getName())
                .price(effectivePrice)
                .originalPrice(displayOriginal)
                .discountPercent(effectiveDiscount)
                .stockQuantity(p.getStockQuantity())
                .rating(p.getRating())
                .reviewCount(p.getReviewCount())
                .salesCount(p.getSalesCount())
                .imageUrl(p.getImageUrl())
                .galleryImages(p.getGalleryImages())
                .colors(p.getColors())
                .connectivity(p.getConnectivity())
                .inStock(Boolean.TRUE.equals(p.getInStock()) && p.getStockQuantity() > 0)
                .featured(p.getFeatured())
                .createdAt(p.getCreatedAt())
                .build();
    }

    private int calculateDiscount(BigDecimal price, BigDecimal originalPrice) {
        if (originalPrice == null || price == null || originalPrice.compareTo(price) <= 0) {
            return 0;
        }
        return originalPrice.subtract(price)
                .multiply(BigDecimal.valueOf(100))
                .divide(originalPrice, 0, RoundingMode.HALF_UP)
                .intValue();
    }

    private Sort resolveSort(String sortBy) {
        if (sortBy == null) return Sort.by(Sort.Direction.DESC, "salesCount", "rating");
        return switch (sortBy.toLowerCase()) {
            case "price_asc" -> Sort.by(Sort.Direction.ASC, "price");
            case "price_desc" -> Sort.by(Sort.Direction.DESC, "price");
            case "newest" -> Sort.by(Sort.Direction.DESC, "createdAt");
            case "rating_desc" -> Sort.by(Sort.Direction.DESC, "rating", "reviewCount");
            case "best_selling" -> Sort.by(Sort.Direction.DESC, "salesCount");
            case "discount_desc" -> Sort.by(Sort.Direction.DESC, "discountPercent");
            default -> Sort.by(Sort.Direction.DESC, "salesCount", "rating");
        };
    }

    private List<String> parseCsv(String raw) {
        if (raw == null || raw.isBlank()) return List.of();
        return Arrays.stream(raw.split(","))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .toList();
    }
}
