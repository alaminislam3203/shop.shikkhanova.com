"use client";

import { useEffect, useState } from "react";
import { FiCheckCircle, FiClock, FiRefreshCw, FiXCircle } from "react-icons/fi";
import { getRefundPolicies } from "@/lib/api-services";
import type { ReturnPolicy } from "@/types/return-policy";
import { useLanguage } from "@/context/LanguageContext";

const RefundPolicyPage = () => {
  const { dict, lang } = useLanguage();
  const [policyContent, setPolicyContent] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    let isMounted = true;

    const loadPolicy = async () => {
      try {
        const data: ReturnPolicy[] = await getRefundPolicies();
        if (!isMounted) return;
        if (Array.isArray(data) && data.length > 0 && data[0]?.content) {
          setPolicyContent(data[0].content);
        }
      } catch (error) {
        console.error("Failed to load refund policy content:", error);
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadPolicy();

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <main className="max-w-5xl mx-auto sm:px-5 px-3 py-10 space-y-10">
      <header className="space-y-3 text-center md:text-left">
        <span className="inline-block text-xs font-bold tracking-widest text-white px-4 py-2 rounded-full bg-primary mb-2">
          {dict?.refundPage?.badge}
        </span>
        <h1 className="text-2xl md:text-3xl font-semibold text-primary">
          {dict?.refundPage?.heading}
        </h1>
        <p className="text-sm md:text-base text-gray-600 max-w-2xl">
          {dict?.refundPage?.description}
        </p>
      </header>

      <section className="grid grid-cols-2  md:grid-cols-4 sm:gap-4 gap-2">
        <div className="rounded-2xl bg-white border border-gray-200 p-4 flex flex-col gap-1">
          <div className="text-primary sm:text-xl text-lg">
            <FiClock />
          </div>
          <p className="text-xs font-semibold text-gray-900">
            {dict?.refundPage?.card1Title}
          </p>
          <p className="text-xs text-[10px] text-gray-600">
            {dict?.refundPage?.card1Desc}
          </p>
        </div>
        <div className="rounded-2xl bg-white border border-gray-200 p-4 flex flex-col gap-1">
          <div className="text-primary sm:text-xl text-lgl">
            <FiRefreshCw />
          </div>
          <p className="text-xs font-semibold text-gray-900">{dict?.refundPage?.card2Title}</p>
          <p className="text-xs text-[10px] text-gray-600">
            {dict?.refundPage?.card2Desc}
          </p>
        </div>
        <div className="rounded-2xl bg-white border border-gray-200 p-4 flex flex-col gap-1">
          <div className="text-green-500 sm:text-xl text-lg">
            <FiCheckCircle />
          </div>
          <p className="text-xs font-semibold text-gray-900">{dict?.refundPage?.card3Title}</p>
          <p className="text-xs text-[10px] text-gray-600">
            {dict?.refundPage?.card3Desc}
          </p>
        </div>
        <div className="rounded-2xl bg-white border border-gray-200 p-4 flex flex-col gap-1">
          <div className="text-gray-600 sm:text-xl text-lg">
            <FiXCircle />
          </div>
          <p className="text-xs font-semibold text-gray-900">{dict?.refundPage?.card4Title}</p>
          <p className="sm:text-xs text-[10px] text-gray-600">
            {dict?.refundPage?.card4Desc}
          </p>
        </div>
      </section>

      <section className="rounded-2xl bg-white border border-gray-200 px-6 py-8 md:px-8 md:py-9 shadow-sm space-y-8 text-gray-800">
        {isLoading && !policyContent && (
          <p className="text-sm text-gray-500">{dict?.refundPage?.loading}</p>
        )}

        {policyContent ? (
          <article
            className="prose max-w-none prose-sm sm:prose-base text-gray-800"
            dangerouslySetInnerHTML={{ __html: policyContent }}
          />
        ) : (
          <article className="prose max-w-none prose-sm sm:prose-base text-gray-800 flex flex-col gap-4">
          <section>
            <h2>{dict?.refundPage?.s1Title}</h2>
            <p>{dict?.refundPage?.s1Body}</p>
            <ul>
              <li>{dict?.refundPage?.s1li1}</li>
              <li>{dict?.refundPage?.s1li2}</li>
              <li>{dict?.refundPage?.s1li3}</li>
            </ul>
          </section>

          <section>
            <h2>{dict?.refundPage?.s2Title}</h2>
            <p>{dict?.refundPage?.s2Body}</p>
            <ul>
              <li>{dict?.refundPage?.s2li1}</li>
              <li>{dict?.refundPage?.s2li2}</li>
              <li>{dict?.refundPage?.s2li3}</li>
              <li>{dict?.refundPage?.s2li4}</li>
            </ul>
            <p>{dict?.refundPage?.s2Footer}</p>
          </section>

          <section>
            <h2>{dict?.refundPage?.s3Title}</h2>
            <p>{dict?.refundPage?.s3Body}</p>
            <ul>
              <li>{dict?.refundPage?.s3li1}</li>
              <li>{dict?.refundPage?.s3li2}</li>
              <li>{dict?.refundPage?.s3li3}</li>
              <li>{dict?.refundPage?.s3li4}</li>
              <li>{dict?.refundPage?.s3li5}</li>
            </ul>
          </section>

          <section>
            <h2>{dict?.refundPage?.s4Title}</h2>
            <p>{dict?.refundPage?.s4Body}</p>
            <ul>
              <li>{dict?.refundPage?.s4li1}</li>
              <li>{dict?.refundPage?.s4li2}</li>
              <li>{dict?.refundPage?.s4li3}</li>
              <li>{dict?.refundPage?.s4li4}</li>
            </ul>
          </section>

          <section>
            <h2>{dict?.refundPage?.s5Title}</h2>
            <p>{dict?.refundPage?.s5Body}</p>
            <ul>
              <li>{dict?.refundPage?.s5li1}</li>
              <li>{dict?.refundPage?.s5li2}</li>
              <li>{dict?.refundPage?.s5li3}</li>
              <li>{dict?.refundPage?.s5li4}</li>
            </ul>
          </section>

          <section>
            <h2>{dict?.refundPage?.s6Title}</h2>
            <p>{dict?.refundPage?.s6Body}</p>
            <ul>
              <li>{dict?.refundPage?.s6li1}</li>
              <li>{dict?.refundPage?.s6li2}</li>
              <li>{dict?.refundPage?.s6li3}</li>
            </ul>
          </section>

          <section>
            <h2>{dict?.refundPage?.s7Title}</h2>
            <p>{dict?.refundPage?.s7Body}</p>
            <ul>
              <li>{dict?.refundPage?.s7li1}</li>
              <li>{dict?.refundPage?.s7li2}</li>
              <li>{dict?.refundPage?.s7li3}</li>
            </ul>
          </section>

          <section>
            <h2>{dict?.refundPage?.s8Title}</h2>
            <p>{dict?.refundPage?.s8Body}</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 not-prose mt-4">
              <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
                <p className="text-xs font-semibold text-gray-900 mb-1">
                  {dict?.refundPage?.s8cat1}
                </p>
                <ul className="text-xs text-gray-700 list-disc list-inside space-y-1">
                  <li>{dict?.refundPage?.s8cat1li1}</li>
                  <li>{dict?.refundPage?.s8cat1li2}</li>
                  <li>{dict?.refundPage?.s8cat1li3}</li>
                </ul>
              </div>
              <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
                <p className="text-xs font-semibold text-gray-900 mb-1">
                  {dict?.refundPage?.s8cat2}
                </p>
                <ul className="text-xs text-gray-700 list-disc list-inside space-y-1">
                  <li>{dict?.refundPage?.s8cat2li1}</li>
                  <li>{dict?.refundPage?.s8cat2li2}</li>
                  <li>{dict?.refundPage?.s8cat2li3}</li>
                </ul>
              </div>
              <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
                <p className="text-xs font-semibold text-gray-900 mb-1">
                  {dict?.refundPage?.s8cat3}
                </p>
                <ul className="text-xs text-gray-700 list-disc list-inside space-y-1">
                  <li>{dict?.refundPage?.s8cat3li1}</li>
                  <li>{dict?.refundPage?.s8cat3li2}</li>
                  <li>{dict?.refundPage?.s8cat3li3}</li>
                </ul>
              </div>
              <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
                <p className="text-xs font-semibold text-gray-900 mb-1">
                  {dict?.refundPage?.s8cat4}
                </p>
                <ul className="text-xs text-gray-700 list-disc list-inside space-y-1">
                  <li>{dict?.refundPage?.s8cat4li1}</li>
                  <li>{dict?.refundPage?.s8cat4li2}</li>
                  <li>{dict?.refundPage?.s8cat4li3}</li>
                </ul>
              </div>
            </div>
          </section>

          <section>
            <h2>{dict?.refundPage?.s9Title}</h2>
            <p>{dict?.refundPage?.s9Body}</p>
          </section>

          <section>
            <h2>{dict?.refundPage?.s10Title}</h2>
            <p>{dict?.refundPage?.s10Body}</p>
          </section>
        </article>
        )}
      </section>

      <section className="flex flex-col md:flex-row items-center justify-between gap-4 pt-4 border-t border-gray-200">
        <p className="text-sm text-gray-700 text-center md:text-left">
          {lang === "en"
            ? "Need help with a return or refund? Contact Shikkha Nova Shop support directly."
            : "রিফান্ড বা রিটার্ন সংক্রান্ত সাহায্যের জন্য সরাসরি Shikkha Nova Shop সাপোর্ট টিমের সাথে যোগাযোগ করুন।"}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <a
            href="/contact-us"
            className="px-5 py-2.5 rounded-lg bg-primary text-white hover:bg-primary/90 text-sm font-medium"
          >
            {lang === "en" ? "Contact Support" : "সাপোর্টে যোগাযোগ করুন"}
          </a>
          <a
            href="tel:01712592519"
            className="px-5 py-2.5 rounded-lg border border-primary text-primary hover:bg-primary/10 text-sm font-medium"
          >
            {lang === "en" ? "Call 01712592519" : "কল করুন: ০১৭১২৫৯২৫১৯"}
          </a>
        </div>
      </section>
    </main>
  );
};

export default RefundPolicyPage;

