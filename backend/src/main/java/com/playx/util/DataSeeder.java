package com.playx.util;

import org.springframework.context.annotation.Profile;
import com.playx.entity.*;
import com.playx.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Component
@Profile("seed-demo")
@RequiredArgsConstructor
public class DataSeeder implements CommandLineRunner {

        private final RoleRepository roleRepository;
        private final UserRepository userRepository;
        private final CategoryRepository categoryRepository;
        private final BrandRepository brandRepository;
        private final ProductRepository productRepository;
        private final CouponRepository couponRepository;
        private final PasswordEncoder passwordEncoder;

        @Override
        public void run(String... args) {
                Role userRole = roleRepository.findByName("ROLE_USER")
                                .orElseGet(() -> roleRepository.save(Role.builder().name("ROLE_USER").build()));
                Role adminRole = roleRepository.findByName("ROLE_ADMIN")
                                .orElseGet(() -> roleRepository.save(Role.builder().name("ROLE_ADMIN").build()));

                if (!userRepository.existsByEmail("manish@playx.com")) {
                        userRepository.save(User.builder()
                                        .fullName("Manish Khatriya (Admin)")
                                        .email("manish@playx.com")
                                        .password(passwordEncoder.encode("MKPlayx@123"))
                                        .phone("+91 9876543210")
                                        .active(true)
                                        .emailVerified(true)
                                        .roles(Set.of(adminRole, userRole))
                                        .build());
                }

                if (!userRepository.existsByEmail("admin@playx.com")) {
                        userRepository.save(User.builder()
                                        .fullName("PlayX Admin")
                                        .email("admin@playx.com")
                                        .password(passwordEncoder.encode("Admin@123"))
                                        .phone("+91 9876543210")
                                        .active(true)
                                        .emailVerified(true)
                                        .roles(Set.of(adminRole, userRole))
                                        .build());
                }

                if (!userRepository.existsByEmail("user@playx.com")) {
                        userRepository.save(User.builder()
                                        .fullName("Manish Khatriya")
                                        .email("user@playx.com")
                                        .password(passwordEncoder.encode("User@123"))
                                        .phone("+91 9826012345")
                                        .active(true)
                                        .roles(Set.of(userRole))
                                        .build());
                }

                // Seed Categories
                Map<String, Category> cats = Map.of(
                                "Headsets",
                                ensureCategory("Headsets", "headsets", "Immersive studio-grade gaming headsets"),
                                "Controllers",
                                ensureCategory("Controllers", "controllers", "Ergonomic wireless and pro controllers"),
                                "Keyboards",
                                ensureCategory("Keyboards", "keyboards", "Mechanical RGB esports keyboards"),
                                "Mice", ensureCategory("Mice", "mice", "Ultra-lightweight precision gaming mice"),
                                "Mouse Pads",
                                ensureCategory("Mouse Pads", "mouse-pads", "Speed & control extended desk mats"),
                                "Gaming Chairs",
                                ensureCategory("Gaming Chairs", "gaming-chairs", "Ergonomic lumbar support chairs"));

                // Seed Brands
                Map<String, Brand> brands = Map.of(
                                "HyperX", ensureBrand("HyperX", "hyperx"),
                                "Razer", ensureBrand("Razer", "razer"),
                                "Logitech", ensureBrand("Logitech", "logitech"),
                                "Sony", ensureBrand("Sony", "sony"),
                                "SteelSeries", ensureBrand("SteelSeries", "steelseries"),
                                "Corsair", ensureBrand("Corsair", "corsair"));

                // Seed Coupons
                if (couponRepository.findByCodeIgnoreCase("PLAYX10").isEmpty()) {
                        couponRepository.save(Coupon.builder()
                                        .code("PLAYX10")
                                        .discountType("PERCENTAGE")
                                        .discountValue(BigDecimal.valueOf(10))
                                        .minOrderAmount(BigDecimal.valueOf(1000))
                                        .maxDiscount(BigDecimal.valueOf(2500))
                                        .active(true)
                                        .expiryDate(LocalDateTime.now().plusYears(1))
                                        .build());
                }
                if (couponRepository.findByCodeIgnoreCase("GAMER500").isEmpty()) {
                        couponRepository.save(Coupon.builder()
                                        .code("GAMER500")
                                        .discountType("FLAT")
                                        .discountValue(BigDecimal.valueOf(500))
                                        .minOrderAmount(BigDecimal.valueOf(2999))
                                        .active(true)
                                        .expiryDate(LocalDateTime.now().plusYears(1))
                                        .build());
                }

                // Seed Sample Gaming Accessories if empty
                if (productRepository.count() == 0) {
                        List<Product> sampleProducts = List.of(
                                        buildProduct("HyperX Cloud III Gaming Headset",
                                                        "Experience superior comfort, crystal-clear DTS spatial audio, and immersive sound with angled 53mm drivers.",
                                                        "Drivers: 53mm Angled|Audio: DTS Headphone:X Spatial|Mic: Detachable Noise-Cancelling|Cushions: Signature Memory Foam",
                                                        brands.get("HyperX"), cats.get("Headsets"), 8499, 11999, 25,
                                                        4.8, 1242, 340,
                                                        "https://images.unsplash.com/photo-1599669454699-248893623440?auto=format&fit=crop&w=700&q=85",
                                                        "Black/Blue,Black/Red", "Wired", true),

                                        buildProduct("Razer DeathAdder V3 Pro Mouse",
                                                        "Ultra-lightweight 63g ergonomic esports mouse with Focus Pro 30K optical sensor and HyperSpeed Wireless.",
                                                        "Sensor: Focus Pro 30K DPI|Weight: 63g Ultra-Light|Battery: Up to 90 Hours|Switches: Gen-3 Optical",
                                                        brands.get("Razer"), cats.get("Mice"), 7499, 9999, 32, 4.9, 890,
                                                        410,
                                                        "https://images.unsplash.com/photo-1527814050087-3793815479db?auto=format&fit=crop&w=700&q=85",
                                                        "Matte Black,White Edition", "Wireless", true),

                                        buildProduct("Logitech G733 Lightspeed Headset",
                                                        "Vibrant wireless gaming headset with suspension headband, BLUE VO!CE mic filters, and LIGHTSYNC RGB.",
                                                        "Wireless: 2.4GHz Lightspeed|Weight: 278g Lightweight|Battery: 29 Hours|Lighting: Dual-zone RGB",
                                                        brands.get("Logitech"), cats.get("Headsets"), 11999, 14999, 18,
                                                        4.7, 650, 220,
                                                        "https://images.unsplash.com/photo-1618366712010-f4ae9c647dcb?auto=format&fit=crop&w=700&q=85",
                                                        "Ice Blue,White,Black", "Wireless", true),

                                        buildProduct("Sony DualSense Wireless Controller",
                                                        "Next-gen haptic feedback, adaptive triggers, and built-in microphone for PS5 and PC gaming.",
                                                        "Feedback: Dual Actuators Haptics|Triggers: Adaptive Resistance|Connectivity: Bluetooth & USB-C|Audio: Built-in Mic & 3.5mm Jack",
                                                        brands.get("Sony"), cats.get("Controllers"), 5999, 6990, 45,
                                                        4.9, 2150, 580,
                                                        "https://images.unsplash.com/photo-1606144042614-b2417e99c4e3?auto=format&fit=crop&w=700&q=85",
                                                        "Glacier White,Cobalt Blue,Midnight Black", "Bluetooth", true),

                                        buildProduct("SteelSeries Arctis Nova 7 Wireless",
                                                        "Simultaneous 2.4GHz and Bluetooth audio mixing with 38-hour battery life and ClearCast Gen 2 mic.",
                                                        "Audio: 360° Spatial Audio|Dual Wireless: 2.4GHz + Bluetooth|Battery: 38 Hours USB-C Fast Charge|Comfort: AirWeave Ear Cushions",
                                                        brands.get("SteelSeries"), cats.get("Headsets"), 14999, 18999,
                                                        14, 4.8, 420, 195,
                                                        "https://images.unsplash.com/photo-1583394838336-acd977736f90?auto=format&fit=crop&w=700&q=85",
                                                        "Stealth Black,Arctic White", "Wireless", true),

                                        buildProduct("Corsair K70 RGB Pro Mechanical Keyboard",
                                                        "Tournament-grade aluminum frame mechanical keyboard with Cherry MX Speed switches and 8,000Hz polling.",
                                                        "Switches: Cherry MX Speed RGB|Frame: Brushed Aluminum|Polling Rate: 8000Hz AXON|Keycaps: PBT Double-Shot",
                                                        brands.get("Corsair"), cats.get("Keyboards"), 12499, 15999, 20,
                                                        4.8, 530, 275,
                                                        "https://images.unsplash.com/photo-1618384887929-16ec33fab9ef?auto=format&fit=crop&w=700&q=85",
                                                        "Black,Silver/White", "USB", true),

                                        buildProduct("SteelSeries QcK Prism XL Mouse Pad",
                                                        "Micro-woven cloth gaming surface optimized for low and high DPI tracking with 2-zone RGB edge illumination.",
                                                        "Size: 900mm x 300mm XL|Surface: Micro-Woven Cloth|Base: Non-Slip Rubber|Lighting: 2-Zone Prism RGB",
                                                        brands.get("SteelSeries"), cats.get("Mouse Pads"), 1499, 2499,
                                                        60, 4.6, 980, 490,
                                                        "https://images.unsplash.com/photo-1593640408182-31c70c8268f5?auto=format&fit=crop&w=700&q=85",
                                                        "Classic Black", "USB", true),

                                        buildProduct("Logitech G502 X Lightspeed Mouse",
                                                        "Iconic G502 shape reinvented with LIGHTFORCE hybrid optical-mechanical switches and HERO 25K sensor.",
                                                        "Sensor: HERO 25K|Switches: LIGHTFORCE Hybrid|Battery: 140 Hours|Scroll: Dual-Mode Hyperfast",
                                                        brands.get("Logitech"), cats.get("Mice"), 9499, 12995, 22, 4.9,
                                                        1120, 390,
                                                        "https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?auto=format&fit=crop&w=700&q=85",
                                                        "Arctic White,Graphite Black", "Wireless", true),

                                        buildProduct("Razer BlackWidow V4 75% Keyboard",
                                                        "Hot-swappable compact mechanical keyboard with tactile switches, magnetic wrist rest, and Chroma RGB.",
                                                        "Layout: 75% Compact|Switches: Hot-Swappable Orange Tactile|Wrist Rest: Plush Magnetic Leatherette|Connection: Detachable USB-C",
                                                        brands.get("Razer"), cats.get("Keyboards"), 14999, 18999, 12,
                                                        4.7, 310, 145,
                                                        "https://images.unsplash.com/photo-1595225476474-87563907a212?auto=format&fit=crop&w=700&q=85",
                                                        "White,Black", "USB", false),

                                        buildProduct("Corsair T3 Rush Ergonomic Gaming Chair",
                                                        "Breathable soft fabric exterior with padded neck cushion, memory foam lumbar support, and 4D armrests.",
                                                        "Material: Breathable Soft Fabric|Recline: 160° Lay-Flat|Armrests: 4D Adjustable|Frame: Embedded Steel",
                                                        brands.get("Corsair"), cats.get("Gaming Chairs"), 22999, 29999,
                                                        9, 4.7, 275, 110,
                                                        "https://images.unsplash.com/photo-1598550476439-6847785fcea6?auto=format&fit=crop&w=700&q=85",
                                                        "Charcoal/Blue,Grey/White", "Wired", false),

                                        buildProduct("HyperX Alloy Origins 65 Keyboard",
                                                        "Ultra-compact 65% mechanical keyboard with aircraft-grade aluminum body and HyperX Red linear switches.",
                                                        "Layout: 65% Form Factor|Body: Full Aircraft Aluminum|Switches: HyperX Red Linear|Cable: Braided USB-C",
                                                        brands.get("HyperX"), cats.get("Keyboards"), 7999, 10990, 28,
                                                        4.6, 410, 210,
                                                        "https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=700&q=85",
                                                        "Black", "USB", false),

                                        buildProduct("Razer Wolverine V2 Pro Controller",
                                                        "Wireless pro gaming controller featuring HyperTrigger, Mecha-Tactile action buttons, and 6 remappable paddles.",
                                                        "Wireless: HyperSpeed 2.4GHz|Buttons: Mecha-Tactile Action|D-Pad: 8-Way Microswitch|Thumbsticks: Interchangeable Caps",
                                                        brands.get("Razer"), cats.get("Controllers"), 16999, 21999, 11,
                                                        4.8, 195, 95,
                                                        "https://images.unsplash.com/photo-1592840496694-26d035b52b48?auto=format&fit=crop&w=700&q=85",
                                                        "White,Black", "Wireless", false));
                        productRepository.saveAll(sampleProducts);
                }
        }

