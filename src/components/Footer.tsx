import Link from "next/link";
import { Mail, MapPin, Phone, ShoppingBag } from "lucide-react";

export default function Footer() {
  return (
    <footer id="contact" className="mt-16 border-t border-gray-200 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
          {/* Brand */}
          <div>
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-xl font-bold text-blue-600"
            >
              <ShoppingBag className="h-5 w-5" />
              <span>Shikkhanova Shop</span>
            </Link>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-gray-600">
              Your everyday destination for quality electronics, stylish accessories,
              and comfortable clothing at fair prices.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-gray-900">
              Quick Links
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-gray-600">
              <li>
                <a href="#home" className="transition-colors hover:text-blue-600">
                  Home
                </a>
              </li>
              <li>
                <a href="#products" className="transition-colors hover:text-blue-600">
                  All Products
                </a>
              </li>
              <li>
                <a href="#about" className="transition-colors hover:text-blue-600">
                  About Us
                </a>
              </li>
              <li>
                <a href="#contact" className="transition-colors hover:text-blue-600">
                  Contact
                </a>
              </li>
            </ul>
          </div>

          {/* Contact Info */}
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-gray-900">
              Contact Us
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-gray-600">
              <li className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-blue-600" />
                <span>Dhaka, Bangladesh</span>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-blue-600" />
                <span>+880 1700-000000</span>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-blue-600" />
                <span>support@shikkhanova.com</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 border-t border-gray-200 pt-6 text-center text-sm text-gray-500">
          <p>© {new Date().getFullYear()} Shikkhanova Shop. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}
