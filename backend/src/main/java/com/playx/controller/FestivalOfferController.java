package com.playx.controller;

import com.playx.entity.FestivalOffer;
import com.playx.service.FestivalOfferService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequiredArgsConstructor
public class FestivalOfferController {

    private final FestivalOfferService offerService;

    @GetMapping("/api/offers/active")
    public ResponseEntity<List<FestivalOffer>> getActiveOffers() {
        return ResponseEntity.ok(offerService.getActiveOffers());
    }

    @GetMapping("/api/admin/offers")
    public ResponseEntity<List<FestivalOffer>> getAllOffers() {
        return ResponseEntity.ok(offerService.getAllOffers());
    }

    @PostMapping("/api/admin/offers")
    public ResponseEntity<FestivalOffer> createOffer(@RequestBody FestivalOffer request) {
        return ResponseEntity.ok(offerService.createOffer(request));
    }

    @PutMapping("/api/admin/offers/{id}")
    public ResponseEntity<FestivalOffer> updateOffer(@PathVariable Long id, @RequestBody FestivalOffer request) {
        return ResponseEntity.ok(offerService.updateOffer(id, request));
    }

    @PatchMapping("/api/admin/offers/{id}/toggle")
    public ResponseEntity<FestivalOffer> toggleOffer(@PathVariable Long id) {
        return ResponseEntity.ok(offerService.toggleOffer(id));
    }

    @DeleteMapping("/api/admin/offers/{id}")
    public ResponseEntity<Map<String, String>> deleteOffer(@PathVariable Long id) {
        offerService.deleteOffer(id);
        return ResponseEntity.ok(Map.of("message", "Offer deleted successfully"));
    }
}
