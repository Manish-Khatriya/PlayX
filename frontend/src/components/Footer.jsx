import { Link } from 'react-router-dom';
import { Mail, Phone, MapPin, ShieldCheck } from 'lucide-react';
import Logo from './Logo';

export default function Footer() {
  return (
    <footer id="contact" className="relative mt-12 bg-[#0B0714] text-white overflow-hidden">
      {/* Top Cyber-Esports Neon Accent Line */}
      <div className="h-[3px] w-full bg-gradient-to-r from-[#E000C8] via-[#7C2AE8] to-[#286BFF]" />
      <div id="about" className="mx-auto w-full max-w-[1440px] px-4 py-14 sm:px-6 lg:px-10 xl:px-12">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand Column */}
          <div>
            <Logo size="md" variant="light" />
            <p className="mt-4 text-sm leading-relaxed text-[#B19CAA]">
              PlayX delivers tournament-grade gaming headsets, precision mice, mechanical keyboards,
              and pro controllers engineered for competitive performance.
            </p>
            <div className="mt-4 inline-flex items-center gap-2 rounded-xl border border-[#7C2AE8]/40 bg-gradient-to-r from-[#E000C8]/15 via-[#7C2AE8]/15 to-[#286BFF]/15 px-3 py-2 text-xs font-medium text-[#E1D6DA]">
              <ShieldCheck className="h-4 w-4 text-[#E000C8]" />
              100% Authentic Gaming Gear &amp; Warranty
            </div>
          </div>

          {/* Shop Categories */}
          <div>
            <h4 className="font-display text-sm font-bold uppercase tracking-wider text-white">
              Shop Categories
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm text-[#B19CAA]">
              {['Headsets', 'Keyboards', 'Mice', 'Controllers', 'Mouse Pads', 'Gaming Chairs'].map(
                (cat) => (
                  <li key={cat}>
                    <Link
                      to={`/shop?category=${encodeURIComponent(cat)}`}
                      className="transition-colors hover:text-[#286BFF]"
                    >
                      {cat}
                    </Link>
                  </li>
                )
              )}
            </ul>
          </div>

          {/* Customer Care */}
          <div>
            <h4 className="font-display text-sm font-bold uppercase tracking-wider text-white">
              Customer Care
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm text-[#B19CAA]">
              <li>
                <Link to="/dashboard" className="hover:text-[#286BFF] transition-colors">
                  My Account
                </Link>
              </li>
              <li>
                <Link to="/dashboard?tab=orders" className="hover:text-[#286BFF] transition-colors">
                  Track Your Order
                </Link>
              </li>
              <li>
                <Link to="/wishlist" className="hover:text-[#286BFF] transition-colors">
                  Saved Wishlist
                </Link>
              </li>
              <li>
                <Link to="/cart" className="hover:text-[#286BFF] transition-colors">
                  Shopping Cart
                </Link>
              </li>
              <li>
                <Link to="/shop?sort=discount_desc" className="hover:text-[#286BFF] transition-colors">
                  Latest Deals
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="font-display text-sm font-bold uppercase tracking-wider text-white">
              Contact Support
            </h4>
            <ul className="mt-4 space-y-3 text-sm text-[#B19CAA]">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#E000C8]" />
                <span>PlayX Gaming Hub, MG Road, Bengaluru, Karnataka 560001</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-[#7C2AE8]" />
                <span>+91 1800-419-7529 (24/7 Support)</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-[#286BFF]" />
                <span>support@playxstore.in</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-6 sm:flex-row">
          <p className="text-xs text-[#B19CAA]">
            &copy; {new Date().getFullYear()} PlayX Gaming Store. All rights reserved.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-medium text-[#E1D6DA]">
            {['Razorpay Secured', 'UPI', 'Cards', 'NetBanking'].map((badge) => (
              <span
                key={badge}
                className="rounded-md border border-white/15 bg-white/5 px-2.5 py-1"
              >
                {badge}
              </span>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
