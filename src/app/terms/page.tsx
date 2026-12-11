"use client";

import { useEffect, useState } from "react";
import {
  FiChevronDown,
  FiCreditCard,
  FiFileText,
  FiShield,
} from "react-icons/fi";
import { getTerms } from "@/lib/api-services";
import type { PolicyPage } from "@/types/policy";
import { useLanguage } from "@/context/LanguageContext";



const TermsPage = () => {
  const { dict, lang } = useLanguage();
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [termsContent, setTermsContent] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const faqs = [
    { q: dict?.termsPage?.faq1q, a: dict?.termsPage?.faq1a },
    { q: dict?.termsPage?.faq2q, a: dict?.termsPage?.faq2a },
    { q: dict?.termsPage?.faq3q, a: dict?.termsPage?.faq3a },
    { q: dict?.termsPage?.faq4q, a: dict?.termsPage?.faq4a },
  ];

  useEffect(() => {
    let isMounted = true;

    const loadTerms = async () => {
      try {
        const data: PolicyPage[] = await getTerms();
        if (!isMounted) return;
        if (Array.isArray(data) && data.length > 0 && data[0]?.content) {
          setTermsContent(data[0].content);
        }
      } catch (error) {
        console.error("Failed to load terms content:", error);
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadTerms();

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-white to-primary/5">
      <div className="max-w-5xl mx-auto px-5 py-10 md:py-14 space-y-10">
        <header className="space-y-5">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="space-y-3">
              <span className="inline-flex items-center gap-2 text-xs font-bold tracking-[0.2em] uppercase text-primary bg-primary/10 px-4 py-1.5 rounded-full">
                <FiShield className="text-sm" />
                {dict?.termsPage?.badge}
              </span>
              <h1 className="text-2xl md:text-3xl font-semibold text-slate-900 tracking-tight">
                {dict?.termsPage?.heading}
              </h1>
              <p className="text-sm md:text-base text-gray-600 max-w-2xl">
                {dict?.termsPage?.description}
              </p>
            </div>
            <div className="rounded-2xl bg-white shadow-sm border border-gray-200 px-5 py-4 text-xs text-gray-700 max-w-xs">
              <p className="font-semibold text-gray-900 mb-1">
                {dict?.termsPage?.summaryTitle}
              </p>
              <p className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                {dict?.termsPage?.summaryPoint}
              </p>
            </div>
          </div>

          <section className="grid grid-cols-2 sm:grid-cols-3 sm:gap-4 gap-2">
            <div className="rounded-2xl bg-white border border-gray-200 p-4">
              <div className="flex items-center gap-2 mb-1.5">
                <FiFileText className="text-primary text-sm" />
                <p className="text-xs font-semibold text-gray-900">
                  {dict?.termsPage?.orderPricingTitle}
                </p>
              </div>
              <p className="text-xs text-gray-600">
                {dict?.termsPage?.orderPricingDesc}
              </p>
            </div>
            <div className="rounded-2xl bg-white border border-gray-200 p-4">
              <div className="flex items-center gap-2 mb-1.5">
                <FiCreditCard className="text-primary text-sm" />
                <p className="text-xs font-semibold text-gray-900">
                  {dict?.termsPage?.paymentSecurityTitle}
                </p>
              </div>
              <p className="text-xs text-gray-600">
                {dict?.termsPage?.paymentSecurityDesc}
              </p>
            </div>
            <div className="rounded-2xl bg-white border border-gray-200 p-4">
              <div className="flex items-center gap-2 mb-1.5">
                <FiShield className="text-primary text-sm" />
                <p className="text-xs font-semibold text-gray-900">
                  {dict?.termsPage?.returnRefundTitle}
                </p>
              </div>
              <p className="text-xs text-gray-600">
                {dict?.termsPage?.returnRefundDesc}
              </p>
            </div>
          </section>
        </header>

        <section className="rounded-xl bg-white border border-gray-200 px-6 py-8 md:px-8 md:py-9 shadow-[0_4px_12px_rgba(15,23,42,0.08)] space-y-8 text-gray-800">
          {isLoading && !termsContent && (
            <p className="text-sm text-gray-500">{dict?.termsPage?.loading}</p>
          )}

          {termsContent ? (
            <article
              className="prose max-w-none prose-sm sm:prose-base text-gray-800"
              dangerouslySetInnerHTML={{ __html: termsContent }}
            />
          ) : lang === "en" ? (
            <article className="prose max-w-none prose-sm sm:prose-base text-gray-800 flex flex-col gap-4">
              <section>
                <h2>1. Account Creation &amp; Google Sign-In</h2>
                <p>
                  When creating an account on <strong>Shikkha Nova Shop</strong> (either by email/password or Google Sign-In), you must provide accurate, up-to-date, and complete information. Keeping your account credentials confidential is solely your responsibility.
                </p>
                <ul>
                  <li>Accounts may not be created using another person&apos;s identity or false details.</li>
                  <li>All order and profile activities performed through your account are your responsibility.</li>
                  <li>If you suspect any unauthorized access, reset your password immediately and contact our support team.</li>
                </ul>
              </section>

              <section>
                <h2>2. Orders, Pricing &amp; Stock</h2>
                <p>
                  Prices, discounts, Flash Sale offers, and stock availability on Shikkha Nova Shop may be updated from time to time. Adding items to your cart does not reserve stock or confirm an order; orders are confirmed via SMS, email, or your account dashboard.
                </p>
                <ul>
                  <li>We reserve the right to cancel or adjust orders affected by typographical or pricing errors.</li>
                  <li>If an ordered item goes out of stock unexpectedly, any prepaid amount will be refunded in full.</li>
                  <li>Promotional coupons and Flash Sale discounts cannot always be combined on the same order.</li>
                </ul>
              </section>

              <section>
                <h2>3. Payments &amp; Transactions</h2>
                <p>
                  You can pay using Cash on Delivery (COD), bKash, Nagad, cards, or available online payment gateways. Online payments are processed strictly through certified third-party gateways.
                </p>
                <ul>
                  <li>For failed or pending gateway transactions, bank/gateway settlement timelines apply.</li>
                  <li>Any verified duplicate debit will be refunded back to the original payment method.</li>
                  <li>Orders flagged by our fraud-check system may require phone verification before dispatch.</li>
                </ul>
              </section>

              <section>
                <h2>4. Nationwide Delivery &amp; Shipping</h2>
                <p>
                  We deliver educational books, stationery, study gadgets, and lifestyle essentials across Nilphamari and all 64 districts of Bangladesh through trusted courier partners.
                </p>
                <ul>
                  <li>Estimated delivery times are shared at order confirmation (typically 24–72 hours inside Nilphamari/major cities and 2–5 business days nationwide).</li>
                  <li>The delivery rider may call your phone number before arrival to confirm your address.</li>
                  <li>We encourage checking the parcel seal and outer condition at the time of delivery.</li>
                </ul>
              </section>

              <section>
                <h2>5. Returns, Refunds &amp; Cancellations</h2>
                <p>
                  Detailed return eligibility, exchange rules, and refund timelines are outlined in our dedicated Refund &amp; Return Policy page, which forms an integral part of these Terms.
                </p>
                <ul>
                  <li>Orders can be cancelled prior to courier handover by contacting our helpline or from your dashboard.</li>
                  <li>Return or replacement requests must be submitted within the eligible window (3–7 days) with proof such as an invoice or unboxing photo/video.</li>
                </ul>
              </section>

              <section>
                <h2>6. Books, Stationery &amp; Study Gadgets Care</h2>
                <p>
                  We strive to present accurate product images, book editions, and technical specifications on Shikkha Nova Shop. Minor color or edition cover variations may occur due to lighting or publisher updates.
                </p>
                <ul>
                  <li><strong>Academic Books &amp; Guides:</strong> Please verify the edition, class/exam syllabus, and publisher details before ordering.</li>
                  <li><strong>Study Lamps, Calculators &amp; Electronics:</strong> Always use the recommended charger/voltage and keep original packaging &amp; warranty cards safe.</li>
                  <li><strong>Bags &amp; Daily Essentials:</strong> Follow care instructions on product tags to maintain durability.</li>
                  <li>Damage resulting from misuse, water exposure (unless rated), or physical drops after delivery is not covered.</li>
                </ul>
              </section>

              <section>
                <h2>7. Reseller Program</h2>
                <p>
                  Registered resellers of Shikkha Nova Shop must maintain honest pricing, accurate customer communication, and follow approved commission and payout guidelines. Fraudulent orders or policy violations may result in reseller account suspension.
                </p>
              </section>

              <section>
                <h2>8. Prohibited Activities</h2>
                <p>
                  You may not use our platform for unlawful, fraudulent, or abusive activities including fake orders, spam reviews, unauthorized scraping, or attempting to compromise site security.
                </p>
              </section>

              <section>
                <h2>9. Changes to These Terms</h2>
                <p>
                  Shikkha Nova Shop may revise these Terms &amp; Conditions when business policies, courier terms, or applicable laws change. Updated terms become effective immediately once published on this page.
                </p>
              </section>

              <section>
                <h2>10. Contact Us</h2>
                <p>
                  For any questions regarding orders, accounts, or these terms, contact <strong>Shikkha Nova Shop</strong> at <strong>Jummapara, Nilphamari Sadar, Nilphamari</strong>, Helpline: <strong>01712592519</strong>, Email: <strong>shikkhanova@gmail.com</strong>.
                </p>
              </section>
            </article>
          ) : (
            <article className="prose max-w-none prose-sm sm:prose-base text-gray-800 flex flex-col gap-4">
            <section>
              <h2>১. একাউন্ট তৈরি ও গুগল সাইন-ইন</h2>
              <p>
                <strong>Shikkha Nova Shop (শিক্ষা নোভা শপ)</strong> প্ল্যাটফর্মে ইমেইল বা Google Sign-In ব্যবহার করে একাউন্ট তৈরি করার সময় আপনি সঠিক, হালনাগাদ এবং সম্পূর্ণ তথ্য প্রদান করবেন। আপনার একাউন্টের লগইন ডিটেইলস গোপন রাখা আপনার একান্ত দায়িত্ব।
              </p>
              <ul>
                <li>অন্য কারও তথ্য বা ভুয়া পরিচয় ব্যবহার করে একাউন্ট খোলা যাবে না।</li>
                <li>আপনার একাউন্ট দিয়ে করা যে কোনো অর্ডার বা অ্যাক্টিভিটির দায়ভার আপনার।</li>
                <li>সন্দেহজনক অ্যাক্টিভিটি বুঝতে পারলে দ্রুত পাসওয়ার্ড পরিবর্তন করুন এবং সাপোর্টে জানান।</li>
              </ul>
            </section>

            <section>
              <h2>২. অর্ডার, প্রাইস ও স্টক</h2>
              <p>
                আমাদের সাইটে প্রদর্শিত প্রাইস, ডিসকাউন্ট, ফ্ল্যাশ সেল অফার এবং স্টক তথ্য সময় সময় আপডেট হতে পারে। শুধু কার্টে যোগ করা মানেই অর্ডার কনফার্ম নয়; অর্ডার কনফার্মেশন SMS, ইমেইল বা ড্যাশবোর্ড আপডেটের মাধ্যমে জানানো হবে।
              </p>
              <ul>
                <li>ভুল প্রাইস বা টাইপোগ্রাফিক্যাল ভুল থাকলে অর্ডার সংশোধন বা বাতিল করার অধিকার আমরা রাখি।</li>
                <li>অর্ডার করার পর স্টক শেষ হয়ে গেলে অগ্রিম পেমেন্ট সম্পূর্ণ রিফান্ড করা হবে।</li>
                <li>একই অর্ডারে একাধিক প্রোমোকোড বা ফ্ল্যাশ সেল অফার সবসময় একসাথে প্রযোজ্য নাও হতে পারে।</li>
              </ul>
            </section>

            <section>
              <h2>৩. পেমেন্ট ও ট্রানজ্যাকশন</h2>
              <p>
                আপনি ক্যাশ অন ডেলিভারি (COD), বিকাশ, নগদ, কার্ড বা অনুমোদিত অনলাইন পেমেন্ট গেটওয়ে ব্যবহার করতে পারেন। অনলাইন পেমেন্ট সবসময় সার্টিফায়েড গেটওয়ের মাধ্যমে প্রসেস হয়।
              </p>
              <ul>
                <li>কোনো ফেইলড/পেন্ডিং ট্রানজ্যাকশন হলে ব্যাংক বা গেটওয়ের নির্ধারিত প্রসেসিং সময় প্রযোজ্য।</li>
                <li>ডুপ্লিকেট ডেবিট হলে ভেরিফিকেশন শেষে অতিরিক্ত অর্থ একই মাধ্যমে ফেরত দেওয়া হবে।</li>
                <li>ফ্রড-চেক সিস্টেমে সন্দেহজনক মনে হলে ডেলিভারির আগে ফোনে অর্ডার ভেরিফাই করা হতে পারে।</li>
              </ul>
            </section>

            <section>
              <h2>৪. ডেলিভারি ও শিপিং</h2>
              <p>
                নীলফামারী সদরসহ সারাদেশের ৬৪ জেলায় নির্ভরযোগ্য কুরিয়ার পার্টনারের মাধ্যমে বই, স্টেশনারি, স্টাডি গ্যাজেট ও প্রয়োজনীয় পণ্য পৌঁছে দেওয়া হয়। তবে কুরিয়ার বা প্রাকৃতিক কারণে ডেলিভারি সময়ে সামান্য বিলম্ব হতে পারে।
              </p>
              <ul>
                <li>অর্ডার কনফার্মেশনের পর সাধারণত ২৪–৭২ ঘণ্টার মধ্যে (জেলা/এলাকাভেদে ২–৫ কর্মদিবস) ডেলিভারি করা হয়।</li>
                <li>ডেলিভারির আগে কুরিয়ার প্রতিনিধি আপনার নম্বরে কল করে ঠিকানা নিশ্চিত করবেন।</li>
                <li>প্যাকেট গ্রহণের সময় সিল ও বাহ্যিক অবস্থা যাচাই করে নেওয়ার অনুরোধ করা হচ্ছে।</li>
              </ul>
            </section>

            <section>
              <h2>৫. রিটার্ন, রিফান্ড ও ক্যানসেলেশন</h2>
              <p>
                রিটার্ন ও রিফান্ড সম্পর্কিত বিস্তারিত নিয়মাবলি আমাদের “রিফান্ড এবং রিটার্ন পলিসি” পেইজে দেওয়া আছে। কুরিয়ারে হ্যান্ডওভার করার আগে আপনি সাপোর্টে যোগাযোগ করে অর্ডার ক্যানসেল করতে পারবেন।
              </p>
              <ul>
                <li>ডেলিভারির ৩–৭ দিনের মধ্যে উপযুক্ত প্রমাণসহ (ইনভয়েস/আনবক্সিং ছবি বা ভিডিও) রিটার্ন অনুরোধ করতে হবে।</li>
                <li>পণ্য ও শর্ত যাচাই সাপেক্ষে রিপ্লেসমেন্ট অথবা রিফান্ড প্রসেস করা হবে।</li>
              </ul>
            </section>

            <section>
              <h2>৬. বই, স্টেশনারি ও স্টাডি গ্যাজেট সংক্রান্ত শর্ত</h2>
              <p>
                Shikkha Nova Shop-এ প্রতিটি বই, স্টেশনারি ও গ্যাজেটের সঠিক ছবি ও বিবরণ দেওয়ার সর্বোচ্চ চেষ্টা করা হয়। তবে প্রকাশকের নতুন এডিশন বা স্ক্রিন লাইটিংয়ের কারণে কভার বা রঙ সামান্য ভিন্ন হতে পারে।
              </p>
              <ul>
                <li><strong>বই ও একাডেমিক গাইড:</strong> অর্ডার করার আগে শ্রেণি, সংস্করণ (Edition) ও বিষয় মিলিয়ে দেখুন।</li>
                <li><strong>স্টাডি ল্যাম্প, ক্যালকুলেটর ও ইলেকট্রনিক্স:</strong> নির্দেশিত চার্জার/ভোল্টেজ ব্যবহার করুন এবং অরিজিনাল বক্স ও ওয়ারেন্টি কার্ড সংরক্ষণ করুন।</li>
                <li><strong>ব্যাগ ও দৈনন্দিন পণ্য:</strong> পণ্যের ট্যাগ ও ব্যবহারের নির্দেশনা অনুসরণ করুন।</li>
                <li>ব্যবহারকারীর অসাবধানতা, পানি লাগা বা পড়ে গিয়ে ক্ষতিগ্রস্ত পণ্যের দায়ভার শপ বহন করে না।</li>
              </ul>
            </section>

            <section>
              <h2>৭. রিসেলার প্রোগ্রাম</h2>
              <p>
                Shikkha Nova Shop-এর নিবন্ধিত রিসেলারদের সঠিক দাম, প্রকৃত পণ্যের তথ্য এবং অনুমোদিত কমিশন ও পে-আউট নীতিমালা মেনে ব্যবসা পরিচালনা করতে হবে। নীতিমালা ভঙ্গ করলে রিসেলার একাউন্ট স্থগিত করা হতে পারে।
              </p>
            </section>

            <section>
              <h2>৮. নিষিদ্ধ ব্যবহার ও অপব্যবহার</h2>
              <p>
                প্ল্যাটফর্মে ভুয়া অর্ডার, নকল রিভিউ, স্প্যামিং, ওয়েবসাইট স্ক্র্যাপিং বা নিরাপত্তা ব্যবস্থা ভাঙার যেকোনো চেষ্টা সম্পূর্ণ নিষিদ্ধ। এমন কার্যকলাপ শনাক্ত হলে একাউন্ট স্থায়ীভাবে বন্ধ করা হবে।
              </p>
            </section>

            <section>
              <h2>৯. শর্তাবলি পরিবর্তন</h2>
              <p>
                ব্যবসায়িক নীতি বা আইনগত পরিবর্তনের কারণে Shikkha Nova Shop যে কোনো সময় এই শর্তাবলি আপডেট করতে পারে। ওয়েবসাইটে প্রকাশিত হওয়ার পরপরই আপডেটেড শর্তাবলি কার্যকর হবে।
              </p>
            </section>

            <section>
              <h2>১০. যোগাযোগ</h2>
              <p>
                শর্তাবলি বা অর্ডার সংক্রান্ত যেকোনো প্রশ্নে যোগাযোগ করুন — <strong>Shikkha Nova Shop</strong>, ঠিকানা: <strong>জুম্মাপাড়া, নীলফামারী সদর, নীলফামারী</strong>, হেল্পলাইন: <strong>০১৭১২৫৯২৫১৯</strong>, ইমেইল: <strong>shikkhanova@gmail.com</strong>।
              </p>
            </section>
          </article>
          )}
        </section>

        <section className="space-y-5">
          <div>
            <h2 className="text-lg md:text-xl font-semibold text-gray-900">
              {dict?.termsPage?.faqTitle}
            </h2>
            <p className="text-sm text-gray-600">{dict?.termsPage?.faqSubtitle}</p>
          </div>
          <div className="space-y-3">
            {faqs.map((item, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-gray-200 bg-white"
              >
                <button
                  type="button"
                  className="w-full flex items-center justify-between text-left px-4 py-3 text-sm md:text-[15px] text-gray-900"
                  onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                >
                  <span>{item.q}</span>
                  <FiChevronDown
                    className={`h-4 w-4 text-gray-500 transition-transform ${
                      openFaq === idx ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {openFaq === idx && (
                  <div className="px-4 pb-3 text-sm text-gray-600">
                    {item.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

        <section className="flex flex-col md:flex-row items-center justify-between gap-4 pt-4 border-t border-gray-200">
          <p className="text-sm text-gray-700 text-center md:text-left">
            {lang === "en"
              ? "Have questions about our Terms & Conditions? Reach out to Shikkha Nova Shop support."
              : "নিয়ম ও শর্তাবলি নিয়ে কোনো প্রশ্ন থাকলে সরাসরি Shikkha Nova Shop সাপোর্ট টিমের সাথে যোগাযোগ করুন।"}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <a
              href="/contact-us"
              className="px-5 py-2.5 rounded-lg bg-primary text-white hover:bg-primary/90 text-sm font-medium"
            >
              {lang === "en" ? "Contact Support" : "যোগাযোগ করুন"}
            </a>
            <a
              href="tel:01712592519"
              className="px-5 py-2.5 rounded-lg border border-primary text-primary hover:bg-primary/10 text-sm font-medium"
            >
              {lang === "en" ? "Call 01712592519" : "কল করুন: ০১৭১২৫৯২৫১৯"}
            </a>
          </div>
        </section>
      </div>
    </div>
  );
};

export default TermsPage;

