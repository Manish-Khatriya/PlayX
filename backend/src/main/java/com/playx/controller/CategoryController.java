package com.playx.controller;

import com.playx.dto.ProductDtos.CategoryRequest;
import com.playx.entity.Brand;
import com.playx.entity.Category;
import com.playx.exception.ApiException;
import com.playx.exception.ResourceNotFoundException;
import com.playx.repository.BrandRepository;
import com.playx.repository.CategoryRepository;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class CategoryController {

    private final CategoryRepository categoryRepository;
    private final BrandRepository brandRepository;

    @GetMapping("/categories")
    public ResponseEntity<List<Category>> getCategories() {
        return ResponseEntity.ok(categoryRepository.findAll());
    }

    @PostMapping("/categories")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Category> createCategory(@Valid @RequestBody CategoryRequest req) {
        if (categoryRepository.existsByNameIgnoreCase(req.getName().trim())) {
            throw new ApiException(HttpStatus.CONFLICT, "Category already exists");
        }
        String slug = req.getName().trim().toLowerCase().replaceAll("[^a-z0-9]+", "-");
        Category category = Category.builder()
                .name(req.getName().trim())
                .slug(slug)
                .description(req.getDescription())
                .imageUrl(req.getImageUrl())
                .build();
        return ResponseEntity.status(HttpStatus.CREATED).body(categoryRepository.save(category));
    }

    @PutMapping("/categories/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Category> updateCategory(
            @PathVariable Long id,
            @Valid @RequestBody CategoryRequest req
    ) {
        Category cat = categoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Category not found"));
        cat.setName(req.getName().trim());
        cat.setSlug(req.getName().trim().toLowerCase().replaceAll("[^a-z0-9]+", "-"));
        cat.setDescription(req.getDescription());
        cat.setImageUrl(req.getImageUrl());
        return ResponseEntity.ok(categoryRepository.save(cat));
    }

    @DeleteMapping("/categories/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Map<String, String>> deleteCategory(@PathVariable Long id) {
        Category cat = categoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Category not found"));
        categoryRepository.delete(cat);
        return ResponseEntity.ok(Map.of("message", "Category deleted successfully"));
    }

    @GetMapping("/brands")
    public ResponseEntity<List<Brand>> getBrands() {
        return ResponseEntity.ok(brandRepository.findAll());
    }
}
