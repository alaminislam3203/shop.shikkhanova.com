"use client";

import { useEffect, useState } from "react";
import { FiChevronDown } from "react-icons/fi";
import { getPrivacyPolicies } from "@/lib/api-services";
import type { PolicyPage } from "@/types/policy";
import ScrollAnimation from "@/components/shared/ScrollAnimation";
import { useLanguage } from "@/context/LanguageContext";

const PrivacyPolicyPage = () => {
  const { dict } = useLanguage();
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [policyContent, setPolicyContent] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const faqs = [
    { q: dict?.privacyPage?.faq1q, a: dict?.privacyPage?.faq1a },
    { q: dict?.privacyPage?.faq2q, a: dict?.privacyPage?.faq2a },
    { q: dict?.privacyPage?.faq3q, a: dict?.privacyPage?.faq3a },
    { q: dict?.privacyPage?.faq4q, a: dict?.privacyPage?.faq4a },
  ];

  useEffect(() => {
    let isMounted = true;

    const loadPolicy = async () => {
      try {
        const data: PolicyPage[] = await getPrivacyPolicies();
        if (!isMounted) return;
        if (Array.isArray(data) && data.length > 0 && data[0]?.content) {
          setPolicyContent(data[0].content);
        }
      } catch (error) {
        console.error("Failed to load privacy policy content:", error);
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
    <main className="max-w-5xl mx-auto px-5 py-10 space-y-10">
      <ScrollAnimation>
        <header className="space-y-3 text-center md:text-left">
          <span className="inline-block text-xs font-bold tracking-widest text-white px-4 py-2 rounded-full bg-primary mb-2">
            {dict?.privacyPage?.badge}
          </span>
          <h1 className="text-2xl md:text-3xl font-semibold text-primary">
            {dict?.privacyPage?.heading}
          </h1>
          <p className="text-sm md:text-base text-gray-600 max-w-2xl">
            {dict?.privacyPage?.description}
          </p>
        </header>
      </ScrollAnimation>

      <ScrollAnimation delay={0.1}>
        <section className="rounded-2xl bg-white border border-gray-200 px-6 py-8 md:px-8 md:py-9 shadow-sm space-y-8 text-gray-800">
          {isLoading && !policyContent && (
            <p className="text-sm text-gray-500">{dict?.privacyPage?.loading}</p>
          )}

          {policyContent ? (
            <article
              className="prose max-w-none prose-sm sm:prose-base text-gray-800"
              dangerouslySetInnerHTML={{ __html: policyContent }}
            />
          ) : (
            <article className="prose max-w-none prose-sm sm:prose-base text-gray-800 flex flex-col gap-5">
              <section>
                <h2>{dict?.privacyPage?.s1Title}</h2>
                <p>{dict?.privacyPage?.s1Body}</p>
                <ul>
                  <li>{dict?.privacyPage?.s1li1}</li>
                  <li>{dict?.privacyPage?.s1li2}</li>
                  <li>{dict?.privacyPage?.s1li3}</li>
                  <li>{dict?.privacyPage?.s1li4}</li>
                </ul>
                <p>{dict?.privacyPage?.s1Footer}</p>
              </section>

              <section>
                <h2>{dict?.privacyPage?.s2Title}</h2>
                <p>{dict?.privacyPage?.s2Body}</p>
                <ul>
                  <li>{dict?.privacyPage?.s2li1}</li>
                  <li>{dict?.privacyPage?.s2li2}</li>
                  <li>{dict?.privacyPage?.s2li3}</li>
                  <li>{dict?.privacyPage?.s2li4}</li>
                </ul>
              </section>

              <section>
                <h2>{dict?.privacyPage?.s3Title}</h2>
                <p>{dict?.privacyPage?.s3Body}</p>
                <ol>
                  <li>{dict?.privacyPage?.s3li1}</li>
                  <li>{dict?.privacyPage?.s3li2}</li>
                  <li>{dict?.privacyPage?.s3li3}</li>
                  <li>{dict?.privacyPage?.s3li4}</li>
                  <li>{dict?.privacyPage?.s3li5}</li>
                </ol>
                <p>{dict?.privacyPage?.s3Footer}</p>
              </section>

              <section>
                <h2>{dict?.privacyPage?.s4Title}</h2>
                <p>{dict?.privacyPage?.s4Body}</p>
                <ul>
                  <li>{dict?.privacyPage?.s4li1}</li>
                  <li>{dict?.privacyPage?.s4li2}</li>
                  <li>{dict?.privacyPage?.s4li3}</li>
                  <li>{dict?.privacyPage?.s4li4}</li>
                </ul>
              </section>

              <section>
                <h2>{dict?.privacyPage?.s5Title}</h2>
                <p>{dict?.privacyPage?.s5Body}</p>
                <ul>
                  <li>{dict?.privacyPage?.s5li1}</li>
                  <li>{dict?.privacyPage?.s5li2}</li>
                  <li>{dict?.privacyPage?.s5li3}</li>
                  <li>{dict?.privacyPage?.s5li4}</li>
                </ul>
              </section>

              <section>
                <h2>{dict?.privacyPage?.s6Title}</h2>
                <p>{dict?.privacyPage?.s6Body}</p>
                <ul>
                  <li>{dict?.privacyPage?.s6li1}</li>
                  <li>{dict?.privacyPage?.s6li2}</li>
                  <li>{dict?.privacyPage?.s6li3}</li>
                </ul>
              </section>

              <section>
                <h2>{dict?.privacyPage?.s7Title}</h2>
                <p>{dict?.privacyPage?.s7Body}</p>
                <ul>
                  <li>{dict?.privacyPage?.s7li1}</li>
                  <li>{dict?.privacyPage?.s7li2}</li>
                  <li>{dict?.privacyPage?.s7li3}</li>
                </ul>
              </section>

              <section>
                <h2>{dict?.privacyPage?.s8Title}</h2>
                <p>{dict?.privacyPage?.s8Body}</p>
                <p>{dict?.privacyPage?.s8Body2}</p>
                <ul>
                  <li>{dict?.privacyPage?.s8li1}</li>
                  <li>{dict?.privacyPage?.s8li2}</li>
                  <li>{dict?.privacyPage?.s8li3}</li>
                </ul>
              </section>

              <section>
                <h2>{dict?.privacyPage?.s9Title}</h2>
                <p>{dict?.privacyPage?.s9Body}</p>
                <ul>
                  <li>{dict?.privacyPage?.s9li1}</li>
                  <li>{dict?.privacyPage?.s9li2}</li>
                  <li>{dict?.privacyPage?.s9li3}</li>
                </ul>
              </section>

              <section>
                <h2>{dict?.privacyPage?.s10Title}</h2>
                <p>{dict?.privacyPage?.s10Body}</p>
              </section>

              <section>
                <h2>{dict?.privacyPage?.s11Title}</h2>
                <p>{dict?.privacyPage?.s11Body}</p>
                <p>{dict?.privacyPage?.s11Footer}</p>
              </section>
            </article>
          )}
        </section>
      </ScrollAnimation>

      <ScrollAnimation delay={0.2}>
        <section className="space-y-5">
          <div>
            <h2 className="text-lg md:text-xl font-semibold text-gray-900">
              {dict?.privacyPage?.faqTitle}
            </h2>
            <p className="text-sm text-gray-600">
              {dict?.privacyPage?.faqSubtitle}
            </p>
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
                    className={`h-4 w-4 text-gray-500 transition-transform ${openFaq === idx ? "rotate-180" : ""
                      }`}
                  />
                </button>
                {openFaq === idx && (
                  <div className="px-4 pb-3 text-sm text-gray-600">{item.a}</div>
                )}
              </div>
            ))}
          </div>
        </section>
      </ScrollAnimation>

      <ScrollAnimation delay={0.3}>
        <section className="flex flex-col md:flex-row items-center justify-between gap-4 pt-2 border-t border-gray-100">
          <p className="text-sm text-gray-700 text-center md:text-left">
            {dict?.privacyPage?.contactNote}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <a
              href="/contact-us"
              className="px-5 py-2.5 rounded-lg bg-primary text-white hover:bg-primary/90 text-sm font-medium"
            >
              {dict?.privacyPage?.contactCta}
            </a>
            <a
              href="tel:01712592519"
              className="px-5 py-2.5 rounded-lg border border-primary text-primary hover:bg-primary/10 text-sm font-medium"
            >
              {dict?.privacyPage?.callCta}
            </a>
          </div>
        </section>
      </ScrollAnimation>
    </main>
  );
};

export default PrivacyPolicyPage;

