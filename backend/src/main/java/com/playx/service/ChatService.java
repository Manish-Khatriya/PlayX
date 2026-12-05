package com.playx.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.playx.dto.ChatDtos.*;
import com.playx.entity.Coupon;
import com.playx.entity.FestivalOffer;
import com.playx.entity.Order;
import com.playx.entity.Product;
import com.playx.entity.User;
import com.playx.repository.CouponRepository;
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
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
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
    private final FestivalOfferService festivalOfferService;
    private final CouponRepository couponRepository;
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
                    .reply("Hey gamer! Ask me about PlayX gaming gear, live festival offers, promo codes, budget recommendations, or your order status.")
                    .products(List.of())
                    .suggestions(List.of("Active festival offers?", "Any promo code?", "Best headsets under ₹15,000", "Track my order"))
                    .poweredBy("PlayX Smart Assistant")
                    .build();
        }

        User currentUser = getOptionalCurrentUser();
        List<Order> recentOrders = currentUser != null
                ? orderRepository.findByUserIdOrderByCreatedAtDesc(currentUser.getId()).stream().limit(3).toList()
                : List.of();

        List<FestivalOffer> activeOffers = festivalOfferService.getActiveOffers();
        LocalDateTime now = LocalDateTime.now();
        List<Coupon> activeCoupons = couponRepository.findByActiveTrueOrderByIdDesc().stream()
                .filter(c -> c.getExpiryDate() == null || c.getExpiryDate().isAfter(now))
                .toList();

        List<Product> matchedProducts = findRelevantProducts(userMessage);
        List<ChatProductCard> productCards = matchedProducts.stream()
                .map(this::toProductCard)
                .toList();

        List<String> suggestions = buildSuggestions(userMessage, !productCards.isEmpty(), currentUser != null);

        // Try Google Gemini API if API key is configured
        if (geminiApiKey != null && !geminiApiKey.isBlank()) {
            try {
                String aiReply = callGemini(userMessage, req.getHistory(), matchedProducts, currentUser, recentOrders, activeOffers, activeCoupons);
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

        // Smart built-in fallback (instant, zero-failure, uses live MySQL products, offers, coupons & orders)
        String fallbackReply = buildSmartFallbackReply(userMessage, matchedProducts, currentUser, recentOrders, activeOffers, activeCoupons);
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

        // Don't attach product cards if purely asking about order tracking / policies / offers / coupons / greeting
        boolean isOrderOrPolicy = lower.contains("order") || lower.contains("track") || lower.contains("return")
                || lower.contains("refund") || lower.contains("cancel") || lower.contains("shipping")
                || lower.contains("delivery") || lower.contains("coupon") || lower.contains("promo")
                || lower.contains("offer") || lower.contains("festival") || lower.contains("sale")
                || lower.contains("discount") || lower.contains("payment") || lower.contains("razorpay")
                || lower.contains("cod") || lower.contains("address") || lower.contains("dark mode")
                || lower.contains("theme") || lower.contains("invoice");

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
            BigDecimal effectivePrice = festivalOfferService.getEffectivePrice(p);
            if (maxBudget != null && effectivePrice != null && effectivePrice.compareTo(maxBudget) > 0) continue;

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
            List<Order> recentOrders,
            List<FestivalOffer> activeOffers,
            List<Coupon> activeCoupons
    ) throws Exception {
        StringBuilder sys = new StringBuilder();
        sys.append("You are PlayX AI, the friendly, knowledgeable shopping assistant for PlayX Gaming Accessories Store (India). ");
        sys.append("Reply concisely (2-4 short sentences max), warm and helpful. Match the user's language (English or Hinglish). ");
        sys.append("Store Policies & Features: Free Standard Shipping (5 days) on orders above ₹500; Express Delivery (2 days) for ₹149. ");
        sys.append("Payments: 100% secure Razorpay (UPI, Cards, NetBanking) and Cash on Delivery (COD). ");
        sys.append("7-day easy returns & replacements, 100% authentic brand warranty, instant Order Confirmation with downloadable PDF Invoice (My Dashboard -> My Orders), Saved Addresses in Dashboard, Google Sign-In & Email OTP login, and Light/Dark Mode toggle in the top navbar. ");
        sys.append("Support: support@playxstore.in | +91 1800-419-7529. ");

        // Inject LIVE Active Festival & Flash Offers
        if (!activeOffers.isEmpty()) {
            sys.append("\nLIVE Active Festival/Flash Offers right now (automatic price deduction on product cards, cart & checkout — no code needed): ");
            DateTimeFormatter fmt = DateTimeFormatter.ofPattern("dd MMM, hh:mm a");
            for (FestivalOffer o : activeOffers) {
                String scopeDesc = formatOfferScope(o);
                String endStr = o.getEndTime() != null ? o.getEndTime().format(fmt) : "limited time";
                sys.append(String.format("[%s: Extra %d%% OFF on %s | Theme: %s | Ends: %s]; ",
                        o.getTitle(), o.getDiscountPercent(), scopeDesc, o.getFestivalTheme(), endStr));
            }
        } else {
            sys.append("\nLIVE Active Festival/Flash Offers: Currently no festival sale is active, though promo codes still apply in Cart.");
        }

        // Inject LIVE Active Promo Codes / Coupons
        if (!activeCoupons.isEmpty()) {
            sys.append("\nLIVE Active Promo Codes / Coupons (users can apply in Cart, and they stack on top of festival offers!): ");
            for (Coupon c : activeCoupons) {
                sys.append("[").append(formatCouponLine(c)).append("]; ");
            }
        } else {
            sys.append("\nLIVE Active Promo Codes: No active promo codes at the moment.");
        }

        if (!products.isEmpty()) {
            sys.append("\nMatching live PlayX products (cards with live prices are already shown below your reply, so refer to them naturally without listing ugly URLs): ");
            for (Product p : products) {
                BigDecimal effPrice = festivalOfferService.getEffectivePrice(p);
                Optional<FestivalOffer> offerOpt = festivalOfferService.getBestOfferForProduct(p);
                if (offerOpt.isPresent() && effPrice.compareTo(p.getPrice()) < 0) {
                    sys.append(String.format("[%s by %s — Offer Price ₹%s (was ₹%s, %d%% OFF via %s), Rating %s/5]; ",
                            p.getName(),
                            p.getBrand() != null ? p.getBrand().getName() : "PlayX",
                            effPrice.toPlainString(),
                            p.getPrice().toPlainString(),
                            offerOpt.get().getDiscountPercent(),
                            offerOpt.get().getTitle(),
                            p.getRating()));
                } else {
                    sys.append(String.format("[%s by %s — ₹%s, Rating %s/5]; ",
                            p.getName(),
                            p.getBrand() != null ? p.getBrand().getName() : "PlayX",
                            effPrice.toPlainString(),
                            p.getRating()));
                }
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
                "generationConfig", Map.of("temperature", 0.6, "maxOutputTokens", 650)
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
            List<Order> recentOrders,
            List<FestivalOffer> activeOffers,
            List<Coupon> activeCoupons
    ) {
        String lower = message.toLowerCase();

        if (lower.contains("order") || lower.contains("track") || lower.contains("invoice") || lower.contains("bill")) {
            if (currentUser == null) {
                return "Apne orders track karne aur Invoice PDF download karne ke liye pehle Login kar le! Login ke baad My Dashboard → My Orders me live status aur invoice dono mil jayenge.";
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

        if (lower.contains("festival") || lower.contains("offer") || lower.contains("sale")
                || lower.contains("diwali") || lower.contains("holi") || lower.contains("christmas") || lower.contains("flash")) {
            StringBuilder sb = new StringBuilder();
            if (!activeOffers.isEmpty()) {
                sb.append("🎉 Abhi live Festival/Flash Offers chal rahe hain (price automatically cut ho jata hai!):\n");
                for (FestivalOffer o : activeOffers) {
                    sb.append(String.format("• %s — Extra %d%% OFF on %s\n",
                            o.getTitle(), o.getDiscountPercent(), formatOfferScope(o)));
                }
            } else {
                sb.append("Abhi koi special festival sale live nahi hai, par aap promo codes use kar sakte ho!\n");
            }
            if (!activeCoupons.isEmpty()) {
                String codes = activeCoupons.stream()
                        .limit(3)
                        .map(this::formatCouponShort)
                        .collect(Collectors.joining(" | "));
                sb.append("🎟️ Active Promo Codes (Cart me apply karein): ").append(codes);
            }
            return sb.toString().trim();
        }

        if (lower.contains("coupon") || lower.contains("promo") || lower.contains("discount") || lower.contains("code") || lower.contains("new user")) {
            if (!activeCoupons.isEmpty()) {
                StringBuilder sb = new StringBuilder("🎟️ Ye rahe live PlayX Promo Codes (Cart page pe click karke apply kar sakte ho):\n");
                for (Coupon c : activeCoupons) {
                    sb.append("• ").append(formatCouponLine(c)).append("\n");
                }
                if (!activeOffers.isEmpty()) {
                    FestivalOffer top = activeOffers.get(0);
                    sb.append(String.format("✨ Plus '%s' (%d%% OFF on %s) automatically applied hai!",
                            top.getTitle(), top.getDiscountPercent(), formatOfferScope(top)));
                }
                return sb.toString().trim();
            }
            return "Abhi koi promo code active nahi hai, par ₹500 se upar ke sabhi orders par Free Standard Shipping milti hai!";
        }

        if (lower.contains("dark mode") || lower.contains("light mode") || lower.contains("theme")) {
            return "PlayX par full Dark Mode aur Light Mode available hai! Top navbar me Moon/Sun icon par click karke aap kabhi bhi theme switch kar sakte ho.";
        }

        if (lower.contains("address")) {
            return "Aap apne saved delivery addresses My Dashboard → Saved Addresses se manage kar sakte hain, aur checkout par 1-click me select kar sakte hain!";
        }

        if (lower.contains("return") || lower.contains("refund") || lower.contains("replace") || lower.contains("cancel")) {
            return "PlayX par 7-day easy returns & replacements available hain! Aap My Dashboard → My Orders se directly order cancel, return ya replace request kar sakte hain.";
        }

        if (lower.contains("shipping") || lower.contains("delivery")) {
            return "Standard Shipping (5 din) ₹500 se upar bilkul FREE hai, aur Express Delivery (2 din) sirf ₹149 me available hai!";
        }

        if (lower.contains("payment") || lower.contains("razorpay") || lower.contains("cod") || lower.contains("upi")) {
            return "Hum Razorpay (UPI, Debit/Credit Cards, NetBanking) aur Cash on Delivery (COD) dono support karte hain — 100% secure aur instant checkout!";
        }

        if (!matchedProducts.isEmpty()) {
            String topNames = matchedProducts.stream()
                    .limit(2)
                    .map(Product::getName)
                    .collect(Collectors.joining(" aur "));
            return "Ye rahe aapke liye best PlayX picks — jaise " + topNames + "! Niche cards pe live discounted price dekh sakte ho aur seedha cart me add kar sakte ho.";
        }

        if (lower.matches("^(hi|hello|hey|hii|namaste|yo|bhai).*")) {
            return "Hey gamer! 🎮 Main PlayX AI Assistant hun. Mujhse live festival offers, promo codes (jaise PLAYXNEW20), gaming gear recommendations, ya apne order status ke baare me puch sakte ho!";
        }

        return "Main aapki live festival offers, promo codes, gaming gear recommendations (e.g., 'best headset under 15000'), order tracking, aur delivery/returns me help kar sakta hun. Batao kya dhund rahe ho?";
    }

    private String formatOfferScope(FestivalOffer o) {
        String scope = o.getScopeType() == null ? "ALL" : o.getScopeType().toUpperCase();
        if ("PRODUCT".equals(scope) && o.getTargetProductName() != null) {
            return o.getTargetProductName();
        }
        if ("CATEGORY".equals(scope) && o.getTargetCategoryName() != null) {
            return o.getTargetCategoryName() + " category";
        }
        return "All Products";
    }

    private String formatCouponLine(Coupon c) {
        String disc = "PERCENTAGE".equalsIgnoreCase(c.getDiscountType())
                ? c.getDiscountValue().stripTrailingZeros().toPlainString() + "% OFF"
                : "₹" + c.getDiscountValue().stripTrailingZeros().toPlainString() + " OFF";
        StringBuilder sb = new StringBuilder(c.getCode()).append(" (").append(disc);
        if (c.getMaxDiscount() != null && c.getMaxDiscount().compareTo(BigDecimal.ZERO) > 0) {
            sb.append(", max ₹").append(c.getMaxDiscount().stripTrailingZeros().toPlainString());
        }
        if (c.getMinOrderAmount() != null && c.getMinOrderAmount().compareTo(BigDecimal.ZERO) > 0) {
            sb.append(", min order ₹").append(c.getMinOrderAmount().stripTrailingZeros().toPlainString());
        }
        if (Boolean.TRUE.equals(c.getNewUsersOnly())) {
            sb.append(" — NEW USERS ONLY, 1st order only, 1x use");
        } else if (Boolean.TRUE.equals(c.getOneTimePerUser())) {
            sb.append(" — 1x per user");
        }
        sb.append(")");
        return sb.toString();
    }

    private String formatCouponShort(Coupon c) {
        String disc = "PERCENTAGE".equalsIgnoreCase(c.getDiscountType())
                ? c.getDiscountValue().stripTrailingZeros().toPlainString() + "% OFF"
                : "₹" + c.getDiscountValue().stripTrailingZeros().toPlainString() + " OFF";
        String tag = Boolean.TRUE.equals(c.getNewUsersOnly()) ? " - New Users" : "";
        return c.getCode() + " (" + disc + tag + ")";
    }

    private List<String> buildSuggestions(String message, boolean hasProducts, boolean isLoggedIn) {
        if (hasProducts) {
            return List.of("Active festival offers?", "Any promo code?", "Delivery time?");
        }
        String lower = message.toLowerCase();
        if (lower.contains("offer") || lower.contains("festival") || lower.contains("sale")) {
            return List.of("Any promo code?", "Best controllers", "Best headsets under ₹15,000");
        }
        if (lower.contains("coupon") || lower.contains("promo") || lower.contains("code")) {
            return List.of("Active festival offers?", "Best gaming mice", "Delivery & returns");
        }
        if (lower.contains("order") || lower.contains("track")) {
            return List.of("Return policy", "Active festival offers?", "Any promo code?");
        }
        return isLoggedIn
                ? List.of("Active festival offers?", "Any promo code?", "Track my order")
                : List.of("Active festival offers?", "Any promo code?", "Best headsets under ₹15,000");
    }

    private ChatProductCard toProductCard(Product p) {
        BigDecimal effectivePrice = festivalOfferService.getEffectivePrice(p);
        BigDecimal displayOriginal = p.getOriginalPrice();
        if (effectivePrice.compareTo(p.getPrice()) < 0) {
            if (displayOriginal == null || displayOriginal.compareTo(p.getPrice()) <= 0) {
                displayOriginal = p.getPrice();
            }
        }
        return ChatProductCard.builder()
                .id(p.getId())
                .name(p.getName())
                .brandName(p.getBrand() != null ? p.getBrand().getName() : "")
                .categoryName(p.getCategory() != null ? p.getCategory().getName() : "")
                .price(effectivePrice)
                .originalPrice(displayOriginal)
                .rating(p.getRating() != null ? p.getRating().doubleValue() : 4.5)
                .imageUrl(p.getImageUrl())
                .stockQuantity(p.getStockQuantity())
                .build();
    }
}