        private Category ensureCategory(String name, String slug, String desc) {
                return categoryRepository.findByNameIgnoreCase(name)
                                .orElseGet(() -> categoryRepository.save(Category.builder()
                                                .name(name).slug(slug).description(desc).build()));
        }

        private Brand ensureBrand(String name, String slug) {
                return brandRepository.findByNameIgnoreCase(name)
                                .orElseGet(() -> brandRepository.save(Brand.builder()
                                                .name(name).slug(slug).build()));
        }

        private Product buildProduct(
                        String name, String desc, String specs, Brand brand, Category cat,
                        int price, int originalPrice, int stock, double rating, int reviews, int sales,
                        String imageUrl, String colors, String connectivity, boolean featured) {
                int discount = (int) Math.round(((originalPrice - price) * 100.0) / originalPrice);
                return Product.builder()
                                .name(name)
                                .description(desc)
                                .specifications(specs)
                                .brand(brand)
                                .category(cat)
                                .price(BigDecimal.valueOf(price))
                                .originalPrice(BigDecimal.valueOf(originalPrice))
                                .discountPercent(Math.max(0, discount))
                                .stockQuantity(stock)
                                .rating(BigDecimal.valueOf(rating))
                                .reviewCount(reviews)
                                .salesCount(sales)
                                .imageUrl(imageUrl)
                                .colors(colors)
                                .connectivity(connectivity)
                                .inStock(stock > 0)
                                .featured(featured)
                                .build();
        }
}
