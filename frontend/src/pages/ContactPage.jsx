import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Phone,
  Mail,
  MapPin,
  Send,
  ChevronRight,
  Youtube,
  Instagram,
  Twitter,
  Facebook,
} from 'lucide-react';
import { useToast } from '../context/ToastContext';

export default function ContactPage() {
  const [form, setForm] = useState({ name: '', email: '', message: '' });
  const [sending, setSending] = useState(false);
  const { showToast } = useToast();

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim() || !form.message.trim()) {
      showToast('Please fill in all fields', 'error');
      return;
    }
    setSending(true);
    setTimeout(() => {
      setSending(false);
      setForm({ name: '', email: '', message: '' });
      showToast('Message received! Our PlayX support team will reply within 24 hours.', 'success');
    }, 500);
  };

  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 py-10 sm:px-6 lg:px-10 xl:px-12">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-[#0D0A13] sm:text-4xl">
            Contact <span className="text-[#6C2BD9]">Us</span>
          </h1>
          <p className="mt-1 text-sm text-[#6B5F6B]">We&apos;d love to hear from you.</p>
        </div>
        <nav className="flex items-center gap-1.5 text-xs font-medium text-[#6B5F6B]">
          <Link to="/" className="hover:text-[#6C2BD9]">Home</Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="font-semibold text-[#6C2BD9]">Contact</span>
        </nav>
      </div>

      {/* Main Split Section matching Screen 9 */}
      <div className="grid grid-cols-1 gap-7 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-5">
          {[
            {
              icon: Phone,
              title: '+91 98765 43210',
              sub: 'Mon – Sat, 9 AM – 9 PM IST',
            },
            {
              icon: Mail,
              title: 'support@playxstore.in',
              sub: 'We reply within 24 hours',
            },
            {
              icon: MapPin,
              title: 'PlayX Gaming Hub, MG Road',
              sub: 'Bengaluru, Karnataka 560001, India',
            },
          ].map(({ icon: Icon, title, sub }) => (
            <div key={title} className="playx-card flex items-center gap-4 p-5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#EAE0FA] text-[#6C2BD9]">
                <Icon className="h-5 w-5" />
              </div>
              <div>
                <p className="font-display text-sm font-bold text-[#0D0A13]">{title}</p>
                <p className="text-xs text-[#6B5F6B]">{sub}</p>
              </div>
            </div>
          ))}

          <div className="playx-card p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-[#6B5F6B]">
              Follow PlayX
            </p>
            <div className="mt-3 flex items-center gap-3">
              {[Youtube, Instagram, Twitter, Facebook].map((Icon, i) => (
                <a
                  key={i}
                  href="#contact"
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#E1D6DA] bg-[#F6EFEE] text-[#0D0A13] transition-colors hover:border-[#6C2BD9] hover:bg-[#6C2BD9] hover:text-white"
                >
                  <Icon className="h-4 w-4" />
                </a>
              ))}
            </div>
          </div>
        </div>

        <div className="playx-card p-7 sm:p-9 lg:col-span-7">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#0D0A13]">Your Name</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Enter your name"
                className="playx-input"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#0D0A13]">
                Your Email
              </label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="Enter your email"
                className="playx-input"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#0D0A13]">
                Your Message
              </label>
              <textarea
                rows={5}
                required
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                placeholder="Tell us how we can help..."
                className="playx-input"
              />
            </div>
            <button type="submit" disabled={sending} className="btn-primary w-full py-3.5 text-sm">
              {sending ? 'Sending...' : 'Send Message'}
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
