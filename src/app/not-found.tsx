"use client";
import Link from "next/link";
import { FiHome } from "react-icons/fi";
import { BsCartX } from "react-icons/bs";
import { useLanguage } from "@/context/LanguageContext";

export default function NotFound() {
  const { dict } = useLanguage();
  const d = dict.notFound;

  return (
    <div className="min-h-[70vh] flex items-center justify-center bg-gray-50/50 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full text-center space-y-8 bg-white p-10 rounded-3xl shadow-xl shadow-gray-200/50 border border-gray-100">

        {/* Animated Cart / Shopping Theme Graphic (GIF-like) */}
        <div className="flex justify-center relative h-32 w-32 mx-auto">
          {/* Background circles for movement effect */}
          <div className="absolute inset-0 bg-red-100/60 rounded-full animate-ping" style={{ animationDuration: '3s' }}></div>
          <div className="absolute inset-2 bg-red-50 rounded-full animate-pulse"></div>

          {/* Floating Icon Container */}
          <div className="relative h-full w-full flex items-center justify-center animate-[bounce_3s_ease-in-out_infinite]">
            <div className="relative">
              <BsCartX className="h-14 w-14 text-red-500" />
              {/* Floating question mark to imply "Lost" */}
              <div className="absolute -top-4 -right-3 text-3xl font-black text-gray-800 opacity-80 animate-[bounce_2s_ease-in-out_infinite_0.5s]">
                ?
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <h1 className="text-6xl font-black tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-red-500 to-orange-400">
            404
          </h1>
          <h2 className="text-xl font-bold text-gray-800">
            {d?.title || "Page Not Found"}
          </h2>
          <p className="text-gray-500 text-sm leading-relaxed">
            {d?.description || "Oops! The page you are looking for has been moved or doesn't exist."}
          </p>
        </div>

        <div className="pt-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-8 py-3.5 bg-black text-white text-sm font-bold rounded-xl hover:bg-gray-900 transition-all shadow-lg shadow-black/10 hover:shadow-xl hover:-translate-y-0.5 group"
          >
            <FiHome className="w-4 h-4 group-hover:scale-110 transition-transform" />
            {d?.backToHome || "Back to Home Page"}
          </Link>
        </div>
      </div>
    </div>
  );
}

