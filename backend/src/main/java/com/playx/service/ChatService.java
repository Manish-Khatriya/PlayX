package com.playx.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.playx.dto.ChatDtos.*;
import com.playx.entity.Order;
import com.playx.entity.Product;
import com.playx.entity.User;
import com.playx.repository.OrderRepository;
import com.playx.repository.ProductRepository;
import com.playx.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ChatService {

    private final ProductRepository productRepository;
    private final OrderRepository orderRepository;
    private final UserRepository userRepository;
    private final ObjectMapper objectMapper;

    @Value("${app.gemini.api-key:}")
    private String geminiApiKey;

    @Value("${app.gemini.model:gemini-2.5-flash}")
    private String geminiModel;

    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(8))
            .build();

    private static final Pattern BUDGET_PATTERN = Pattern.compile(
            "(?:under|below|less than|within|upto|up to|max|budget|ke andar|se kam|tak)?\\s*(?:₹|rs\\.?|inr)?\\s*(\\d{3,6})(?:\\s*k\\b)?",
            Pattern.CASE_INSENSITIVE
    );

    @Transactional(readOnly = true)
    public ChatResponse chat(ChatRequest req) {
        String userMessage = req.getMessage() == null ? "" : req.getMessage().trim();
        if (userMessage.isEmpty()) {
            return ChatResponse.builder()
                    .reply("Hey gamer! Ask me about PlayX gaming gear, budget recommendations, coupons, or your order status.")
                    .products(List.of())
                    .suggestions(List.of("Best headsets under ₹15,000", "Top gaming mice", "Track my order", "Delivery & returns"))
                    .poweredBy("PlayX Smart Assistant")
                    .build();
        }

        User currentUser = getOptionalCurrentUser();
        List<Order> recentOrders = currentUser != null
                ? orderRepository.findByUserIdOrderByCreatedAtDesc(currentUser.getId()).stream().limit(3).toList()
                : List.of();

        List<Product> matchedProducts = findRelevantProducts(userMessage);
        List<ChatProductCard> productCards = matchedProducts.stream()
                .map(this::toProductCard)
                .toList();

        List<String> suggestions = buildSuggestions(userMessage, !productCards.isEmpty(), currentUser != null);

        // Try Google Gemini API if API key is configured
        if (geminiApiKey != null && !geminiApiKey.isBlank()) {
            try {
                String aiReply = callGemini(userMessage, req.getHistory(), matchedProducts, currentUser, recentOrders);
                if (aiReply != null && !aiReply.isBlank()) {
                    return ChatResponse.builder()
                            .reply(aiReply.trim())
                            .products(productCards)
                            .suggestions(suggestions)
                            .poweredBy("PlayX AI • Gemini")
                            .build();
                }
            } catch (Exception ignored) {
                // Gracefully fall back to built-in PlayX Smart Assistant
            }
        }

        // Smart built-in fallback (instant, zero-failure, uses live MySQL products & orders)
        String fallbackReply = buildSmartFallbackReply(userMessage, matchedProducts, currentUser, recentOrders);
        return ChatResponse.builder()
                .reply(fallbackReply)
                .products(productCards)
                .suggestions(suggestions)
                .poweredBy("PlayX Smart Assistant")
                .build();
    }

    private User getOptionalCurrentUser() {
        try {
            Authentication auth = SecurityContextHolder.getContext().getAuthentication();
            if (auth == null || !auth.isAuthenticated() || "anonymousUser".equals(auth.getPrincipal())) {
                return null;
            }
            return userRepository.findByEmail(auth.getName()).orElse(null);
        } catch (Exception e) {
            return null;
        }
    }

    private List<Product> findRelevantProducts(String message) {
        String lower = message.toLowerCase();

        // Don't attach product cards if purely asking about order tracking / policies / greeting
        boolean isOrderOrPolicy = lower.contains("order") || lower.contains("track") || lower.contains("return")
                || lower.contains("refund") || lower.contains("cancel") || lower.contains("shipping")
                || lower.contains("delivery") || lower.contains("coupon") || lower.contains("payment")
                || lower.contains("razorpay") || lower.contains("cod") || lower.contains("address");

        boolean isProductIntent = lower.contains("headset") || lower.contains("headphone")
                || lower.contains("keyboard") || lower.contains("mouse") || lower.contains("mice")
                || lower.contains("mousepad") || lower.contains("mouse pad") || lower.contains("mat")
                || lower.contains("controller") || lower.contains("gamepad") || lower.contains("chair")
                || lower.contains("mic") || lower.contains("microphone") || lower.contains("monitor")
                || lower.contains("speaker") || lower.contains("soundbar") || lower.contains("laptop")
                || lower.contains("vr") || lower.contains("quest") || lower.contains("stream")
                || lower.contains("desk") || lower.contains("table") || lower.contains("console")
                || lower.contains("best") || lower.contains("recommend") || lower.contains("suggest")
                || lower.contains("buy") || lower.contains("cheap") || lower.contains("under")
                || lower.contains("budget") || lower.contains("price") || lower.contains("gear")
                || lower.contains("product") || lower.contains("razer") || lower.contains("logitech")
                || lower.contains("hyperx") || lower.contains("asus") || lower.contains("rog")
                || lower.contains("sony") || lower.contains("corsair") || lower.contains("steelseries")
                || lower.contains("elgato") || lower.contains("samsung");

        if (isOrderOrPolicy && !isProductIntent) {
            return List.of();
        }
        if (!isProductIntent) {
            return List.of();
        }

        BigDecimal maxBudget = extractMaxBudget(lower);
        List<Product> all = productRepository.findAll();

        // Score products by keyword, category, brand, and budget relevance
        String[] tokens = lower.replaceAll("[^a-z0-9\\s]", " ").split("\\s+");
        Set<String> stopWords = Set.of(
                "the", "a", "an", "for", "me", "my", "to", "in", "of", "and", "or", "is", "are",
                "best", "top", "good", "gaming", "under", "below", "budget", "price", "show",
                "batao", "dikhao", "chahiye", "ke", "andar", "se", "kam", "hai", "kya", "bhai", "suggest", "recommend"
        );

        List<String> keywords = Arrays.stream(tokens)
                .filter(t -> t.length() >= 2 && !stopWords.contains(t) && !t.matches("\\d+"))
                .toList();

        List<Map.Entry<Product, Integer>> scored = new ArrayList<>();
        for (Product p : all) {
            if (p.getStockQuantity() != null && p.getStockQuantity() <= 0) continue;
            if (maxBudget != null && p.getPrice() != null && p.getPrice().compareTo(maxBudget) > 0) continue;

            int score = 0;
            String name = (p.getName() != null ? p.getName() : "").toLowerCase();
            String cat = (p.getCategory() != null && p.getCategory().getName() != null ? p.getCategory().getName() : "").toLowerCase();
            String brand = (p.getBrand() != null && p.getBrand().getName() != null ? p.getBrand().getName() : "").toLowerCase();
            String desc = (p.getDescription() != null ? p.getDescription() : "").toLowerCase();

            for (String kw : keywords) {
                // Handle common singular/plural synonyms
                if (kw.equals("headphone") || kw.equals("headphones")) {
                    if (cat.contains("headset")) score += 8;
                } else if (kw.equals("mice") || kw.equals("mouse")) {
                    if (cat.equals("mice") || name.contains("mouse")) score += 8;
                } else if (kw.equals("gamepad")) {
                    if (cat.contains("controller")) score += 8;
                } else if (kw.equals("mic")) {
                    if (cat.contains("microphone")) score += 8;
                } else if (kw.equals("mat") || kw.equals("mousepad")) {
                    if (cat.contains("mouse pad")) score += 8;
                }

                if (cat.contains(kw)) score += 7;
                if (brand.contains(kw)) score += 6;
                if (name.contains(kw)) score += 5;
                if (desc.contains(kw)) score += 2;
            }

            if (keywords.isEmpty() && maxBudget != null) {
                score += 5;
            } else if (keywords.isEmpty() && (lower.contains("best") || lower.contains("top") || lower.contains("recommend"))) {
                score += (p.getFeatured() != null && p.getFeatured()) ? 6 : 3;
            }

            if (score > 0) {
                // Tie-breaker bonus for higher rating & featured
                if (p.getFeatured() != null && p.getFeatured()) score += 1;
                scored.add(Map.entry(p, score));
            }
        }

        scored.sort((a, b) -> {
            int cmp = Integer.compare(b.getValue(), a.getValue());
            if (cmp != 0) return cmp;
            double ra = a.getKey().getRating() != null ? a.getKey().getRating().doubleValue() : 4.5;
            double rb = b.getKey().getRating() != null ? b.getKey().getRating().doubleValue() : 4.5;
            return Double.compare(rb, ra);
        });

        return scored.stream().limit(4).map(Map.Entry::getKey).toList();
    }

    private BigDecimal extractMaxBudget(String lower) {
        // Match patterns like "15k", "under 10000", "₹20000"
        Matcher km = Pattern.compile("\\b(\\d{1,3})\\s*k\\b").matcher(lower);
        if (km.find()) {
            return BigDecimal.valueOf(Long.parseLong(km.group(1)) * 1000L);
        }
        Matcher m = BUDGET_PATTERN.matcher(lower);
        while (m.find()) {
            long val = Long.parseLong(m.group(1));
            if (val >= 500 && val <= 400000) {
                return BigDecimal.valueOf(val);
            }
        }
        return null;
    }

    private String callGemini(
            String userMessage,
            List<ChatTurn> history,
            List<Product> products,
            User currentUser,
            List<Order> recentOrders
    ) throws Exception {
        StringBuilder sys = new StringBuilder();
        sys.append("You are PlayX AI, the friendly, knowledgeable shopping assistant for PlayX Gaming Accessories Store (India). ");
        sys.append("Reply concisely (2-4 short sentences max), warm and helpful. Match the user's language (English or Hinglish). ");
        sys.append("Store Policies: Free shipping on orders above ₹500 (Standard 5 days free; Express ₹149 in 2 days). ");
        sys.append("Payments: Razorpay (UPI, Cards, NetBanking) and Cash on Delivery (COD). ");
        sys.append("Promo coupon: PLAYX10 for extra discount at checkout. 7-day easy returns & replacements. 100% authentic warranty. ");
        sys.append("Support: support@playxstore.in | +91 1800-419-7529. ");

        if (!products.isEmpty()) {
            sys.append("\nMatching live PlayX products (cards are already shown below your reply, so refer to them naturally without listing ugly URLs): ");
            for (Product p : products) {
                sys.append(String.format("[%s by %s — ₹%s, Rating %s/5]; ",
                        p.getName(),
                        p.getBrand() != null ? p.getBrand().getName() : "PlayX",
                        p.getPrice().toPlainString(),
                        p.getRating()));
            }
        }

        if (currentUser != null) {
            sys.append("\nLogged-in customer: ").append(currentUser.getFullName()).append(". ");
            if (!recentOrders.isEmpty()) {
                sys.append("Their recent orders: ");
                for (Order o : recentOrders) {
                    sys.append(String.format("[#%s | Status: %s | Payment: %s (%s) | Total: ₹%s]; ",
                            o.getOrderNumber(), o.getOrderStatus(), o.getPaymentStatus(),
                            o.getPaymentMethod(), o.getGrandTotal().toPlainString()));
                }
            } else {
                sys.append("They have no orders placed yet.");
            }
        } else {
            sys.append("\nUser is not logged in (guest). If they ask to track their order, politely tell them to log in first.");
        }

        List<Map<String, Object>> contents = new ArrayList<>();
        if (history != null) {
            int start = Math.max(0, history.size() - 6);
            for (int i = start; i < history.size(); i++) {
                ChatTurn t = history.get(i);
                if (t.getText() == null || t.getText().isBlank()) continue;
                String role = "assistant".equalsIgnoreCase(t.getRole()) ? "model" : "user";
                contents.add(Map.of("role", role, "parts", List.of(Map.of("text", t.getText()))));
            }
        }
        contents.add(Map.of("role", "user", "parts", List.of(Map.of("text", userMessage))));

        Map<String, Object> body = Map.of(
                "system_instruction", Map.of("parts", List.of(Map.of("text", sys.toString()))),
                "contents", contents,
                "generationConfig", Map.of("temperature", 0.6, "maxOutputTokens", 280)
        );

        List<String> candidateModels = new ArrayList<>();
        candidateModels.add(geminiModel);
        for (String alt : List.of("gemini-flash-latest", "gemini-flash-lite-latest", "gemini-2.5-flash-lite")) {
            if (!candidateModels.contains(alt)) {
                candidateModels.add(alt);
            }
        }

        String jsonBody = objectMapper.writeValueAsString(body);
        for (String model : candidateModels) {
            String url = "https://generativelanguage.googleapis.com/v1beta/models/" + model
                    + ":generateContent?key=" + geminiApiKey.trim();

            HttpRequest httpReq = HttpRequest.newBuilder()
                    .uri(URI.create(url))
                    .timeout(Duration.ofSeconds(12))
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(jsonBody))
                    .build();

            HttpResponse<String> response = httpClient.send(httpReq, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() >= 200 && response.statusCode() < 300) {
                JsonNode root = objectMapper.readTree(response.body());
                JsonNode textNode = root.path("candidates").path(0).path("content").path("parts").path(0).path("text");
                if (!textNode.isMissingNode() && !textNode.asText().isBlank()) {
                    return textNode.asText();
                }
            }
        }
        return null;
    }

    private String buildSmartFallbackReply(
            String message,
            List<Product> matchedProducts,
            User currentUser,
            List<Order> recentOrders
    ) {
        String lower = message.toLowerCase();

        if (lower.contains("order") || lower.contains("track")) {
            if (currentUser == null) {
                return "Apne orders track karne ke liye pehle Login kar le! Login ke baad My Dashboard → My Orders me live status aur invoice PDF dono mil jayenge.";
            }
            if (recentOrders.isEmpty()) {
                return "Hi " + currentUser.getFullName().split(" ")[0] + "! Abhi aapka koi order place nahi hua hai. Shop page se apna favorite gaming gear explore karo!";
            }
            Order latest = recentOrders.get(0);
            return String.format(
                    "Aapka latest order #%s abhi %s status me hai (Payment: %s • Total: ₹%s). Full tracking aur Invoice PDF ke liye My Orders check karein!",
                    latest.getOrderNumber(),
                    latest.getOrderStatus().replace("_", " "),
                    latest.getPaymentStatus(),
                    latest.getGrandTotal().toPlainString()
            );
        }

        if (lower.contains("coupon") || lower.contains("discount") || lower.contains("offer") || lower.contains("code")) {
            return "Checkout par promo code PLAYX10 use karo extra discount ke liye! Saath hi ₹500 se upar ke sabhi orders par Free Standard Shipping milti hai.";
        }

        if (lower.contains("return") || lower.contains("refund") || lower.contains("replace") || lower.contains("cancel")) {
            return "PlayX par 7-day easy returns & replacements available hain! Aap My Dashboard → My Orders se directly order cancel, return ya replace request kar sakte hain.";
        }

        if (lower.contains("shipping") || lower.contains("delivery")) {
            return "Standard Shipping (5 din) ₹500 se upar bilkul FREE hai, aur Express Delivery (2 din) sirf ₹149 me available hai!";
        }

        if (lower.contains("payment") || lower.contains("razorpay") || lower.contains("cod") || lower.contains("upi")) {
            return "Hum Razorpay (UPI, Debit/Credit Cards, NetBanking) aur Cash on Delivery (COD) dono support karte hain — 100% secure checkout!";
        }

        if (!matchedProducts.isEmpty()) {
            String topNames = matchedProducts.stream()
                    .limit(2)
                    .map(Product::getName)
                    .collect(Collectors.joining(" aur "));
            return "Ye rahe aapke liye best PlayX picks — jaise " + topNames + "! Niche cards pe click karke details dekh sakte ho ya seedha cart me add kar sakte ho.";
        }

        if (lower.matches("^(hi|hello|hey|hii|namaste|yo|bhai).*")) {
            return "Hey gamer! 🎮 Main PlayX AI Assistant hun. Mujhse kisi bhi gaming gear (headsets, keyboards, mice, monitors, VR), budget recommendation, coupon, ya apne order status ke baare me puch sakte ho!";
        }

        return "Main aapki gaming gear recommendations (e.g., 'best headset under 15000', 'top mechanical keyboards'), order tracking, coupons (PLAYX10), aur delivery/returns me help kar sakta hun. Batao kya dhund rahe ho?";
    }

    private List<String> buildSuggestions(String message, boolean hasProducts, boolean isLoggedIn) {
        if (hasProducts) {
            return List.of("Any coupon code?", "Delivery time?", "Best gaming keyboards");
        }
        String lower = message.toLowerCase();
        if (lower.contains("order") || lower.contains("track")) {
            return List.of("Return policy", "Best headsets under ₹15,000", "Coupon code?");
        }
        return isLoggedIn
                ? List.of("Best headsets under ₹15,000", "Top gaming mice", "Track my order")
                : List.of("Best headsets under ₹15,000", "Top gaming keyboards", "Delivery & returns");
    }

    private ChatProductCard toProductCard(Product p) {
        return ChatProductCard.builder()
                .id(p.getId())
                .name(p.getName())
                .brandName(p.getBrand() != null ? p.getBrand().getName() : "")
                .categoryName(p.getCategory() != null ? p.getCategory().getName() : "")
                .price(p.getPrice())
                .originalPrice(p.getOriginalPrice())
                .rating(p.getRating() != null ? p.getRating().doubleValue() : 4.5)
                .imageUrl(p.getImageUrl())
                .stockQuantity(p.getStockQuantity())
                .build();
    }
}
