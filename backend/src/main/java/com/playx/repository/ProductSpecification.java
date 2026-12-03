package com.playx.repository;

import com.playx.entity.Product;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

public class ProductSpecification {

    public static Specification<Product> withFilters(
            String search,
            List<String> categories,
            List<String> brands,
            BigDecimal minPrice,
            BigDecimal maxPrice,
            BigDecimal minRating,
            Boolean inStock,
            Integer minDiscount,
            List<String> connectivity,
            Boolean featured
    ) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            if (search != null && !search.isBlank()) {
                String pattern = "%" + search.trim().toLowerCase() + "%";
                Join<Object, Object> brandJoin = root.join("brand");
                Join<Object, Object> categoryJoin = root.join("category");
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("name")), pattern),
                        cb.like(cb.lower(brandJoin.get("name")), pattern),
                        cb.like(cb.lower(categoryJoin.get("name")), pattern)
                ));
            }

            if (categories != null && !categories.isEmpty()) {
                List<String> lowerCats = categories.stream().map(String::toLowerCase).toList();
                predicates.add(cb.lower(root.get("category").get("name")).in(lowerCats));
            }

            if (brands != null && !brands.isEmpty()) {
                List<String> lowerBrands = brands.stream().map(String::toLowerCase).toList();
                predicates.add(cb.lower(root.get("brand").get("name")).in(lowerBrands));
            }

            if (minPrice != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("price"), minPrice));
            }

            if (maxPrice != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("price"), maxPrice));
            }

            if (minRating != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("rating"), minRating));
            }

            if (Boolean.TRUE.equals(inStock)) {
                predicates.add(cb.and(
                        cb.isTrue(root.get("inStock")),
                        cb.greaterThan(root.get("stockQuantity"), 0)
                ));
            }

            if (minDiscount != null && minDiscount > 0) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("discountPercent"), minDiscount));
            }

            if (connectivity != null && !connectivity.isEmpty()) {
                List<Predicate> connPreds = new ArrayList<>();
                for (String c : connectivity) {
                    connPreds.add(cb.like(cb.lower(root.get("connectivity")), "%" + c.toLowerCase() + "%"));
                }
                predicates.add(cb.or(connPreds.toArray(new Predicate[0])));
            }

            if (Boolean.TRUE.equals(featured)) {
                predicates.add(cb.isTrue(root.get("featured")));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }
}
